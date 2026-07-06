import { z } from 'zod';
import { logger } from '@/lib/utils/logger';

type AnthropicClient = import('@anthropic-ai/sdk').default;

export interface AgentConfig {
  name: string;
  systemPrompt: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

export interface AgentInput {
  [key: string]: unknown;
}

export interface AgentOutput<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  processingTimeMs: number;
  agentName: string;
}

type MockHandler<TInput, TOutput> = (input: TInput) => TOutput;

export abstract class BaseAgent<TInput extends AgentInput, TOutput> {
  private _client: AnthropicClient | null = null;
  protected config: AgentConfig;
  protected outputSchema: z.ZodSchema<TOutput>;
  private mockHandler: MockHandler<TInput, TOutput> | null = null;
  private executionTimeoutMs = 30000;

  constructor(config: AgentConfig, outputSchema: z.ZodSchema<TOutput>) {
    this.config = config;
    this.outputSchema = outputSchema;
  }

  setMockHandler(handler: MockHandler<TInput, TOutput>): void {
    this.mockHandler = handler;
  }

  setExecutionTimeout(ms: number): void {
    this.executionTimeoutMs = ms;
  }

  private async getClient(): Promise<AnthropicClient> {
    if (this.mockHandler) {
      throw new Error('Agent is in mock mode - cannot get real client');
    }
    if (!this._client) {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) {
        throw new Error(`ANTHROPIC_API_KEY not configured for agent ${this.config.name}`);
      }
      const { default: Anthropic } = await import('@anthropic-ai/sdk');
      this._client = new Anthropic({ apiKey });
    }
    return this._client;
  }

  protected abstract buildUserPrompt(input: TInput): string;

  async execute(input: TInput): Promise<AgentOutput<TOutput>> {
    const startTime = Date.now();

    try {
      logger.info(`[${this.config.name}] Starting execution`, { inputKeys: Object.keys(input) });

      if (this.mockHandler) {
        const mockData = this.mockHandler(input);
        const mockValidation = this.outputSchema.safeParse(mockData);
        if (!mockValidation.success) {
          logger.error(`[${this.config.name}] Mock output validation failed`, {
            errors: mockValidation.error.flatten(),
          });
          return {
            success: false,
            error: { code: 'MOCK_VALIDATION_ERROR', message: mockValidation.error.message },
            processingTimeMs: Date.now() - startTime,
            agentName: this.config.name,
          };
        }
        logger.info(`[${this.config.name}] Mock execution completed`);
        return {
          success: true,
          data: mockValidation.data,
          processingTimeMs: Date.now() - startTime,
          agentName: this.config.name,
        };
      }

      const userPrompt = this.buildUserPrompt(input);
      const client = await this.getClient();

      const response = await Promise.race([
        client.messages.create({
          model: this.config.model,
          max_tokens: this.config.maxTokens,
          temperature: this.config.temperature,
          system: this.config.systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Agent ${this.config.name} timed out after ${this.executionTimeoutMs}ms`)), this.executionTimeoutMs)
        ),
      ]);

      const content = response.content[0];
      if (content.type !== 'text') {
        throw new Error(`Unexpected response type: ${content.type}`);
      }

      const parsedOutput = this.parseJsonResponse(content.text);
      const validationResult = this.outputSchema.safeParse(parsedOutput);
      if (!validationResult.success) {
        logger.error(`[${this.config.name}] Output validation failed`, {
          errors: validationResult.error.flatten(),
        });
        throw new Error(`Output validation failed: ${validationResult.error.message}`);
      }

      const processingTime = Date.now() - startTime;
      logger.info(`[${this.config.name}] Execution completed`, { processingTimeMs: processingTime });

      return {
        success: true,
        data: validationResult.data,
        processingTimeMs: processingTime,
        agentName: this.config.name,
      };
    } catch (error) {
      const processingTime = Date.now() - startTime;
      logger.error(`[${this.config.name}] Execution failed`, { error, processingTimeMs: processingTime });
      return {
        success: false,
        error: {
          code: error instanceof Error && error.message.includes('timed out') ? 'AGENT_TIMEOUT' : 'AGENT_EXECUTION_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        processingTimeMs: processingTime,
        agentName: this.config.name,
      };
    }
  }

  private parseJsonResponse(text: string): TOutput {
    let start = -1;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '{') { start = i; break; }
    }
    if (start === -1) throw new Error('No JSON found in Claude response');

    let depth = 0;
    let inString = false;
    let escape = false;
    for (let i = start; i < text.length; i++) {
      const char = text[i];
      if (escape) { escape = false; continue; }
      if (char === '\\' && inString) { escape = true; continue; }
      if (char === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (char === '{') depth++;
      if (char === '}') {
        depth--;
        if (depth === 0) {
          return JSON.parse(text.slice(start, i + 1)) as TOutput;
        }
      }
    }
    throw new Error('Malformed JSON in Claude response');
  }

  protected validateInput(input: TInput, schema: z.ZodSchema<TInput>): void {
    const result = schema.safeParse(input);
    if (!result.success) {
      throw new Error(`Input validation failed: ${result.error.message}`);
    }
  }
}
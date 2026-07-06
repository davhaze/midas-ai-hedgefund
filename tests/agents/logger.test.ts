import { logger } from '@/lib/utils/logger';

describe('Logger', () => {
  let consoleLogSpy: jest.SpyInstance;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    process.env.LOG_LEVEL = 'debug';
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  it('logs info messages', () => {
    logger.info('test info', { key: 'value' });
    const log = JSON.parse(consoleLogSpy.mock.calls[0][0]);
    expect(log.level).toBe('info');
    expect(log.message).toBe('test info');
    expect(log.meta?.key).toBe('value');
  });

  it('logs error messages', () => {
    logger.error('test error', { err: 'something broke' });
    const log = JSON.parse(consoleErrorSpy.mock.calls[0][0]);
    expect(log.level).toBe('error');
    expect(log.message).toBe('test error');
  });

  it('includes timestamp in every log', () => {
    logger.info('timestamp test');
    const log = JSON.parse(consoleLogSpy.mock.calls[0][0]);
    expect(log.timestamp).toBeDefined();
    expect(new Date(log.timestamp).toISOString()).toBe(log.timestamp);
  });
});
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { logger } from '@/lib/utils/logger';

export interface AuthContext {
  authenticated: boolean;
  method: 'api_key' | 'hmac' | 'none';
  clientId?: string;
}

export function authenticateRequest(request: NextRequest): AuthContext {
  // Priority 1: HMAC signature (for internal pipeline calls)
  const hmacSignature = request.headers.get('x-midas-hmac');
  if (hmacSignature) {
    const secret = process.env.RISK_HMAC_SECRET;
    if (secret) {
      const bodyHash = crypto.createHash('sha256').update(request.url).digest('hex');
      const expectedSignature = crypto.createHmac('sha256', secret).update(bodyHash).digest('hex');
      if (crypto.timingSafeEqual(Buffer.from(hmacSignature), Buffer.from(expectedSignature))) {
        return { authenticated: true, method: 'hmac', clientId: 'pipeline' };
      }
    }
  }

  // Priority 2: API key (for external dashboard / n8n calls)
  const apiKey = request.headers.get('x-midas-api-key');
  const expectedKey = process.env.MIDAS_API_KEY;
  if (apiKey && expectedKey) {
    if (crypto.timingSafeEqual(Buffer.from(apiKey), Buffer.from(expectedKey))) {
      return { authenticated: true, method: 'api_key', clientId: 'external' };
    }
  }

  // Priority 3: Webhook signatures are handled inside the webhook handlers
  // (TradingView HMAC, Stripe webhook secret) — skip here

  return { authenticated: false, method: 'none' };
}

export function requireAuth(request: NextRequest): AuthContext | NextResponse {
  const auth = authenticateRequest(request);
  if (!auth.authenticated && process.env.NODE_ENV === 'production') {
    logger.warn('[Auth] Unauthenticated API request', {
      path: request.nextUrl.pathname,
      method: request.method,
    });
    return NextResponse.json(
      { error: 'Unauthorized', message: 'Provide x-midas-api-key or x-midas-hmac header' },
      { status: 401 }
    );
  }
  return auth;
}

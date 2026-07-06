import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const RATE_LIMIT_WINDOW_MS = 60000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const requestCounts = new Map<string, { count: number; resetAt: number }>();

const PUBLIC_PATHS = [
  '/api/webhooks/midas',
  '/api/auth',
  '/_next',
  '/favicon.ico',
];

const API_PATHS = [
  '/api/agents',
  '/api/signals',
  '/api/webhooks',
];

function isPublicPath(path: string): boolean {
  return PUBLIC_PATHS.some(p => path.startsWith(p));
}

function isApiPath(path: string): boolean {
  return API_PATHS.some(p => path.startsWith(p));
}

function getClientIp(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')
    || '127.0.0.1';
}

function checkRateLimit(ip: string): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const record = requestCounts.get(ip);

  if (!record || now >= record.resetAt) {
    requestCounts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - 1, resetAt: now + RATE_LIMIT_WINDOW_MS };
  }

  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: false, remaining: 0, resetAt: record.resetAt };
  }

  record.count++;
  return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - record.count, resetAt: record.resetAt };
}

function verifyApiKey(request: NextRequest): boolean {
  const apiKey = request.headers.get('x-midas-api-key');
  const expectedKey = process.env.MIDAS_API_KEY;
  if (!expectedKey) return true;
  if (!apiKey) return false;
  return crypto.timingSafeEqual(Buffer.from(apiKey), Buffer.from(expectedKey));
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for public paths and non-API paths
  if (isPublicPath(pathname) || !isApiPath(pathname)) {
    return NextResponse.next();
  }

  // Rate limiting
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(ip);

  const response = NextResponse.next();
  response.headers.set('X-RateLimit-Limit', String(RATE_LIMIT_MAX_REQUESTS));
  response.headers.set('X-RateLimit-Remaining', String(rateLimit.remaining));
  response.headers.set('X-RateLimit-Reset', String(rateLimit.resetAt));

  if (!rateLimit.allowed) {
    return new NextResponse(
      JSON.stringify({ error: 'Too many requests', retryAfterMs: rateLimit.resetAt - Date.now() }),
      { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': String(Math.ceil((rateLimit.resetAt - Date.now()) / 1000)) } }
    );
  }

  // API key verification (skip webhooks — they have their own signature verification)
  if (!pathname.startsWith('/api/webhooks')) {
    if (!verifyApiKey(request)) {
      return new NextResponse(
        JSON.stringify({ error: 'Unauthorized — invalid or missing API key' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }
  }

  // Add security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');

  return response;
}

export const config = {
  matcher: ['/api/:path*'],
};

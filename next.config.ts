import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.RAILWAY_SERVICE_ID ? 'standalone' : undefined,
  serverExternalPackages: ['@anthropic-ai/sdk', 'stripe', 'twilio'],

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization, x-midas-api-key, x-midas-hmac, x-tradingview-signature, stripe-signature' },
          { key: 'Access-Control-Max-Age', value: '86400' },
        ],
      },
    ];
  },

  async redirects() {
    return [
      {
        source: '/dashboard',
        destination: '/pipeline',
        permanent: true,
      },
    ];
  },

  turbopack: {},
};

export default nextConfig;

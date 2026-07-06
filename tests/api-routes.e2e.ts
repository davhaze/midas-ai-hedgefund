import { test, expect } from '@playwright/test';

test.describe('API Routes E2E', () => {
  const API_BASE = '/api';

  test('MIDAS webhook accepts valid signal', async ({ request }) => {
    const response = await request.post(`${API_BASE}/webhooks/midas`, {
      data: {
        asset: 'BTCUSDT',
        direction: 'LONG',
        timeframe: '1h',
        trend_primary: 'BULLISH',
        liquidity_inflection: 45230.5,
        std_deviation_price: 45100,
        institutional_volume: 1250000,
        confidence_score: 0.87,
        price: 45000,
      },
    });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.signalId).toBeDefined();
  });

  test('MIDAS webhook rejects invalid payload', async ({ request }) => {
    const response = await request.post(`${API_BASE}/webhooks/midas`, {
      data: { invalid: true },
    });
    expect(response.status()).toBe(400);
  });

  test('MIDAS webhook accepts MIDAS V2 alert format', async ({ request }) => {
    const response = await request.post(`${API_BASE}/webhooks/midas`, {
      data: {
        tipo: 'ENTRADA',
        accion: 'COMPRA',
        par: 'BTCUSDT',
        precio: '45000.00',
        tp1: '46000.00',
        tp2: '47000.00',
        tp3: '48000.00',
        wr: '75.0%',
        hora: '2026-07-04 14:30',
        sl: '44000.00',
      },
    });
    expect(response.status()).toBe(200);
  });

  test('signals room API returns list', async ({ request }) => {
    const response = await request.get(`${API_BASE}/signals/room`);
    expect([200, 401]).toContain(response.status());
  });

  test('data-analyst agent endpoint validates input', async ({ request }) => {
    const response = await request.post(`${API_BASE}/agents/data-analyst`, {
      data: { invalid: true },
    });
    expect(response.status()).toBe(400);
  });

  test('risk-sentinel rejects with invalid input', async ({ request }) => {
    const response = await request.post(`${API_BASE}/agents/risk-sentinel`, {
      data: {},
    });
    expect(response.status()).toBe(500);
  });
});

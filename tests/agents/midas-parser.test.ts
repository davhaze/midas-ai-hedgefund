import { parseMidasEntry, detectMidasAlert, isMidasEntryAlert, isMidasTpAlert, isMidasSlAlert } from '@/lib/midas/parser';

describe('MIDAS Parser', () => {
  const sampleEntryCompra = {
    tipo: 'ENTRADA' as const,
    accion: 'COMPRA' as const,
    par: 'BTCUSDT',
    precio: '45000.00',
    tp1: '46000.00',
    tp2: '47000.00',
    tp3: '48000.00',
    wr: '75.0%',
    hora: '2026-07-04 14:30',
    sl: '44000.00',
  };

  const sampleEntryVenta = {
    tipo: 'ENTRADA' as const,
    accion: 'VENTA' as const,
    par: 'EURUSD',
    precio: '1.0850',
    tp1: '1.0800',
    tp2: '1.0750',
    tp3: '1.0700',
    wr: '68.5%',
    hora: '2026-07-04 08:00',
    sl: '1.0900',
  };

  describe('parseMidasEntry', () => {
    it('parses COMPRA alert correctly', () => {
      const { signal, levels } = parseMidasEntry(sampleEntryCompra);
      expect(signal.asset).toBe('BTCUSDT');
      expect(signal.direction).toBe('LONG');
      expect(signal.trend_primary).toBe('BULLISH');
      expect(levels.entryPrice).toBe(45000);
      expect(levels.stopLoss).toBe(44000);
      expect(levels.takeProfit1).toBe(46000);
      expect(levels.takeProfit2).toBe(47000);
      expect(levels.takeProfit3).toBe(48000);
      expect(levels.winRate).toBe(75);
    });

    it('parses VENTA alert correctly', () => {
      const { signal, levels } = parseMidasEntry(sampleEntryVenta);
      expect(signal.asset).toBe('EURUSD');
      expect(signal.direction).toBe('SHORT');
      expect(signal.trend_primary).toBe('BEARISH');
      expect(levels.entryPrice).toBe(1.0850);
      expect(levels.stopLoss).toBe(1.0900);
      expect(levels.takeProfit1).toBe(1.0800);
    });

    it('infers CRYPTO asset class for USDT pairs', () => {
      const { signal } = parseMidasEntry({ ...sampleEntryCompra, par: 'SOLUSDT' });
      expect(signal.asset).toBe('SOLUSDT');
      expect(signal.confidence_score).toBe(0.75);
    });

    it('infers FOREX for slash pairs', () => {
      const { signal } = parseMidasEntry({ ...sampleEntryCompra, par: 'GBP/USD' });
      expect(signal.asset).toBe('GBP/USD');
    });

    it('calculates confidence from win rate', () => {
      const { signal } = parseMidasEntry({ ...sampleEntryCompra, wr: '90.0%' });
      expect(signal.confidence_score).toBe(0.9);
    });
  });

  describe('detectMidasAlert', () => {
    it('detects valid MIDAS entry JSON', () => {
      const raw = JSON.stringify(sampleEntryCompra);
      const result = detectMidasAlert(raw);
      expect(result).not.toBeNull();
      expect(result!.tipo).toBe('ENTRADA');
    });

    it('detects TP alert JSON', () => {
      const raw = JSON.stringify({ tipo: 'TP', nivel: 'TP1', par: 'BTCUSDT', entry: '45000', precio: '46000' });
      const result = detectMidasAlert(raw);
      expect(result).not.toBeNull();
      expect(result!.tipo).toBe('TP');
    });

    it('detects SL alert JSON', () => {
      const raw = JSON.stringify({ tipo: 'SL', nivel: 'SL', par: 'BTCUSDT', entry: '45000', precio: '44000' });
      const result = detectMidasAlert(raw);
      expect(result).not.toBeNull();
      expect(result!.tipo).toBe('SL');
    });

    it('returns null for non-MIDAS JSON', () => {
      const raw = JSON.stringify({ price: 123, symbol: 'BTC' });
      const result = detectMidasAlert(raw);
      expect(result).toBeNull();
    });

    it('returns null for invalid JSON', () => {
      const result = detectMidasAlert('not-json');
      expect(result).toBeNull();
    });
  });

  describe('isMidasEntryAlert', () => {
    it('returns true for ENTRADA COMPRA', () => {
      expect(isMidasEntryAlert(sampleEntryCompra)).toBe(true);
    });

    it('returns false for TP alert', () => {
      expect(isMidasEntryAlert({ tipo: 'TP' })).toBe(false);
    });
  });

  describe('isMidasTpAlert', () => {
    it('returns true for TP alert', () => {
      expect(isMidasTpAlert({ tipo: 'TP' })).toBe(true);
    });
  });

  describe('isMidasSlAlert', () => {
    it('returns true for SL alert', () => {
      expect(isMidasSlAlert({ tipo: 'SL' })).toBe(true);
    });
  });
});

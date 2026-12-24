import { describe, expect, it } from 'vitest';
import { bucketSeries, cashIn, salesStats } from '../../src/lib/report.js';

const order = (date, items, channel = 'kasir') => ({
  date,
  channel,
  items,
  total_amount: items.reduce((s, i) => s + i.total, 0),
  paid_amount: 0,
});
const day = (date, total) => ({ date, total, profit: 0, count: 1 });

describe('salesStats', () => {
  it('baris tanpa harga modal masuk omzet tapi tidak masuk laba', () => {
    const s = salesStats([order('2026-12-01', [{ productCode: 'A', qty: 2, total: 100, cost: 30 }, { productCode: 'B', qty: 1, total: 50 }])]);
    expect([s.omzet, s.hpp, s.gross, s.grossPct, s.noCost]).toEqual([150, 60, 40, 40, 1]);
    expect(s.days).toEqual([{ date: '2026-12-01', count: 1, total: 150, paid: 0, profit: 40 }]);
    expect(s.products.map((p) => p.profit)).toEqual([40, 0]);
    expect(s.byChannel).toEqual({ kasir: 150 });
  });

  it('kas masuk dikurangi retur, pembayaran supplier diabaikan', () => {
    expect(cashIn([{ kind: 'customer', amount: 100 }, { kind: 'refund', amount: 30 }, { kind: 'supplier', amount: 500 }])).toBe(70);
  });
});

describe('bucketSeries', () => {
  it('per hari, hari kosong diisi 0', () => {
    const s = bucketSeries([day('2026-12-02', 10)], '2026-12-01', '2026-12-03');
    expect(s.map((b) => [b.key, b.total, b.count])).toEqual([
      ['2026-12-01', 0, 0],
      ['2026-12-02', 10, 1],
      ['2026-12-03', 0, 0],
    ]);
  });

  it('31 hari masih per hari, 32 hari per minggu mulai Senin', () => {
    expect(bucketSeries([], '2026-12-01', '2026-12-31')).toHaveLength(31);
    // 2026-12-01 hari Selasa; 2026-12-07 Senin
    const s = bucketSeries([day('2026-12-06', 1), day('2026-12-07', 2)], '2026-12-01', '2027-01-01');
    expect(s.map((b) => b.key)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
    expect([s[0].total, s[1].total]).toEqual([1, 2]);
    expect(s[0].label).toBe('1 Des');
    expect(s[4].longLabel).toBe('28 Des – 1 Jan 2027');
  });

  it('lebih dari 26 minggu per bulan, melewati tahun', () => {
    const s = bucketSeries([day('2026-12-31', 5), day('2027-01-01', 7)], '2026-07-15', '2027-01-20');
    expect(s.map((b) => b.label)).toEqual(['Jul 2026', 'Agu 2026', 'Sep 2026', 'Okt 2026', 'Nov 2026', 'Des 2026', 'Jan 2027']);
    expect(s.slice(-2).map((b) => b.total)).toEqual([5, 7]);
  });

  it('rentang terbalik atau kosong -> []', () => {
    expect(bucketSeries([], '2026-12-02', '2026-12-01')).toEqual([]);
    expect(bucketSeries([], '', '2026-12-01')).toEqual([]);
  });
});

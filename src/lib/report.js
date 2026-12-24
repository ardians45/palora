// Agregasi penjualan untuk Laporan dan beranda (fungsi murni, supaya angkanya selalu sama).
import { channelOf } from './status';

export function salesStats(orders) {
  const byChannel = {};
  const byDay = new Map();
  const byProduct = new Map();
  // laba kotor: hanya baris yang punya harga modal saat barang keluar (transaksi lama belum punya)
  let hpp = 0;
  let costed = 0;
  let noCost = 0;
  let omzet = 0;
  for (const o of orders) {
    const ch = channelOf(o);
    byChannel[ch] = (byChannel[ch] || 0) + o.total_amount;
    omzet += o.total_amount;
    const day = byDay.get(o.date) || { date: o.date, count: 0, total: 0, paid: 0, profit: 0 };
    day.count++;
    day.total += o.total_amount;
    day.paid += o.paid_amount;
    byDay.set(o.date, day);
    for (const it of o.items || []) {
      const k = String(it.productCode);
      const p = byProduct.get(k) || { code: k, name: it.name, qty: 0, total: 0, profit: 0 };
      p.qty += Number(it.qty) || 0;
      p.total += Number(it.total) || 0;
      if (it.cost > 0) {
        const profit = (Number(it.total) || 0) - it.cost * (Number(it.qty) || 0);
        hpp += it.cost * (Number(it.qty) || 0);
        costed += Number(it.total) || 0;
        p.profit += profit;
        day.profit += profit;
      } else noCost++;
      byProduct.set(k, p);
    }
  }
  return {
    byChannel,
    omzet,
    hpp,
    gross: costed - hpp,
    grossPct: costed > 0 ? Math.round(((costed - hpp) / costed) * 100) : 0,
    noCost,
    days: [...byDay.values()],
    products: [...byProduct.values()],
  };
}

/** Kas masuk bersih: pembayaran customer dikurangi dana retur yang dikembalikan. */
export const cashIn = (payments) => payments.reduce((s, p) => s + (p.kind === 'customer' ? p.amount : p.kind === 'refund' ? -p.amount : 0), 0);

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const DAY = 86400000;
// hitung di UTC supaya tidak terpengaruh jam lokal
const toMs = (s) => Date.parse(`${String(s).slice(0, 10)}T00:00:00Z`);
const toIso = (ms) => new Date(ms).toISOString().slice(0, 10);
const short = (ms) => `${new Date(ms).getUTCDate()} ${BULAN[new Date(ms).getUTCMonth()]}`;
const full = (ms) => `${short(ms)} ${new Date(ms).getUTCFullYear()}`;
const monthName = (ms) => `${BULAN[new Date(ms).getUTCMonth()]} ${new Date(ms).getUTCFullYear()}`;
const monthStart = (ms) => Date.UTC(new Date(ms).getUTCFullYear(), new Date(ms).getUTCMonth(), 1);
const monday = (ms) => ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY;

/**
 * Seri lengkap dari `from` s/d `to` (periode tanpa penjualan = 0): per hari (<=31 hari), per minggu mulai Senin
 * (<=26 minggu), selebihnya per bulan.
 * @param days hasil salesStats().days
 */
export function bucketSeries(days, from, to) {
  const end = toMs(to);
  let start = toMs(from);
  if (!(start <= end)) return [];
  // shortcut: maks 10 tahun (input tanggal yang sedang diketik bisa bertahun "0002"), naikkan bila datanya lebih tua
  start = Math.max(start, end - 3660 * DAY);
  const span = (end - start) / DAY + 1;
  const keyOf = span <= 31 ? (ms) => ms : span <= 26 * 7 ? monday : monthStart;
  const buckets = new Map();
  for (let ms = start; ms <= end; ms += DAY) {
    const k = keyOf(ms);
    const b = buckets.get(k) || { first: ms, last: ms, total: 0, profit: 0, count: 0 };
    b.last = ms;
    buckets.set(k, b);
  }
  for (const d of days) {
    const ms = toMs(d.date);
    if (!(ms >= start && ms <= end)) continue;
    const b = buckets.get(keyOf(ms));
    b.total += d.total;
    b.profit += d.profit;
    b.count += d.count;
  }
  return [...buckets].map(([k, { first, last, total, profit, count }]) => ({
    key: toIso(k),
    label: keyOf === monthStart ? monthName(first) : short(first),
    longLabel: keyOf === monthStart ? monthName(first) : first === last ? full(first) : `${short(first)} – ${full(last)}`,
    total,
    profit,
    count,
  }));
}

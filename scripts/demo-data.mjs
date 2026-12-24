// Database DEMO sementara (folder temp) berisi transaksi contoh, untuk screenshot & audit UI.
// Semua transaksi dibuat lewat endpoint/hook asli sebagai owner/gudang/finance, jadi stok, HPP & piutang konsisten.
// Tanggal lampau dikirim langsung lewat body (server memakainya), jadi tidak perlu diubah setelahnya.
import { mkdtempSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import PocketBase from 'pocketbase';
import { startServer, upsertSuperuser } from './pb-utils.mjs';
import { seed, defaultUsers } from './seed-data.mjs';
import { applyPhotos } from './photos.mjs';

export const DEMO_EMAIL = {
  owner: 'suryanto@palora.paletindo.id',
  gudang: 'heri@palora.paletindo.id',
  finance: 'finance@palora.paletindo.id',
};

export async function loginDemo(url, email, password) {
  const pb = new PocketBase(url);
  pb.autoCancellation(false);
  await pb.collection('users').authWithPassword(email, password);
  return pb;
}

// PRNG mulberry32 dengan seed tetap: data demo sama di setiap run
function prng(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tanggal WIB, n hari dari hari ini (negatif = lampau). */
const day = (n = 0) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');

const CUSTOMERS = [
  ['Toko Contoh Makmur', 'Jl. Contoh Raya No. 1, Jakarta Timur'],
  ['CV Demo Sejahtera', 'Kawasan Industri Contoh Blok B-2, Bekasi'],
  ['UD Contoh Plastik Jaya', 'Pasar Contoh Blok C No. 12, Depok'],
  ['PT Demo Logistik Nusantara', 'Pergudangan Contoh Kav. 8, Tangerang'],
  ['Warung Demo Berkah', 'Jl. Percobaan No. 45, Bogor'],
  ['Koperasi Contoh Maju Bersama', 'Jl. Peraga No. 7, Jakarta Selatan'],
];

async function fill(url, password) {
  const rnd = prng(20261);
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const owner = await loginDemo(url, DEMO_EMAIL.owner, password);
  const gudang = await loginDemo(url, DEMO_EMAIL.gudang, password);
  const finance = await loginDemo(url, DEMO_EMAIL.finance, password);
  const post = (pb, p, body) => pb.send(`/api/palora/${p}`, { method: 'POST', body });

  for (const [name, address] of CUSTOMERS) {
    await owner.collection('customers').create({ uid: `CUST-DEMO-${CUSTOMERS.findIndex((x) => x[0] === name) + 1}`, name, address, shipping_address: address, contact_person: 'Bagian Pembelian', whatsapp: '081200000000', credit_limit: 50000000 });
  }

  const goods = (await owner.collection('products').getFullList({ filter: 'sell_price > 0 && buy_price > 0 && stock > 100', sort: 'code' })).slice(0, 30);
  const line = (p, qty, price) => ({ productCode: p.code, name: p.name, color: p.color, size: p.size, unit: p.unit, qty, price: price ?? p.sell_price });
  const lines = (n, a, b) => {
    const start = int(0, goods.length - 1);
    return Array.from({ length: n }, (_, i) => line(goods[(start + i * 7) % goods.length], int(a, b)));
  };

  // --- Penjualan. Kolom: jenis, hari lalu, status tujuan, pelanggan, tempo (hari) ---
  const plan = [];
  [58, 51, 43, 37, 30, 24, 17, 11, 6, 3, 1, 0].forEach((d) => plan.push(['kasir', d]));
  [46, 33, 21, 14, 8, 2].forEach((d, i) => plan.push(['online', d, i < 3 ? 'selesai' : i === 3 ? 'dikirim' : i === 4 ? 'lunas' : 'baru', i]));
  plan.push(
    // piutang lewat jatuh tempo
    ['offline', 55, 'dikirim', 0, 14], ['offline', 44, 'diambil', 1, 14], ['offline', 35, 'dikirim', 2, 14], ['offline', 26, 'dikirim', 3, 14],
    // jatuh tempo minggu ini
    ['offline', 12, 'dikirim', 4, 14], ['offline', 11, 'diambil', 5, 14], ['offline', 9, 'dikirim', 0, 14],
    // lainnya
    ['offline', 59, 'selesai', 1, 14], ['offline', 49, 'selesai', 2, 30], ['offline', 40, 'batal', 3, 14], ['offline', 32, 'selesai', 4, 14],
    ['offline', 28, 'diambil', 5, 30], ['offline', 23, 'selesai', 0, 14], ['offline', 19, 'selesai', 3, 14], ['offline', 15, 'batal', 2, 14],
    ['offline', 10, 'lunas', 1, 14], ['offline', 7, 'sebagian', 3, 14], ['offline', 5, 'lunas', 4, 14], ['offline', 5, 'dp', 5, 14],
    ['offline', 4, 'dp', 0, 30], ['offline', 3, 'dp', 2, 14], ['offline', 2, 'baru', 1, 14], ['offline', 1, 'baru', 3, 14],
    ['offline', 1, 'draft', 4, 14], ['offline', 0, 'baru', 5, 14], ['offline', 0, 'draft', 2, 14]
  );
  plan.sort((a, b) => b[1] - a[1]); // urut dari yang lama, supaya nomor dokumen & urutan daftar wajar

  let seq = 0;
  for (const [kind, ago, target, c, terms] of plan) {
    const date = day(-ago);
    const next = day(-Math.max(0, ago - 1));
    seq++;
    if (kind === 'kasir') {
      const items = lines(int(1, 3), 1, 8);
      await post(gudang, 'kasir/checkout', {
        date, items, method: rnd() < 0.6 ? 'Tunai' : 'QRIS',
        received_amount: Math.ceil(items.reduce((s, x) => s + x.qty * x.price, 0) / 50000) * 50000,
      });
      continue;
    }
    const [customer, address] = CUSTOMERS[c];
    const days = terms || 14;
    const order = await gudang.collection('sales_orders').create({
      is_draft: target === 'draft', date, customer, destination: address, up_person: 'Bagian Pembelian',
      po_customer_ref: kind === 'offline' ? `PO-CONTOH-${100 + seq}` : '',
      payment_type: kind === 'online' ? 'Transfer' : `Tempo ${days} Hari`,
      due_date: target === 'draft' ? '' : day(days - ago),
      tax_mode: seq % 5 === 0 ? 'exclude' : 'none',
      items: lines(int(1, 4), 5, 30),
      ...(kind === 'online' ? { store: ['Shopee 1', 'Tokopedia 1', 'TikTok Shop'][c % 3], marketplace_order_no: `DEMO-${2000 + seq}` } : {}),
    });
    if (target === 'draft' || target === 'baru') continue;

    const pay = (amount) => post(finance, 'payment', { kind: 'customer', order_id: order.id, amount, method: 'Transfer BCA', date });
    const dispatch = async (mode, extra = {}) =>
      post(gudang, 'orders/dispatch', { order_id: order.id, mode, date: next, driver_name: 'Sopir Contoh', vehicle_plate: 'B 1234 XX', ...extra });
    if (target === 'batal') await post(owner, 'orders/cancel', { order_id: order.id, reason: 'Pelanggan membatalkan (contoh)' });
    else if (target === 'dp') await pay(Math.ceil(order.total_amount * 0.3));
    else if (target === 'lunas') await pay(order.total_amount);
    else if (target === 'sebagian') {
      await pay(order.total_amount);
      await dispatch('kirim', { lines: [{ index: 0, qty: Math.ceil(order.items[0].qty / 2) }] });
    } else if (target === 'selesai') {
      await pay(order.total_amount);
      const r = await dispatch('kirim');
      await post(gudang, 'deliveries/received', { delivery_id: r.delivery.id, received_by: 'Penerima Contoh', date: next });
    } else {
      // dikirim / diambil tapi belum lunas: diizinkan Owner, sisanya jadi piutang
      if (rnd() < 0.5) await pay(Math.ceil(order.total_amount * 0.3));
      await post(owner, 'orders/release', { order_id: order.id });
      await dispatch(target === 'dikirim' ? 'kirim' : 'ambil');
    }
  }

  // Import laporan marketplace
  for (const [store, ago] of [['Shopee 2', 16], ['Tokopedia 2', 4]]) {
    const rows = [0, 1, 2].map((i) => {
      const p = goods[int(0, goods.length - 1)];
      return { order_no: `DEMO-MP-${ago}-${i}`, date: day(-ago + i), sku: p.code, name: p.name, qty: int(1, 5), price: p.sell_price };
    });
    await post(gudang, 'marketplace/import', { store, file_name: `laporan-contoh-${ago}.xlsx`, rows });
  }

  // --- Pembelian: PO, penerimaan, faktur supplier ---
  const sup = async (name) => owner.collection('suppliers').getFirstListItem(`name = "${name}"`);
  for (const name of ['PT FUTARI PLASTIK INDONESIA', 'PT LINHUI', 'RABBIT']) {
    await owner.collection('suppliers').update((await sup(name)).id, { pkp: true, sales_person: 'Sales Contoh' });
  }
  const pos = [];
  // [hari lalu, supplier, PPN, status tujuan]
  for (const [ago, supplier, ppn, target] of [
    [52, 'PT FUTARI PLASTIK INDONESIA', true, 'selesai'],
    [41, 'MASPION', false, 'selesai'],
    [27, 'PT LINHUI', true, 'sebagian'],
    [16, 'GOLDEN', false, 'sebagian'],
    [8, 'RABBIT', true, 'dikirim'],
    [5, 'KIMPLAST', false, 'dikirim'],
    [2, 'PT FUTARI PLASTIK INDONESIA', true, 'draft'],
    [0, 'GBU', false, 'draft'],
  ]) {
    const items = lines(int(2, 4), 40, 150).map((it) => ({ ...it, price: goods.find((p) => p.code === it.productCode).buy_price }));
    let po = await gudang.collection('purchase_orders').create({ date: day(-ago), supplier, ppn, up_person: 'Sales Contoh', expected_date: day(7 - ago), items });
    if (target !== 'draft') await post(gudang, 'po/state', { po_id: po.id, state: 'dikirim' });
    if (target === 'selesai' || target === 'sebagian') {
      po = await post(gudang, 'po/receive', {
        po_id: po.id, sj_no: `SJ-CONTOH-${pos.length + 1}`, date: day(-Math.max(0, ago - 4)), driver: 'Sopir Contoh',
        lines: po.items.map((it, index) => ({ index, good: target === 'selesai' ? it.qty : Math.ceil(it.qty / 2), bad: 0 })),
      });
    }
    pos.push(po);
  }

  // Faktur: 1 lunas, 2 lewat jatuh tempo (satu dicicil), 1 jatuh tempo minggu ini (dicicil), 1 tanpa PO
  const invoices = [];
  for (const [i, ago, due, share, paid] of [
    [0, 48, -18, 1, 0.4],
    [1, 37, -7, 1, 0],
    [2, 23, 4, 0.5, 0.5],
    [3, 12, 18, 0.5, 1],
    [null, 6, 24, 0, 0],
  ]) {
    const po = i === null ? null : pos[i];
    const total = po ? Math.round(po.total_amount * share) : 4750000;
    const inv = await finance.collection('supplier_invoices').create({
      invoice_no: `FKT-CONTOH-${invoices.length + 1}`, po_id: po?.id || '', supplier: po?.supplier || 'SUNLIFE',
      date: day(-ago), received_date: day(-ago), due_date: day(due), total_amount: total,
      sj_nos: po ? [`SJ-CONTOH-${i + 1}`] : [], tax_invoice_no: po?.ppn ? `010.000-26.0000000${i}` : '',
    });
    if (paid) await post(finance, 'payment', { kind: 'supplier', invoice_id: inv.id, amount: Math.round(total * paid), method: 'Transfer Mandiri', date: day(-Math.max(0, ago - 5)) });
    invoices.push(inv);
  }

  // --- Produksi sendiri ---
  for (const [ago, i, qty] of [[34, 2, 60], [13, 5, 40], [1, 8, 25]]) {
    await owner.collection('products').update(goods[i].id, { produced: true });
    const unit = goods[i].buy_price;
    await post(gudang, 'production', {
      product_id: goods[i].id, qty, date: day(-ago), material_cost: Math.round(unit * qty * 0.6), service_cost: Math.round(unit * qty * 0.25),
      other_cost: 50000, source: 'Workshop Contoh', notes: 'Batch contoh',
    });
  }

  // --- Stok opname ---
  const counted = [];
  for (const [i, diff] of [[0, -2], [1, 0], [3, 1], [4, 0], [6, -5], [9, 0]]) {
    const p = await gudang.collection('products').getOne(goods[i].id);
    counted.push({ product_id: p.id, counted: p.stock + diff, system_at_count: p.stock });
  }
  await post(gudang, 'opname/apply', { date: day(-3), scope: 'Sebagian barang (contoh)', note: 'Hitung bulanan', lines: counted });

  // Barang di bawah stok minimum
  for (const i of [1, 4, 7, 10, 12, 15, 18]) {
    const p = await owner.collection('products').getOne(goods[i].id);
    await owner.collection('products').update(p.id, { min_stock: p.stock + int(10, 80) });
  }

  // Arsip dokumen
  for (const [title, type, category, ago] of [
    ['Surat jalan supplier bertanda tangan', 'Surat Jalan Supplier', 'Surat Jalan', 48],
    ['Faktur pajak contoh', 'Faktur Pajak', 'Pajak', 30],
    ['Bukti transfer pelanggan contoh', 'Bukti Transfer', 'Keuangan', 9],
    ['PO pelanggan contoh', 'PO Customer', 'Penjualan', 2],
  ]) {
    const fd = new FormData();
    Object.entries({ title, type, category, date: day(-ago), partner: 'Mitra Contoh', ref_no: `DOC-${ago}`, file_name: 'contoh.png' }).forEach(([k, v]) => fd.append(k, v));
    fd.append('file', new Blob([PNG], { type: 'image/png' }), 'contoh.png');
    await gudang.collection('documents').create(fd);
  }
}

export async function createDemoServer(port, password) {
  const dataDir = mkdtempSync(path.join(os.tmpdir(), 'palora-demo-'));
  let server;
  const stop = async () => {
    await server?.stop();
    rmSync(dataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  };
  try {
    const admin = { email: 'admin@demo.local', password: randomUUID() };
    upsertSuperuser(dataDir, admin.email, admin.password);
    server = await startServer(dataDir, port);
    const pb = new PocketBase(server.url);
    pb.autoCancellation(false);
    await pb.collection('_superusers').authWithPassword(admin.email, admin.password);
    // hanya di database sementara: screenshot login berkali-kali dari 1 IP
    await pb.settings.update({ rateLimits: { enabled: false } });
    await seed(pb, { users: defaultUsers(password) });
    await applyPhotos(pb);
    await fill(server.url, password);
    return { url: server.url, stop, dataDir };
  } catch (err) {
    await stop();
    throw err;
  }
}

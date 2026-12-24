// Screenshot semua layar PALORA dari database DEMO sementara (bukan backend/pb_data).
//   node scripts/capture-screenshots.mjs                   -> gambar manual book
//   node scripts/capture-screenshots.mjs --audit <folder>  -> semua halaman per peran + audit.json
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { ROOT } from './pb-utils.mjs';
import { createDemoServer, loginDemo, DEMO_EMAIL } from './demo-data.mjs';

const WEB_PORT = 5191;
const PB_PORT = 18600;
const WEB = `http://127.0.0.1:${WEB_PORT}`;
const PASSWORD = randomUUID();
const MANUAL_DIR = path.join(ROOT, 'manual_book/assets/screenshots');

const auditArg = process.argv.indexOf('--audit');
const AUDIT_DIR = auditArg > -1 ? process.argv[auditArg + 1] : null;
if (auditArg > -1 && !AUDIT_DIR) throw new Error('Isi folder tujuan: --audit <folder>');

async function waitForHttp(url, timeout = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status < 500) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

/** ID contoh untuk halaman detail: dipilih yang datanya paling "bercerita". */
async function demoIds(url) {
  const pb = await loginDemo(url, DEMO_EMAIL.owner, PASSWORD);
  const one = (c, filter, sort = '-date') => pb.collection(c).getFirstListItem(filter, { sort });
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const overdue = await one('sales_orders', `remaining_amount > 0 && status = "dikirim" && due_date < "${today}"`, 'due_date');
  return {
    order: overdue.id,
    draft: (await one('sales_orders', 'status = "draft"')).id,
    customer: overdue.customer,
    sj: (await one('deliveries', 'id != ""')).id,
    po: (await one('purchase_orders', 'state = "sebagian"')).id,
    poDone: (await one('purchase_orders', 'state = "selesai"')).id,
    poDraft: (await one('purchase_orders', 'state = "draft" && ppn = true')).id,
    product: (await one('stock_movements', 'type = "PRODUKSI"')).product_code,
    production: (await one('productions', 'id != ""')).id,
    opname: (await one('opname_sessions', 'id != ""')).id,
    hutang: (await one('supplier_invoices', 'paid_amount > 0 && po_id != ""', 'due_date')).id,
  };
}

/** Semua rute + modul penentu hak akses; write = tidak untuk finance. */
async function allRoutes(url, ids) {
  const pb = await loginDemo(url, DEMO_EMAIL.owner, PASSWORD);
  const card = (await pb.collection('products').getFirstListItem(`code = "${ids.product}"`)).id;
  const r = (name, hash, mod = hash.split('/')[0], write = false) => ({ name, hash, mod, write });
  return [
    r('menu', '', null),
    r('penjualan', 'penjualan'), r('penjualan-baru', 'penjualan/baru', 'penjualan', true),
    r('penjualan-detail', `penjualan/${ids.order}`), r('penjualan-ubah', `penjualan/${ids.draft}/ubah`, 'penjualan', true),
    r('kasir', 'kasir'), r('surat-jalan', 'surat-jalan'), r('surat-jalan-detail', `surat-jalan/${ids.sj}`),
    r('stok', 'stok'), r('stok-mutasi', 'stok/mutasi'), r('stok-kartu', `stok/${card}`),
    { ...r('stok-harga', 'stok/harga'), roles: ['owner'] },
    r('produksi', 'produksi'), r('produksi-baru', 'produksi/baru', 'produksi', true), r('produksi-detail', `produksi/${ids.production}`),
    r('opname', 'opname'), r('opname-baru', 'opname/baru', 'opname', true), r('opname-detail', `opname/${ids.opname}`),
    r('pembelian', 'pembelian'), r('pembelian-baru', 'pembelian/baru', 'pembelian', true),
    r('pembelian-detail', `pembelian/${ids.po}`), r('pembelian-ubah', `pembelian/${ids.poDraft}/ubah`, 'pembelian', true),
    r('piutang', 'piutang'), r('piutang-detail', `piutang/${encodeURIComponent(ids.customer)}`),
    r('hutang', 'hutang'), r('hutang-detail', `hutang/${ids.hutang}`),
    r('arsip', 'arsip'), r('marketplace', 'marketplace'), r('laporan', 'laporan'),
    r('pelanggan', 'pelanggan'), r('supplier', 'supplier'), r('aktivitas', 'aktivitas'), r('pengguna', 'pengguna'), r('pengaturan', 'pengaturan'),
    r('cetak-sj', `cetak/sj/${ids.sj}`, 'surat-jalan'), r('cetak-nota', `cetak/nota/${ids.order}`, 'penjualan'),
    r('cetak-invoice', `cetak/invoice/${ids.order}`, 'penjualan'), r('cetak-po', `cetak/po/${ids.po}`, 'pembelian'),
    r('cetak-map-po', `cetak/map-po/${ids.poDone}`, 'pembelian'), r('cetak-opname', 'cetak/opname', 'opname'),
  ];
}

/** Buka rute lalu tunggu data selesai dimuat. Diulang bila Vite sempat error (file sedang diedit). */
async function open(page, hash) {
  for (let i = 0; i < 4; i++) {
    await page.goto(`${WEB}/#/${hash}`);
    await page.waitForTimeout(900);
    await page.waitForFunction(() => !/Memuat/.test(document.body.innerText), { timeout: 8000 }).catch(() => {});
    const broken = await page.evaluate(() => !!document.querySelector('vite-error-overlay') || !document.querySelector('#root')?.childElementCount);
    if (!broken) return true;
    await page.waitForTimeout(4000);
    await page.reload();
  }
  console.log(`  [GAGAL] halaman ${hash} tetap error`);
  return false;
}

async function newPage(browser, role, options) {
  const context = await browser.newContext({ locale: 'id-ID', timezoneId: 'Asia/Jakarta', ...options });
  const page = await context.newPage();
  if (role) {
    await open(page, '');
    await page.getByLabel('Email').fill(DEMO_EMAIL[role]);
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await page.getByRole('button', { name: 'Keluar' }).waitFor({ timeout: 20000 });
  }
  return page;
}

/** Ukur masalah UI di halaman yang sedang terbuka. */
function inspect(page, mobile) {
  const width = page.viewportSize().width;
  return page.evaluate(
    ({ width, mobile }) => {
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none';
      };
      const name = (el) =>
        `${el.tagName.toLowerCase()}${el.type ? `[${el.type}]` : ''} "${(el.getAttribute('aria-label') || el.innerText || el.placeholder || el.title || el.className || '').toString().trim().slice(0, 40)}"`;
      const scrollWidth = document.documentElement.scrollWidth;
      const small = !mobile
        ? []
        : [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=tab]')]
            // checkbox/radio di dalam label: area sentuhnya adalah label
            .map((el) => (/checkbox|radio/.test(el.type) ? el.closest('label') || el : el))
            .filter(visible)
            .map((el) => ({ el: name(el), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }))
            .filter((x) => x.w < 32 || x.h < 32);
      const unlabelled = [...document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea')]
        .filter(visible)
        .filter((el) => !el.labels?.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !el.title)
        .map(name);
      return { overflow: scrollWidth > width + 1 ? scrollWidth : 0, small, unlabelled };
    },
    { width, mobile }
  );
}

async function audit(browser, url, ids) {
  mkdirSync(AUDIT_DIR, { recursive: true });
  const routes = await allRoutes(url, ids);
  const report = [];
  const desktop = { viewport: { width: 1366, height: 860 }, deviceScaleFactor: 1 };
  const hp = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };

  for (const [role, device, options] of [
    [null, 'desktop', desktop], [null, 'hp', hp],
    ['owner', 'desktop', desktop], ['gudang', 'desktop', desktop], ['finance', 'desktop', desktop],
    ['owner', 'hp', hp], ['gudang', 'hp', hp],
  ]) {
    const page = await newPage(browser, role, options);
    let errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    // hak akses dibaca dari src/modules/registry.js lewat Vite (file itu tidak bisa di-import Node langsung)
    const denied = !role ? [] : await page.evaluate(
      async ({ role, mods }) => {
        const { canOpen } = await import('/src/modules/registry.js');
        return mods.filter((m) => !canOpen(m, role));
      },
      { role, mods: [...new Set(routes.map((r) => r.mod).filter(Boolean))] }
    );
    const list = !role
      ? [{ name: 'login', hash: '' }]
      : routes.filter((r) => !denied.includes(r.mod) && !(r.write && role === 'finance') && (!r.roles || r.roles.includes(role)));
    for (const r of list) {
      errors = [];
      const file = `${role || 'tamu'}-${device}-${r.name}.png`;
      const ok = await open(page, r.hash);
      await page.screenshot({ path: path.join(AUDIT_DIR, file), fullPage: true });
      report.push({ file, role: role || 'tamu', device, route: `#/${r.hash}`, loaded: ok, consoleErrors: errors, ...(await inspect(page, device === 'hp')) });
    }
    console.log(`  ${role || 'tamu'} ${device}: ${list.length} halaman`);
    await page.context().close();
  }
  writeFileSync(path.join(AUDIT_DIR, 'audit.json'), JSON.stringify(report, null, 2));
}

async function manual(browser, url, ids) {
  mkdirSync(MANUAL_DIR, { recursive: true });
  const routes = Object.fromEntries((await allRoutes(url, ids)).map((r) => [r.name, r.hash]));
  const options = { viewport: { width: 1366, height: 860 }, deviceScaleFactor: 2 };
  let page = await newPage(browser, null, options);
  const snap = async (file) => {
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(MANUAL_DIR, file) });
    console.log(`  [OK] Saved ${file}`);
  };
  const shot = async (file, route) => {
    await open(page, routes[route]);
    await snap(file);
  };

  await open(page, '');
  await snap('00_login.png');
  page = await newPage(browser, 'owner', options);
  for (const [file, route] of [
    ['01_launcher_owner', 'menu'], ['02_penjualan_list', 'penjualan'], ['03_penjualan_baru', 'penjualan-baru'], ['04_pesanan_detail', 'penjualan-detail'],
    ['05_kasir_pos', 'kasir'], ['06_surat_jalan_list', 'surat-jalan'], ['07_surat_jalan_detail', 'surat-jalan-detail'], ['08_pembelian_list', 'pembelian'],
    ['09_pembelian_baru', 'pembelian-baru'], ['10_pembelian_detail_terima', 'pembelian-detail'], ['11_stok_katalog', 'stok'], ['12_stok_mutasi', 'stok-mutasi'],
    ['13_stok_opname_list', 'opname'], ['14_stok_opname_baru', 'opname-baru'], ['15_stok_harga_modal', 'stok-harga'], ['16_stok_kartu_detail', 'stok-kartu'],
    ['17_keuangan_piutang', 'piutang'], ['18_keuangan_piutang_detail', 'piutang-detail'], ['19_keuangan_hutang', 'hutang'], ['20_marketplace', 'marketplace'],
    ['21_arsip', 'arsip'], ['22_laporan', 'laporan'], ['23_master_pelanggan', 'pelanggan'], ['24_master_supplier', 'supplier'],
    ['25_admin_pengguna', 'pengguna'], ['26_admin_aktivitas', 'aktivitas'], ['27_admin_pengaturan', 'pengaturan'],
    ['30_produksi_list', 'produksi'], ['31_produksi_baru', 'produksi-baru'], ['32_produksi_detail', 'produksi-detail'],
    ['34_pembelian_ppn', 'pembelian-ubah'], ['36_keuangan_hutang_detail', 'hutang-detail'],
  ]) {
    await shot(`${file}.png`, route);
  }

  await open(page, 'penjualan/baru');
  await page.getByText('Online (Marketplace)').click();
  await snap('33_penjualan_online.png');
  await open(page, '');
  await page.getByRole('button', { name: 'Ganti password' }).click();
  await snap('35_ganti_password.png');

  for (const [role, file] of [['gudang', '28_launcher_gudang.png'], ['finance', '29_launcher_keuangan.png']]) {
    page = await newPage(browser, role, options);
    await snap(file);
  }
}

async function run() {
  console.log('1. Menyiapkan database demo di port ' + PB_PORT + '...');
  const demo = await createDemoServer(PB_PORT, PASSWORD);
  let vite;
  let browser;
  try {
    console.log('2. Memulai Vite di port ' + WEB_PORT + '...');
    // dipanggil lewat node langsung (tanpa shell) supaya kill() benar-benar menghentikan Vite
    vite = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(WEB_PORT), '--strictPort'], {
      cwd: ROOT, stdio: 'ignore', env: { ...process.env, PB_URL: demo.url },
    });
    await waitForHttp(`${WEB}/`);
    if (vite.exitCode !== null) throw new Error(`Vite gagal start (port ${WEB_PORT} sudah dipakai?)`);
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const ids = await demoIds(demo.url);
    await (AUDIT_DIR ? audit : manual)(browser, demo.url, ids);
    console.log('\nSemua screenshot berhasil diambil!');
  } finally {
    await browser?.close();
    vite?.kill();
    await demo.stop();
  }
}

run().catch((err) => {
  console.error('Error saat capture screenshot:', err?.response ? JSON.stringify(err.response) : '', err);
  process.exit(1);
});

// Beranda per peran: ikon aplikasi per modul + panel kerja berisi angka asli.
import React, { useEffect, useMemo, useState } from 'react';
import { pb } from '../lib/pb';
import { href } from '../lib/router';
import { useSession } from '../lib/session';
import { useRecords } from '../lib/data';
import { date, num, rp, today } from '../lib/format';
import { bucketSeries, cashIn, salesStats } from '../lib/report';
import { GROUPS, GROUP_ORDER, MODULES } from '../modules/registry';
import { ORDER_COMMITTED, RECEIVABLE_FILTER, dueTone } from '../lib/status';
import { Badge, Input, Kpi, Panel } from '../ui/core';
import { BarChart } from '../ui/Chart';
import { Topbar } from './Shell';

const READY = 'deleted = false && (status = "lunas" || (release_approved = true && (status = "baru" || status = "dp")))';
const overdueInvoices = () => `deleted = false && paid_amount < total_amount && due_date != "" && due_date < "${today()}"`;
const overdueOrders = () => `${RECEIVABLE_FILTER} && due_date != "" && due_date < "${today()}"`;
const sum = (items, fn) => items.reduce((s, x) => s + fn(x), 0);
const owed = (i) => i.total_amount - i.paid_amount;

/** counts[k] undefined = belum dimuat atau gagal (jangan dianggap 0) */
function useCounts(role) {
  const [state, setState] = useState({ counts: {}, loaded: false, failed: false });
  useEffect(() => {
    let alive = true;
    const run = () => {
      const queries = {
        pesananDp: ['sales_orders', 'deleted = false && status = "baru" && channel = "pesanan"'],
        siapKeluar: ['sales_orders', READY],
        poBelum: ['purchase_orders', '(state = "dikirim" || state = "sebagian")'],
        sjJalan: ['deliveries', 'status = "dikirim"'],
        draft: ['sales_orders', 'status = "draft" && deleted = false'],
      };
      if (role === 'owner' || role === 'finance') {
        queries.piutangLewat = ['sales_orders', overdueOrders()];
        queries.hutangLewat = ['supplier_invoices', overdueInvoices()];
      }
      Promise.all(
        Object.entries(queries).map(async ([k, [c, f]]) => {
          try {
            return [k, (await pb.collection(c).getList(1, 1, { filter: f, skipTotal: false })).totalItems];
          } catch {
            return [k, undefined];
          }
        })
      ).then((pairs) => alive && setState({ counts: Object.fromEntries(pairs), loaded: true, failed: pairs.some(([, n]) => n === undefined) }));
    };
    run();
    const timer = setInterval(run, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [role]);
  return state;
}

const FAILED = 'Sebagian angka gagal dimuat';
const pending = (r) => r.loading && r.items.length === 0;
const val = (r, fn) => (r.error ? 'gagal dimuat' : pending(r) ? '...' : fn());

function ListPanel({ title, source, rows, empty, more }) {
  return (
    <Panel title={title} actions={more && <a className="small" href={more}>Lihat semua</a>} bodyClass="">
      {source.error ? (
        <p className="home-note text-bad">{FAILED}</p>
      ) : pending(source) ? (
        <p className="home-note muted">Memuat...</p>
      ) : rows.length === 0 ? (
        <p className="home-note muted">{empty}</p>
      ) : (
        <div className="todo-list">
          {rows.map((r) => (
            <a key={r.key} href={r.to}>
              <span className="home-row">
                <b>{r.title}</b>
                <span className="small muted">{r.sub}</span>
              </span>
              {r.end}
            </a>
          ))}
        </div>
      )}
    </Panel>
  );
}

// Owner: omzet & laba. Satu query mencakup bulan ini, bulan lalu, dan 14 hari terakhir.
function OwnerWork({ hidden, todo }) {
  const t = today();
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lm = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
  const orders = useRecords('sales_orders', { filter: `date >= "${lm}-01" && date <= "${t}" && status != "batal" && ${ORDER_COMMITTED}`, sort: 'date' });
  const overdue = useRecords('sales_orders', { filter: overdueOrders() });

  const s = useMemo(() => {
    const month = salesStats(orders.items.filter((o) => o.date >= `${t.slice(0, 7)}-01`));
    // tanggal yang sama bulan lalu; "31" tetap aman karena dibandingkan sebagai teks dalam bulan itu
    const before = sum(orders.items.filter((o) => o.date >= `${lm}-01` && o.date <= `${lm}-${t.slice(8)}`), (o) => o.total_amount);
    return {
      month,
      today: sum(orders.items.filter((o) => o.date === t), (o) => o.total_amount),
      change: before > 0 ? Math.round(((month.omzet - before) / before) * 100) : null,
      series: bucketSeries(salesStats(orders.items).days, today(-13), t),
    };
  }, [orders.items, t, lm]);

  const month = { p: 'bulan' };
  return (
    <>
      <div className="kpis home-kpis" hidden={hidden}>
        <Kpi label="Omzet hari ini" value={val(orders, () => rp(s.today))} to={['laporan']} query={{ p: 'hari' }} />
        <Kpi
          label="Omzet bulan ini"
          to={['laporan']}
          query={month}
          value={val(orders, () => (
            <>
              {rp(s.month.omzet)}
              {s.change !== null && (
                <span className={`kpi-note ${s.change < 0 ? 'text-bad' : ''}`}>
                  {s.change < 0 ? `↓ turun ${-s.change}%` : s.change > 0 ? `↑ naik ${s.change}%` : 'sama'} dari periode sama bulan lalu
                </span>
              )}
            </>
          ))}
        />
        <Kpi
          label="Laba kotor bulan ini"
          to={['laporan']}
          query={month}
          tone={s.month.gross < 0 ? 'bad' : undefined}
          value={val(orders, () =>
            s.month.hpp > 0 ? (
              <>
                {rp(s.month.gross)}
                <span className="kpi-note">margin {s.month.grossPct}%</span>
              </>
            ) : (
              'belum ada data'
            )
          )}
        />
        <Kpi label="Piutang lewat jatuh tempo" value={val(overdue, () => rp(sum(overdue.items, (o) => o.remaining_amount)))} to={['piutang']} query={{ f: 'lewat' }} />
      </div>
      <div className="launcher-side" hidden={hidden}>
        {todo}
        <Panel title="Omzet 14 hari terakhir" actions={<a className="small" href={href(['laporan'])}>Buka Laporan</a>}>
          {orders.error ? (
            <p className="small text-bad">{FAILED}</p>
          ) : pending(orders) ? (
            <p className="small muted">Memuat...</p>
          ) : (
            <BarChart data={s.series} value={(d) => d.total} format={rp} height={160} name="Omzet 14 hari terakhir" />
          )}
        </Panel>
      </div>
    </>
  );
}

// Gudang: tanpa omzet, laba, atau harga.
function GudangWork({ hidden, todo }) {
  const { products, productsLoading, productsError } = useSession();
  const ready = useRecords('sales_orders', { filter: READY, sort: 'date', limit: 6 });
  const low = products
    .filter((p) => p.min_stock > 0 && p.stock <= p.min_stock)
    .sort((a, b) => a.stock / a.min_stock - b.stock / b.min_stock)
    .slice(0, 6);
  return (
    <div className="launcher-side" hidden={hidden}>
      {todo}
      <ListPanel
        title="Siap dikirim / diambil"
        source={ready}
        empty="Tidak ada pesanan yang menunggu dikirim."
        more={href(['penjualan'], { tab: 'siap' })}
        rows={ready.items.map((o) => ({
          key: o.id,
          to: href(['penjualan', o.id]),
          title: o.customer,
          sub: o.order_no,
          end: <span className="small muted nowrap">{num((o.items || []).length)} jenis barang</span>,
        }))}
      />
      <ListPanel
        title="Stok menipis"
        source={{ items: products, loading: productsLoading, error: productsError }}
        empty="Semua stok di atas minimum."
        more={href(['stok'], { f: 'menipis' })}
        rows={low.map((p) => ({
          key: p.id,
          to: href(['stok', p.id]),
          title: p.name,
          sub: p.code,
          end: (
            <span className="num nowrap">
              {num(p.stock)} / {num(p.min_stock)}
            </span>
          ),
        }))}
      />
    </div>
  );
}

function FinanceWork({ hidden, todo }) {
  const t = today();
  const payments = useRecords('payments', { filter: `date >= "${t.slice(0, 7)}-01" && date <= "${t}"` });
  const overdue = useRecords('sales_orders', { filter: overdueOrders() });
  const overdueInv = useRecords('supplier_invoices', { filter: overdueInvoices() });
  const receivables = useRecords('sales_orders', { filter: `${RECEIVABLE_FILTER} && due_date != ""`, sort: 'due_date', limit: 6 });
  const payables = useRecords('supplier_invoices', { filter: 'deleted = false && paid_amount < total_amount && due_date != ""', sort: 'due_date', limit: 6 });

  const due = (dueDate, remaining) => {
    const d = dueTone(dueDate, remaining);
    return (
      <span className="home-row end">
        <span className="num">{rp(remaining)}</span>
        <Badge tone={d.tone}>{d.label}</Badge>
      </span>
    );
  };

  return (
    <>
      <div className="kpis home-kpis" hidden={hidden}>
        <Kpi label="Kas masuk bulan ini" value={val(payments, () => rp(cashIn(payments.items)))} to={['laporan']} query={{ p: 'bulan' }} />
        <Kpi label="Piutang lewat jatuh tempo" value={val(overdue, () => rp(sum(overdue.items, (o) => o.remaining_amount)))} to={['piutang']} query={{ f: 'lewat' }} />
        <Kpi label="Hutang lewat jatuh tempo" value={val(overdueInv, () => rp(sum(overdueInv.items, owed)))} to={['hutang']} query={{ f: 'lewat' }} />
      </div>
      <div className="launcher-side" hidden={hidden}>
        {todo}
        <ListPanel
          title="Piutang jatuh tempo terdekat"
          source={receivables}
          empty="Tidak ada piutang dengan jatuh tempo."
          more={href(['piutang'])}
          rows={receivables.items.map((o) => ({
            key: o.id,
            to: href(['piutang', o.customer]),
            title: o.customer,
            sub: `${o.order_no} · ${date(o.due_date)}`,
            end: due(o.due_date, o.remaining_amount),
          }))}
        />
        <ListPanel
          title="Hutang supplier jatuh tempo terdekat"
          source={payables}
          empty="Tidak ada hutang dengan jatuh tempo."
          more={href(['hutang'])}
          rows={payables.items.map((i) => ({
            key: i.id,
            to: href(['hutang', i.id]),
            title: i.supplier,
            sub: `${i.invoice_no} · ${date(i.due_date)}`,
            end: due(i.due_date, owed(i)),
          }))}
        />
      </div>
    </>
  );
}

const WORK = { owner: OwnerWork, gudang: GudangWork, finance: FinanceWork };
const longDate = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function Launcher() {
  const { role, user, products, productsError } = useSession();
  const [query, setQuery] = useState('');
  const { counts, loaded, failed } = useCounts(role);
  const lowStock = useMemo(() => products.filter((p) => p.min_stock > 0 && p.stock <= p.min_stock).length, [products]);
  const anyFailed = failed || !!productsError;

  const badge = {
    penjualan: counts.siapKeluar + counts.pesananDp, // NaN (gagal/belum dimuat) -> badge tidak tampil
    pembelian: counts.poBelum,
    stok: lowStock,
    'surat-jalan': counts.sjJalan,
    piutang: counts.piutangLewat,
    hutang: counts.hutangLewat,
  };

  const apps = MODULES.filter((m) => m.roles.includes(role)).filter((m) => !query || m.title.toLowerCase().includes(query.toLowerCase()));

  const tile = (m) => (
    <a key={m.id} className="app-tile" href={href([m.id])}>
      <span className="icon">{m.icon}</span>
      <span className="label">{m.title}</span>
      {badge[m.id] > 0 && <span className="badge-count" aria-label={`${badge[m.id]} perlu ditindaklanjuti`}>{badge[m.id]}</span>}
    </a>
  );

  const todos = [
    counts.siapKeluar > 0 && { to: ['penjualan'], query: { tab: 'siap' }, label: 'Pesanan lunas / diizinkan, siap dikirim atau diambil', n: counts.siapKeluar, roles: ['owner', 'gudang'] },
    counts.draft > 0 && { to: ['penjualan'], query: { tab: 'draft' }, label: 'Draft pesanan belum diselesaikan', n: counts.draft, roles: ['owner', 'gudang'] },
    counts.pesananDp > 0 && { to: ['penjualan'], query: { tab: 'baru' }, label: 'Pesanan masuk menunggu DP', n: counts.pesananDp },
    counts.poBelum > 0 && { to: ['pembelian'], query: { tab: 'proses' }, label: 'PO belum diterima lengkap', n: counts.poBelum },
    counts.sjJalan > 0 && { to: ['surat-jalan'], query: { tab: 'dikirim' }, label: 'Surat jalan belum dikonfirmasi diterima', n: counts.sjJalan, roles: ['owner', 'gudang'] },
    lowStock > 0 && { to: ['stok'], query: { f: 'menipis' }, label: 'Barang di bawah stok minimum', n: lowStock },
    counts.piutangLewat > 0 && { to: ['piutang'], query: { f: 'lewat' }, label: 'Piutang lewat jatuh tempo', n: counts.piutangLewat },
    counts.hutangLewat > 0 && { to: ['hutang'], query: { f: 'lewat' }, label: 'Hutang supplier lewat jatuh tempo', n: counts.hutangLewat },
  ].filter((t) => t && (!t.roles || t.roles.includes(role)));

  const todo = (
    <Panel title="Perlu dikerjakan" bodyClass="">
      {anyFailed && <p className="home-note text-bad">{FAILED}</p>}
      {todos.length > 0 ? (
        <div className="todo-list">
          {todos.map((t) => (
            <a key={t.label} href={href(t.to, t.query)}>
              <span>{t.label}</span>
              <b className="num">{t.n}</b>
            </a>
          ))}
        </div>
      ) : (
        !anyFailed && <p className="home-note muted">{loaded ? 'Tidak ada yang tertunda.' : 'Memuat...'}</p>
      )}
    </Panel>
  );

  const Work = WORK[role] || GudangWork;

  return (
    <>
      <Topbar moduleId={null} path={[]} />
      <main className="launcher">
        <div className="launcher-head">
          <div>
            <h1>Halo, {user.name || user.email}</h1>
            <p className="small muted">{longDate.format(new Date())}</p>
          </div>
          <Input className="launcher-search" placeholder="Cari menu..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Cari menu" />
        </div>
        <div className={`launcher-body ${query ? 'searching' : ''}`}>
          {/* ikon lebih dulu di DOM; di HP panel kerja dinaikkan lewat grid-template-areas */}
          <div className="launcher-apps">
            {query ? (
              <div className="launcher-grid">{apps.map(tile)}</div>
            ) : (
              (GROUP_ORDER[role] || GROUP_ORDER.owner)
                .map((k) => GROUPS.find((g) => g.key === k))
                .map((g) => ({ ...g, apps: g.ids.map((id) => apps.find((m) => m.id === id)).filter(Boolean) }))
                .filter((g) => g.apps.length > 0)
                .map((g) => (
                  <section key={g.key} className="launcher-group" aria-label={g.title}>
                    <h2>{g.title}</h2>
                    <div className="launcher-grid">{g.apps.map(tile)}</div>
                  </section>
                ))
            )}
            {query && apps.length === 0 && <p className="muted">Tidak ada menu "{query}".</p>}
          </div>
          <Work hidden={!!query} todo={todo} />
        </div>
      </main>
    </>
  );
}

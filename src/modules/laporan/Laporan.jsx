// Laporan per periode: omzet per saluran, kas masuk/keluar, piutang & hutang, barang terlaris, nilai stok.
import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useRecords } from '../../lib/data';
import { replaceQuery, useRoute } from '../../lib/router';
import { useSession } from '../../lib/session';
import { date, num, rp, today } from '../../lib/format';
import { CHANNEL_LABEL, ORDER_COMMITTED, RECEIVABLE_FILTER, channelOf } from '../../lib/status';
import { bucketSeries, cashIn, salesStats } from '../../lib/report';
import { Button, Field, Input, Kpi, PageHeader, Panel, Segmented, Select } from '../../ui/core';
import { BarChart, HBar } from '../../ui/Chart';
import DataTable from '../../ui/DataTable';

function presetRange(key) {
  const d = new Date();
  const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  if (key === 'hari') return [today(), today()];
  if (key === '7') return [today(-6), today()];
  if (key === 'bulan') return [iso(new Date(d.getFullYear(), d.getMonth(), 1)), today()];
  if (key === 'lalu') return [iso(new Date(d.getFullYear(), d.getMonth() - 1, 1)), iso(new Date(d.getFullYear(), d.getMonth(), 0))];
  if (key === 'tahun') return [iso(new Date(d.getFullYear(), 0, 1)), today()];
  return null;
}

export default function Laporan() {
  const { query } = useRoute();
  const { products, productsLoading, productsError, reloadProducts } = useSession();
  const [metric, setMetric] = useState('total');
  const [topBy, setTopBy] = useState('qty');
  const preset = query.p || 'bulan';
  const [from, to] = preset === 'custom' ? [query.from || today(-30), query.to || today()] : presetRange(preset);
  const range = `date >= "${from}" && date <= "${to}"`;

  const orders = useRecords('sales_orders', { filter: `${range} && status != "batal" && ${ORDER_COMMITTED}`, sort: 'date' });
  const payments = useRecords('payments', { filter: range, sort: 'date' });
  const openOrders = useRecords('sales_orders', { filter: RECEIVABLE_FILTER });
  const invoices = useRecords('supplier_invoices', { filter: 'deleted = false' });

  const stats = useMemo(() => {
    const sales = salesStats(orders.items);
    const cashOut = payments.items.filter((p) => p.kind === 'supplier').reduce((s, p) => s + p.amount, 0);
    const receivable = openOrders.items.reduce((s, o) => s + o.remaining_amount, 0);
    const payable = invoices.items.reduce((s, i) => s + Math.max(0, i.total_amount - i.paid_amount), 0);
    const stockValue = products.reduce((s, p) => s + p.stock * (p.buy_price || 0), 0);
    return { ...sales, cashIn: cashIn(payments.items), cashOut, receivable, payable, stockValue };
  }, [orders.items, payments.items, openOrders.items, invoices.items, products]);
  const top = useMemo(() => [...stats.products].sort((a, b) => b[topBy] - a[topBy]).slice(0, 20), [stats.products, topBy]);
  const series = useMemo(() => bucketSeries(stats.days, from, to), [stats.days, from, to]);
  const shownMetric = stats.hpp > 0 ? metric : 'total';

  const sources = [orders, payments, openOrders, invoices, { error: productsError, reload: reloadProducts }];
  const failed = sources.filter((x) => x.error);
  // jangan tampilkan Rp 0 saat data belum ada atau gagal dimuat
  const val = (source, text) => (source.error ? 'gagal dimuat' : source.loading && !source.items?.length ? '...' : text);
  const stock = { error: productsError, loading: productsLoading, items: products };

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        orders.items.map((o) => ({
          Tanggal: o.date,
          'No. Nota': o.order_no,
          Jenis: channelOf(o) === 'marketplace' ? 'Online' : 'Offline',
          Saluran: CHANNEL_LABEL[channelOf(o)],
          Toko: o.store || '',
          Customer: o.customer,
          Total: o.total_amount,
          Dibayar: o.paid_amount,
          Sisa: o.remaining_amount,
          'HPP (harga modal)': (o.items || []).reduce((s, it) => s + (it.cost > 0 ? it.cost * (Number(it.qty) || 0) : 0), 0),
          Status: o.status,
        }))
      ),
      'Penjualan'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(payments.items.map((p) => ({ Tanggal: p.date, Jenis: p.kind === 'customer' ? 'Masuk' : 'Keluar', Referensi: p.ref_no, Mitra: p.partner, Metode: p.method, Jumlah: p.amount }))),
      'Kas'
    );
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(top.map((t) => ({ Kode: t.code, 'Nama Barang': t.name, Qty: t.qty, Nilai: t.total }))), 'Terlaris');
    XLSX.writeFile(wb, `Laporan Paletindo ${from} sd ${to}.xlsx`);
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Laporan' }]}
        title="Laporan"
        sub={`${date(from)} – ${date(to)}`}
        actions={
          <Button icon={Download} onClick={exportExcel}>
            Ekspor Excel
          </Button>
        }
      />
      <div className="table-tools">
        <Field label="Periode">
          <Select className="w-sm" value={preset} onChange={(e) => replaceQuery({ ...query, p: e.target.value })}>
            <option value="hari">Hari ini</option>
            <option value="7">7 hari terakhir</option>
            <option value="bulan">Bulan ini</option>
            <option value="lalu">Bulan lalu</option>
            <option value="tahun">Tahun ini</option>
            <option value="custom">Pilih tanggal...</option>
          </Select>
        </Field>
        {preset === 'custom' && (
          <>
            <Field label="Dari">
              <Input type="date" value={from} onChange={(e) => replaceQuery({ ...query, from: e.target.value })} />
            </Field>
            <Field label="Sampai">
              <Input type="date" value={to} onChange={(e) => replaceQuery({ ...query, to: e.target.value })} />
            </Field>
          </>
        )}
      </div>
      {failed.length > 0 && (
        <div className="alert error mb-3" role="alert">
          Sebagian data gagal dimuat, angka di halaman ini belum lengkap.{' '}
          <Button size="sm" onClick={() => failed.forEach((x) => x.reload())}>
            Coba lagi
          </Button>
        </div>
      )}
      <div className="kpis">
        <Kpi label="Omzet (semua saluran)" value={val(orders, rp(stats.omzet))} to={['penjualan']} />
        <Kpi label={`Laba kotor (margin ${stats.grossPct}%)`} value={val(orders, stats.hpp > 0 ? rp(stats.gross) : 'belum ada data')} tone={stats.gross < 0 ? 'bad' : stats.hpp > 0 ? 'ok' : undefined} />
        <Kpi label="Kas masuk" value={val(payments, rp(stats.cashIn))} />
        <Kpi label="Kas keluar (bayar supplier)" value={val(payments, rp(stats.cashOut))} />
        <Kpi label="Piutang saat ini" value={val(openOrders, rp(stats.receivable))} to={['piutang']} />
        <Kpi label="Hutang saat ini" value={val(invoices, rp(stats.payable))} to={['hutang']} />
        <Kpi label="Nilai stok (harga modal)" value={val(stock, rp(stats.stockValue))} to={['stok']} />
      </div>
      <p className="small muted mb-3">
        Laba kotor = nilai jual dikurangi harga modal saat barang keluar (HPP {rp(stats.hpp)}), sebelum biaya operasional dan pajak.
        {stats.noCost > 0 && ` ${num(stats.noCost)} baris penjualan lama belum punya data harga modal dan tidak ikut dihitung.`}
      </p>
      <div className="mb-3">
        <Panel
          title="Tren penjualan"
          actions={
            <div className="seg" role="radiogroup" aria-label="Nilai grafik">
              <button type="button" role="radio" aria-checked={shownMetric === 'total'} className={shownMetric === 'total' ? 'on' : ''} onClick={() => setMetric('total')}>
                Omzet
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={shownMetric === 'profit'}
                className={shownMetric === 'profit' ? 'on' : ''}
                onClick={() => setMetric('profit')}
                disabled={!(stats.hpp > 0)}
                title={stats.hpp > 0 ? undefined : 'Belum ada penjualan dengan data harga modal di periode ini'}
              >
                Laba kotor
              </button>
            </div>
          }
        >
          {orders.error ? (
            <p className="muted small">Grafik gagal dimuat.</p>
          ) : orders.loading && orders.items.length === 0 ? (
            <p className="muted small">Memuat...</p>
          ) : (
            <BarChart data={series} value={(d) => d[shownMetric]} format={rp} name={shownMetric === 'profit' ? 'Laba kotor' : 'Omzet'} />
          )}
        </Panel>
      </div>
      <div className="two-col">
        <Panel title="Omzet per saluran">
          {orders.error || (orders.loading && orders.items.length === 0) ? (
            <p className="muted small">{val(orders, '')}</p>
          ) : (
            <>
              <HBar
                format={rp}
                total={stats.omzet}
                rows={['pesanan', 'kasir', 'marketplace'].map((ch) => ({
                  key: ch,
                  label: `${CHANNEL_LABEL[ch]} (${ch === 'marketplace' ? 'online' : 'offline'})`,
                  value: stats.byChannel[ch] || 0,
                }))}
              />
              <div className="hbar-total">
                <span>Total</span>
                <span className="num">{rp(stats.omzet)}</span>
              </div>
            </>
          )}
        </Panel>
        <Panel
          title="Barang terlaris"
          bodyClass=""
          actions={
            <Segmented
              value={topBy}
              onChange={setTopBy}
              options={[
                { value: 'qty', label: 'Qty' },
                { value: 'total', label: 'Nilai' },
                { value: 'profit', label: 'Laba' },
              ]}
            />
          }
        >
          {top.length > 0 && (
            <div className="panel-body">
              <HBar
                format={topBy === 'qty' ? num : rp}
                total={stats.products.reduce((s, p) => s + Math.max(0, p[topBy]), 0)}
                rows={top.slice(0, 5).map((p) => ({ key: p.code, label: p.name, value: p[topBy] }))}
              />
            </div>
          )}
          <DataTable
            autoHeight
            pageSize={10}
            rows={top}
            rowKey={(t) => t.code}
            loading={orders.loading}
            error={orders.error}
            onRetry={orders.reload}
            columns={[
              { key: 'code', label: 'Kode', render: (t) => <span className="mono">{t.code}</span> },
              { key: 'name', label: 'Nama Barang' },
              { key: 'qty', label: 'Qty', align: 'right', render: (t) => num(t.qty) },
              { key: 'total', label: 'Nilai', align: 'right', render: (t) => num(t.total) },
              { key: 'profit', label: 'Laba Kotor', align: 'right', render: (t) => <span className={t.profit < 0 ? 'text-bad' : ''}>{num(t.profit)}</span> },
            ]}
          />
        </Panel>
      </div>
      <div className="mt-4">
        <Panel title="Penjualan per hari" bodyClass="">
          <DataTable
            autoHeight
            rows={stats.days}
            rowKey={(d) => d.date}
            loading={orders.loading}
            error={orders.error}
            onRetry={orders.reload}
            initialSort={{ key: 'date', dir: -1 }}
            columns={[
              { key: 'date', label: 'Tanggal', render: (d) => date(d.date) },
              { key: 'count', label: 'Transaksi', align: 'right', total: true },
              { key: 'total', label: 'Omzet', align: 'right', render: (d) => num(d.total), total: true },
              { key: 'paid', label: 'Sudah dibayar', align: 'right', render: (d) => num(d.paid), total: true },
              { key: 'profit', label: 'Laba Kotor', align: 'right', render: (d) => num(d.profit), total: true },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}

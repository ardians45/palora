// Grafik sederhana tanpa library: batang satu seri (SVG) dan daftar batang horizontal.
import React, { useEffect, useState } from 'react';
import { num } from '../lib/format';

const compactNf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
/** 2000000 -> "2 jt", 500000 -> "500 rb", 1200000000 -> "1,2 M" */
const compact = (v) => {
  const [div, unit] = Math.abs(v) >= 1e9 ? [1e9, ' M'] : Math.abs(v) >= 1e6 ? [1e6, ' jt'] : Math.abs(v) >= 1e3 ? [1e3, ' rb'] : [1, ''];
  return compactNf.format(v / div) + unit;
};

function niceStep(raw) {
  const pow = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw);
}

/** Batang dengan ujung data membulat (atas untuk positif, bawah untuk negatif). */
function barPath(x, w, base, end) {
  const r = Math.min(4, w / 2, Math.abs(base - end));
  const s = end < base ? 1 : -1;
  return `M${x},${base}V${end + s * r}Q${x},${end} ${x + r},${end}H${x + w - r}Q${x + w},${end} ${x + w},${end + s * r}V${base}Z`;
}

export function BarChart({ data, value = (d) => d.value, label = (d) => d.label, format = num, height = 220, name = 'Grafik' }) {
  const [el, setEl] = useState(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);

  const values = data.map((d) => value(d) || 0);
  if (values.every((v) => v === 0)) return <p className="muted small">Belum ada penjualan di periode ini.</p>;

  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const step = niceStep((max - min) / 3);
  const top = Math.ceil(max / step) * step;
  const bottom = Math.floor(min / step) * step;
  const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => bottom + i * step);

  const left = 52;
  const plotW = Math.max(0, width - left - 4);
  const plotH = height - 30;
  const slot = plotW / data.length;
  const barW = Math.max(1, Math.min(24, slot - 2));
  const y = (v) => 6 + ((top - v) / (top - bottom)) * plotH;
  const every = Math.max(1, Math.ceil(52 / (slot || 1)));
  const current = active !== null && active < data.length ? active : null;

  const pick = (e) => {
    const i = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - left) / slot);
    setActive(Math.max(0, Math.min(data.length - 1, i)));
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') return setActive(null);
    const move = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!move) return undefined;
    e.preventDefault();
    return setActive(Math.max(0, Math.min(data.length - 1, (current ?? data.length) + move)));
  };

  const peak = values.indexOf(max > 0 ? max : min);
  const summary = `${name}: ${data.length} periode, ${max > 0 ? 'tertinggi' : 'terendah'} ${format(values[peak])} pada ${data[peak].longLabel || label(data[peak])}. Panah kiri/kanan untuk melihat nilai.`;

  return (
    <div
      className="chart"
      ref={setEl}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onFocus={() => setActive((a) => a ?? data.length - 1)}
      onBlur={() => setActive(null)}
    >
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={summary}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
        >
          {current !== null && <rect className="chart-hl" x={left + current * slot} y={6} width={slot} height={plotH} />}
          {ticks.map((t) => (
            <g key={t}>
              <line className={t === 0 ? 'chart-base' : 'chart-grid'} x1={left} x2={width - 4} y1={y(t)} y2={y(t)} />
              <text x={left - 6} y={y(t) + 4} textAnchor="end">
                {compact(t)}
              </text>
            </g>
          ))}
          {values.map((v, i) =>
            v === 0 ? null : <path key={data[i].key ?? i} className={v < 0 ? 'chart-bar neg' : 'chart-bar'} d={barPath(left + i * slot + (slot - barW) / 2, barW, y(0), y(v))} />
          )}
          {data.map((d, i) =>
            i % every === 0 ? (
              <text key={d.key ?? i} x={Math.min(width - 22, left + i * slot + slot / 2)} y={height - 6} textAnchor="middle">
                {label(d)}
              </text>
            ) : null
          )}
        </svg>
      )}
      <div role="status">
        {current !== null && (
          <div className="chart-tip" style={{ left: Math.max(80, Math.min(width - 80, left + current * slot + slot / 2)) }}>
            <span>{data[current].longLabel || label(data[current])}</span>
            <b className="num">{format(values[current])}</b>
          </div>
        )}
      </div>
    </div>
  );
}

/** rows: [{ key, label, value }]; persen terhadap `total` (default: jumlah nilai positif). */
export function HBar({ rows, total, format = num }) {
  const sum = total ?? rows.reduce((s, r) => s + Math.max(0, r.value), 0);
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
  return (
    <ul className="hbar">
      {rows.map((r) => (
        <li key={r.key}>
          <span className="hbar-name">{r.label}</span>
          <span className="num">{format(r.value)}</span>
          <span className="num muted small">{sum > 0 ? Math.round((r.value / sum) * 100) : 0}%</span>
          <span className="hbar-track" aria-hidden="true">
            <span className={r.value < 0 ? 'neg' : ''} style={{ width: `${(Math.abs(r.value) / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

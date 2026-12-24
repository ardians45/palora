"""Membuat ulang diagram (SVG + PNG) dan Bahan_Skripsi_PALORA.docx.

    python docs/skripsi/buat.py

Perlu: python-docx, node_modules repo (playwright + Microsoft Edge), backend/pocketbase.exe.
Kamus data dibaca dari PocketBase sementara (database di folder temp, port acak), bukan dari pb_data.
"""
import json
import re
import subprocess
import textwrap
from html import escape
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

OUT = Path(__file__).resolve().parent
REPO = OUT.parent.parent

INK, GRAY, BLUE, PALE, SOFT = "#111111", "#666666", "#1f4e9c", "#e8effa", "#f2f2f2"


# ---------------------------------------------------------------- kanvas SVG
class Svg:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.back, self.lines, self.front = [], [], []
        self.nodes, self.segs, self.borders = [], [], []  # untuk cek tabrakan

    def rect(self, x, y, w, h, fill="#fff", stroke=INK, sw=2, rx=0, layer=None):
        (self.front if layer is None else layer).append(
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')

    def text(self, x, y, lines, size=22, anchor="middle", weight="normal", color=INK, box=None, label=False):
        attr = f' data-box="{",".join(str(round(v)) for v in box)}"' if box else ""
        attr += ' class="lbl"' if label else ""
        for i, s in enumerate(lines):
            self.front.append(f'<text x="{x}" y="{y + i * size * 1.2:.1f}" font-size="{size}" text-anchor="{anchor}" '
                              f'font-weight="{weight}" fill="{color}"{attr}>{escape(s)}</text>')

    def line(self, pts, dash="", color=INK, arrow=True, sw=2):
        self.segs += list(zip(pts, pts[1:]))
        path = " ".join(f"{x},{y}" for x, y in pts)
        extra = f' stroke-dasharray="{dash}"' if dash else ""
        extra += ' marker-end="url(#a)"' if arrow else ""
        self.lines.append(f'<polyline points="{path}" fill="none" stroke="{color}" stroke-width="{sw}"{extra}/>')

    def check(self, name):
        def inside(seg, n):
            (x1, y1), (x2, y2) = seg
            x, y, w, h = n
            return max(min(x1, x2), x + 2) < min(max(x1, x2), x + w - 2) + 0.1 and \
                max(min(y1, y2), y + 2) < min(max(y1, y2), y + h - 2) + 0.1
        for s in self.segs:
            for n in self.nodes:
                assert not inside(s, n), f"{name}: garis {s} menembus kotak {n}"
        for (x1, y1), (x2, y2) in self.segs:
            for bx in self.borders:
                assert x1 != x2 or abs(x1 - bx) >= 12, f"{name}: garis tegak x={x1} berimpit batas lajur {bx}"
        for i, a in enumerate(self.nodes):
            for b in self.nodes[i + 1:]:
                assert a[0] + a[2] <= b[0] or b[0] + b[2] <= a[0] or a[1] + a[3] <= b[1] or b[1] + b[3] <= a[1], \
                    f"{name}: kotak bertumpuk {a} {b}"

    def save(self, name):
        self.check(name)
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" '
               f'font-family="Arial, Helvetica, sans-serif">'
               f'<defs><marker id="a" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="7" markerHeight="7" orient="auto">'
               f'<path d="M0,0 L10,5 L0,10 z" fill="{INK}"/></marker></defs>'
               f'<rect width="100%" height="100%" fill="#fff"/>' + "".join(self.back + self.lines + self.front) + "</svg>")
        (OUT / f"{name}.svg").write_text(svg, encoding="utf-8")
        return {"name": name, "w": self.w, "h": self.h, "nodes": self.nodes, "segs": self.segs, "borders": self.borders}


# ---------------------------------------------------------------- swimlane
def swimlane(name, lanes, height, nodes, edges):
    """nodes: id -> (lajur, y_tengah, jenis, teks). edges: (dari, sisi, ke, sisi, belokan, label, posisi_label)."""
    lw = 1200 // len(lanes)
    s = Svg(1200, height)
    for i, title in enumerate(lanes):
        s.rect(i * lw + 1, 1, lw, height - 2, fill="#fff", stroke=GRAY, sw=1.5, layer=s.back)
        s.rect(i * lw + 1, 1, lw, 60, fill=BLUE, stroke=BLUE, layer=s.back)
        s.text(i * lw + lw / 2, 39, [title], size=23, weight="bold", color="#fff")
    s.borders = [i * lw + 1 for i in range(len(lanes) + 1)]
    box = {}
    for key, (lane, cy, kind, txt) in nodes.items():
        cx = lane * lw + lw // 2
        w = min(lw - 36, 270 if len(lanes) == 4 else 310)
        fs = 21
        lines = []
        for part in txt.split("\n"):
            lines += textwrap.wrap(part, int((w - (110 if kind == "if" else 20)) / (fs * 0.53)))
        h = {"if": 66 + len(lines) * 26, "end": 50}.get(kind, 24 + len(lines) * 26)
        x, y = cx - w // 2, cy - h // 2
        if kind == "if":
            s.front.append(f'<polygon points="{cx},{y} {x + w},{cy} {cx},{y + h} {x},{cy}" fill="{PALE}" stroke="{BLUE}" stroke-width="2"/>')
        elif kind == "end":
            s.rect(x, y, w, h, fill=INK, rx=h // 2)
        else:
            s.rect(x, y, w, h, fill=PALE if lanes[lane] == "Sistem" else "#fff", stroke=BLUE if lanes[lane] == "Sistem" else INK, rx=8)
        s.text(cx, cy - (len(lines) - 1) * 12.6 + 7, lines, size=fs, color="#fff" if kind == "end" else INK,
               box=(x, y, w, h))
        s.nodes.append((x, y, w, h))
        box[key] = {"t": (cx, y), "b": (cx, y + h), "l": (x, cy), "r": (x + w, cy)}
    for a, pa, b, pb, via, *lab in edges:
        p, q = box[a][pa], box[b][pb]
        if isinstance(via, list):  # titik belok ditulis manual
            pts = [p, *via, q]
        elif via == "-":
            pts = [p, q]
        elif via == "hv":
            pts = [p, (q[0], p[1]), q]
        elif via == "vh":
            pts = [p, (p[0], q[1]), q]
        elif via[0] == "y":  # turun dulu, geser di y tersebut, lalu turun
            pts = [p, (p[0], via[1]), (q[0], via[1]), q]
        else:  # ("x", nilai): lewat jalur tegak di x tersebut
            pts = [p, (via[1], p[1]), (via[1], q[1]), q]
        s.line(pts)
        if lab:
            text, x, y = lab
            s.text(x, y, text.split("\n"), size=19, color=BLUE, weight="bold", label=True)
    return s.save(name)


def sales():
    n = {
        "start": (0, 100, "end", "Mulai"),
        "order": (0, 200, "box", "Memesan barang (datang langsung / WhatsApp)"),
        "input": (1, 200, "box", "Input pesanan (boleh disimpan draft), lalu simpan"),
        "no": (2, 320, "box", "Hitung total & PPN, beri nomor INV, status BARU"),
        "konf": (1, 440, "box", "Cetak & kirim Konfirmasi Pesanan"),
        "bayar": (0, 560, "box", "Membayar DP atau lunas"),
        "catat": (1, 560, "box", "Catat pembayaran + bukti (Keuangan juga bisa)"),
        "stat": (2, 680, "box", "Status DP (min. 25%) atau LUNAS"),
        "izin": (2, 810, "if", "Lunas atau diizinkan Owner?"),
        "keluar": (1, 930, "box", "Keluarkan barang: dikirim atau diambil sendiri"),
        "stok": (2, 1050, "box", "Potong stok; bila dikirim terbitkan surat jalan (DIKIRIM)"),
        "kirim": (2, 1180, "if", "Dikirim?"),
        "terima": (0, 1270, "box", "Menerima barang & menandatangani surat jalan"),
        "konfirm": (1, 1390, "box", "Konfirmasi diterima (nama penerima, foto SJ)"),
        "lunas": (2, 1500, "if", "Sudah lunas?"),
        "tagih": (3, 1500, "box", "Tagih piutang via WhatsApp (status DIKIRIM / DIAMBIL)"),
        "pelunas": (3, 1640, "box", "Catat cicilan / pelunasan sampai lunas"),
        "end": (2, 1640, "end", "SELESAI"),
    }
    e = [
        ("start", "b", "order", "t", "-"),
        ("order", "r", "input", "l", "-"),
        ("input", "b", "no", "l", "vh"),
        ("no", "b", "konf", "r", "vh"),
        ("konf", "l", "bayar", "t", "hv"),
        ("bayar", "r", "catat", "l", "-"),
        ("catat", "b", "stat", "l", "vh"),
        ("stat", "b", "izin", "t", "-"),
        ("izin", "l", "bayar", "b", "hv", "Belum: tunggu\npembayaran", 450, 775),
        ("izin", "b", "keluar", "r", "vh", "Ya", 775, 900),
        ("keluar", "b", "stok", "l", "vh"),
        ("stok", "b", "kirim", "t", "-"),
        ("kirim", "l", "terima", "t", "hv", "Ya", 460, 1170),
        ("kirim", "b", "lunas", "t", "-", "Tidak\n(diambil)", 690, 1290),
        ("terima", "b", "konfirm", "l", "vh"),
        ("konfirm", "b", "lunas", "l", "vh"),
        ("lunas", "r", "tagih", "l", "-", "Belum", 940, 1440),
        ("tagih", "b", "pelunas", "t", "-"),
        ("pelunas", "l", "end", "r", "-"),
        ("lunas", "b", "end", "t", "-", "Ya", 775, 1590),
    ]
    return swimlane("swimlane-penjualan", ["Customer", "Gudang / Kasir", "Sistem", "Keuangan"], 1710, n, e)


def purchase():
    n = {
        "start": (0, 105, "end", "Mulai"),
        "buat": (0, 200, "box", "Buat PO (boleh disimpan draft)"),
        "no": (2, 200, "box", "Beri nomor PO, hitung total (+PPN), status DRAFT"),
        "kirim": (0, 320, "box", "Kirim PO ke supplier (WA / email / cetak)"),
        "dikirim": (2, 320, "box", "Status DIKIRIM"),
        "antar": (1, 440, "box", "Mengirim barang + surat jalan"),
        "terima": (0, 560, "box", "Terima barang per surat jalan (baik / rusak)"),
        "stok": (2, 660, "box", "Stok barang baik bertambah, harga modal diperbarui, mutasi dicatat"),
        "semua": (2, 815, "if", "Semua barang diterima?"),
        "selesai": (2, 930, "box", "Status PO SELESAI"),
        "inv": (1, 1040, "box", "Menyerahkan invoice & faktur pajak"),
        "catat": (0, 1150, "box", "Catat invoice, tautkan ke PO & surat jalan"),
        "cek": (2, 1260, "box", "Tolak invoice dobel / melebihi nilai PO; catat hutang"),
        "bayar": (3, 1390, "box", "Bayar hutang (penuh / cicilan) + bukti"),
        "sisa": (2, 1500, "box", "Kurangi sisa hutang"),
        "lunas": (2, 1620, "if", "Hutang lunas?"),
        "end": (2, 1750, "end", "Selesai"),
    }
    e = [
        ("start", "b", "buat", "t", "-"),
        ("buat", "r", "no", "l", "-"),
        ("no", "b", "kirim", "t", ("y", 262)),
        ("kirim", "r", "dikirim", "l", "-"),
        ("dikirim", "b", "antar", "t", ("y", 380)),
        ("antar", "l", "terima", "t", "hv"),
        ("terima", "b", "stok", "l", "vh"),
        ("stok", "b", "semua", "t", "-"),
        ("semua", "r", "antar", "r", ("x", 930), "Belum: status\nSEBAGIAN", 1040, 640),
        ("semua", "b", "selesai", "t", "-", "Ya", 775, 896),
        ("selesai", "b", "inv", "r", "vh"),
        ("inv", "l", "catat", "t", "hv"),
        ("catat", "b", "cek", "l", "vh"),
        ("cek", "r", "bayar", "t", "hv"),
        ("bayar", "l", "sisa", "t", "hv"),
        ("sisa", "b", "lunas", "t", "-"),
        ("lunas", "r", "bayar", "b", "hv", "Belum", 960, 1605),
        ("lunas", "b", "end", "t", "-", "Ya", 775, 1700),
    ]
    return swimlane("swimlane-pembelian", ["Owner / Gudang", "Supplier", "Sistem", "Keuangan"], 1800, n, e)


def production():
    n = {
        "start": (0, 110, "end", "Mulai"),
        "jadi": (0, 200, "box", "Menyelesaikan satu batch produksi"),
        "catat": (1, 320, "box", "Catat hasil: barang, qty, biaya material, jasa, lain-lain"),
        "valid": (2, 440, "if", "Qty bulat > 0 dan biaya > 0?"),
        "salah": (1, 560, "box", "Perbaiki isian sesuai pesan kesalahan"),
        "hpp": (2, 660, "box", "Hitung HPP per unit dan harga modal rata-rata tertimbang"),
        "stok": (2, 800, "box", "Beri nomor PRD, stok bertambah (mutasi PRODUKSI), tandai produksi sendiri"),
        "ok": (2, 930, "box", "Status batch SELESAI (tanpa PO dan hutang)"),
        "cek": (1, 1060, "if", "Ada salah input?"),
        "end": (0, 1060, "end", "Selesai"),
        "batal": (1, 1190, "box", "Batalkan batch dan isi alasan"),
        "cukup": (2, 1310, "if", "Stok masih cukup?"),
        "tolak": (1, 1430, "box", "Pembatalan ditolak (barang sudah terpakai / terjual)"),
        "tarik": (2, 1530, "box", "Tarik stok, kembalikan harga modal, status BATAL"),
    }
    e = [
        ("start", "b", "jadi", "t", "-"),
        ("jadi", "r", "catat", "t", "hv"),
        ("catat", "r", "valid", "t", "hv"),
        ("valid", "l", "salah", "t", "hv", "Tidak", 690, 425),
        ("salah", "l", "catat", "l", ("x", 420)),
        ("valid", "b", "hpp", "t", "-", "Ya", 1030, 535),
        ("hpp", "b", "stok", "t", "-"),
        ("stok", "b", "ok", "t", "-"),
        ("ok", "b", "cek", "r", "vh"),
        ("cek", "l", "end", "r", "-", "Tidak", 370, 1028),
        ("cek", "b", "batal", "t", "-", "Ya", 630, 1135),
        ("batal", "r", "cukup", "t", "hv"),
        ("cukup", "l", "tolak", "t", "hv", "Tidak", 690, 1295),
        ("cukup", "b", "tarik", "t", "-", "Ya", 1030, 1415),
    ]
    return swimlane("swimlane-produksi", ["Bagian Produksi", "Owner / Gudang", "Sistem"], 1600, n, e)


def cashier():
    n = {
        "start": (0, 100, "end", "Mulai"),
        "pilih": (0, 200, "box", "Memilih barang"),
        "isi": (1, 200, "box", "Masukkan barang ke keranjang (harga boleh dinego)"),
        "batal": (1, 330, "if", "Batal sebelum bayar?"),
        "stop": (0, 330, "end", "Keranjang dikosongkan"),
        "bayar": (0, 460, "box", "Menyerahkan pembayaran"),
        "input": (1, 460, "box", "Isi metode dan uang diterima, lalu Bayar"),
        "cek": (2, 580, "if", "Uang dan stok cukup?"),
        "nota": (2, 720, "box", "Beri nomor NT, potong stok, catat pembayaran, status SELESAI"),
        "cetak": (1, 850, "box", "Cetak nota atau kirim lewat WhatsApp"),
        "terima": (0, 970, "box", "Menerima barang dan nota"),
        "end": (0, 1080, "end", "Selesai"),
    }
    e = [
        ("start", "b", "pilih", "t", "-"),
        ("pilih", "r", "isi", "l", "-"),
        ("isi", "b", "batal", "t", "-"),
        ("batal", "l", "stop", "r", "-", "Ya", 378, 318),
        ("batal", "b", "bayar", "t", ("y", 405), "Tidak", 360, 396),
        ("bayar", "r", "input", "l", "-"),
        ("input", "r", "cek", "t", "hv"),
        ("cek", "l", "input", "b", "hv", "Tidak", 700, 565),
        ("cek", "b", "nota", "t", "-", "Ya", 1030, 662),
        ("nota", "b", "cetak", "r", "vh"),
        ("cetak", "l", "terima", "t", "hv"),
        ("terima", "b", "end", "t", "-"),
    ]
    return swimlane("swimlane-kasir", ["Customer", "Kasir (Owner / Gudang)", "Sistem"], 1140, n, e)


def returns():
    n = {
        "start": (0, 100, "end", "Mulai"),
        "lapor": (0, 200, "box", "Melaporkan barang rusak / salah kirim"),
        "catat": (1, 200, "box", "Catat retur: cara, qty, kondisi, alasan"),
        "valid": (2, 330, "if", "Qty sah dan ada alasan?"),
        "mode": (2, 480, "if", "Uang dikembalikan?"),
        "buka": (2, 630, "box", "Barang baik masuk stok; baris dibuka untuk kirim ulang"),
        "ganti": (1, 750, "box", "Keluarkan barang pengganti"),
        "terimag": (0, 870, "box", "Menerima barang pengganti"),
        "end1": (0, 980, "end", "Barang diganti"),
        "hitung": (2, 1090, "box", "Hitung ulang tagihan; barang baik masuk stok"),
        "lebih": (2, 1220, "if", "Ada kelebihan bayar?"),
        "dana": (3, 1220, "box", "Kembalikan dana (dicatat Owner / Keuangan)"),
        "terimad": (0, 1350, "box", "Menerima pengembalian dana"),
        "end2": (1, 1220, "end", "Tagihan berkurang"),
        "end3": (0, 1470, "end", "Dana kembali"),
    }
    e = [
        ("start", "b", "lapor", "t", "-"),
        ("lapor", "r", "catat", "l", "-"),
        ("catat", "r", "valid", "t", "hv"),
        ("valid", "l", "catat", "b", "hv", "Tidak", 530, 315),
        ("valid", "b", "mode", "t", "-", "Ya", 775, 412),
        ("mode", "b", "buka", "t", "-", "Tidak (ganti)", 830, 569),
        ("buka", "b", "ganti", "r", "vh"),
        ("ganti", "l", "terimag", "t", "hv"),
        ("terimag", "b", "end1", "t", "-"),
        ("mode", "r", "hitung", "t", [(930, 480), (930, 1020), (750, 1020)], "Ya", 960, 465),
        ("hitung", "b", "lebih", "t", "-"),
        ("lebih", "r", "dana", "l", "-", "Ya", 940, 1150),
        ("dana", "b", "terimad", "r", "vh"),
        ("lebih", "l", "end2", "r", "-", "Tidak", 560, 1180),
        ("terimad", "b", "end3", "t", "-"),
    ]
    return swimlane("swimlane-retur", ["Customer", "Gudang / Owner", "Sistem", "Keuangan"], 1540, n, e)


def opname():
    n = {
        "start": (0, 100, "end", "Mulai"),
        "cetak": (0, 200, "box", "Cetak lembar hitung dan hitung fisik barang"),
        "isi": (0, 320, "box", "Isi hasil hitung hanya untuk barang yang dihitung"),
        "selisih": (1, 320, "box", "Tampilkan selisih terhadap stok sistem"),
        "simpan": (0, 440, "box", "Simpan opname dan konfirmasi"),
        "valid": (1, 570, "if", "Hasil bulat 0 atau lebih?"),
        "salah": (0, 570, "box", "Perbaiki isian"),
        "nomor": (1, 700, "box", "Beri nomor opname (OP)"),
        "ada": (1, 830, "if", "Ada selisih?"),
        "ses": (1, 960, "box", "Sesuaikan stok dan catat mutasi OPNAME"),
        "sesi": (1, 1090, "box", "Simpan sesi opname"),
        "lihat": (0, 1190, "box", "Melihat hasil opname"),
        "end": (0, 1290, "end", "Selesai"),
    }
    e = [
        ("start", "b", "cetak", "t", "-"),
        ("cetak", "b", "isi", "t", "-"),
        ("isi", "r", "selisih", "l", "-"),
        ("selisih", "b", "simpan", "r", "vh"),
        ("simpan", "b", "valid", "t", ("y", 492)),
        ("valid", "b", "nomor", "t", "-", "Ya", 930, 651),
        ("valid", "l", "salah", "r", "-", "Tidak", 540, 555),
        ("salah", "l", "isi", "l", ("x", 90)),
        ("nomor", "b", "ada", "t", "-"),
        ("ada", "b", "ses", "t", "-", "Ya", 930, 900),
        ("ada", "l", "sesi", "l", ("x", 690), "Tidak", 710, 815),
        ("ses", "b", "sesi", "t", "-"),
        ("sesi", "b", "lihat", "r", "vh"),
        ("lihat", "b", "end", "t", "-"),
    ]
    return swimlane("swimlane-opname", ["Owner / Gudang", "Sistem"], 1350, n, e)


def marketplace():
    n = {
        "start": (0, 100, "end", "Mulai"),
        "unduh": (0, 200, "box", "Minta ekspor laporan pesanan di Seller Center"),
        "sedia": (1, 200, "box", "Menyediakan file laporan"),
        "unggah": (0, 320, "box", "Pilih toko dan unggah file"),
        "baca": (2, 420, "box", "Baca file; lewati batal / retur dan pesanan yang sudah diimpor"),
        "sku": (2, 560, "if", "Semua SKU dikenal?"),
        "cocok": (0, 560, "box", "Cocokkan SKU dengan kode barang"),
        "impor": (0, 690, "box", "Periksa ringkasan, lalu tekan Import"),
        "stok": (2, 820, "if", "Stok cukup?"),
        "tolak": (0, 950, "box", "Seluruh impor ditolak, tidak ada data berubah"),
        "buat": (2, 950, "box", "Buat pesanan MP (SELESAI), potong stok, simpan pemetaan dan riwayat"),
        "end": (2, 1090, "end", "Selesai"),
    }
    e = [
        ("start", "b", "unduh", "t", "-"),
        ("unduh", "r", "sedia", "l", "-"),
        ("sedia", "b", "unggah", "r", "vh"),
        ("unggah", "b", "baca", "l", "vh"),
        ("baca", "b", "sku", "t", "-"),
        ("sku", "l", "cocok", "r", "-", "Tidak", 600, 545),
        ("cocok", "b", "impor", "t", "-"),
        ("sku", "b", "impor", "r", "vh", "Ya", 1030, 645),
        ("impor", "b", "stok", "t", ("y", 750)),
        ("stok", "l", "tolak", "t", "hv", "Tidak", 600, 805),
        ("stok", "b", "buat", "t", "-", "Ya", 1030, 885),
        ("buat", "b", "end", "t", "-"),
        ("tolak", "b", "end", "l", "vh"),
    ]
    return swimlane("swimlane-marketplace", ["Owner / Gudang", "Marketplace", "Sistem"], 1150, n, e)


def receivable():
    n = {
        "start": (0, 100, "end", "Mulai"),
        "buka": (0, 200, "box", "Buka Piutang Customer, pilih customer"),
        "tagih": (0, 320, "box", "Tagih lewat WhatsApp (dikirim manual)"),
        "terima": (1, 320, "box", "Menerima tagihan"),
        "bayar": (1, 450, "box", "Membayar sebagian atau penuh"),
        "catat": (0, 450, "box", "Catat pembayaran dan bukti"),
        "cek": (2, 600, "if", "Jumlah > 0 dan tidak melebihi sisa?"),
        "kurang": (2, 740, "box", "Kurangi sisa tagihan, perbarui status"),
        "lunas": (2, 870, "if", "Sisa tagihan nol?"),
        "lagi": (0, 870, "box", "Nota tetap di daftar piutang untuk ditagih lagi"),
        "end": (2, 1000, "end", "Selesai"),
    }
    e = [
        ("start", "b", "buka", "t", "-"),
        ("buka", "b", "tagih", "t", "-"),
        ("tagih", "r", "terima", "l", "-"),
        ("terima", "b", "bayar", "t", "-"),
        ("bayar", "l", "catat", "r", "-"),
        ("catat", "b", "cek", "t", ("y", 515)),
        ("cek", "l", "catat", "l", ("x", 25), "Tidak", 640, 585),
        ("cek", "b", "kurang", "t", "-", "Ya", 1030, 690),
        ("kurang", "b", "lunas", "t", "-"),
        ("lunas", "l", "lagi", "r", "-", "Belum", 600, 855),
        ("lunas", "b", "end", "t", "-", "Ya", 1030, 950),
        ("lagi", "b", "end", "l", "vh"),
    ]
    return swimlane("swimlane-piutang", ["Keuangan / Owner", "Customer", "Sistem"], 1060, n, e)


def payable():
    n = {
        "start": (0, 100, "end", "Mulai"),
        "serah": (0, 200, "box", "Menyerahkan invoice dan faktur"),
        "catat": (1, 200, "box", "Catat invoice (PO, surat jalan, jatuh tempo, foto)"),
        "cek": (2, 340, "if", "Tidak dobel dan tidak melebihi PO?"),
        "simpan": (2, 480, "box", "Simpan sebagai hutang belum dibayar"),
        "pantau": (3, 600, "box", "Buka Hutang Supplier, cek jatuh tempo"),
        "bayar": (3, 720, "box", "Bayar sebagian / penuh + bukti"),
        "kurang": (2, 850, "box", "Tolak bila melebihi sisa; kurangi sisa hutang"),
        "lunas": (2, 990, "if", "Hutang lunas?"),
        "end": (2, 1120, "end", "Lunas"),
    }
    e = [
        ("start", "b", "serah", "t", "-"),
        ("serah", "r", "catat", "l", "-"),
        ("catat", "r", "cek", "t", "hv"),
        ("cek", "l", "catat", "b", "hv", "Tidak:\nditolak", 530, 300),
        ("cek", "b", "simpan", "t", "-", "Ya", 775, 434),
        ("simpan", "r", "pantau", "t", "hv"),
        ("pantau", "b", "bayar", "t", "-"),
        ("bayar", "l", "kurang", "t", "hv"),
        ("kurang", "b", "lunas", "t", "-"),
        ("lunas", "r", "bayar", "b", "hv", "Belum", 960, 975),
        ("lunas", "b", "end", "t", "-", "Ya", 775, 1065),
    ]
    return swimlane("swimlane-hutang", ["Supplier", "Owner / Gudang", "Sistem", "Owner / Keuangan"], 1180, n, e)


# ---------------------------------------------------------------- use case
O, OG, OF, ALL = "O", "OG", "OF", "OGF"
USE_CASES = [  # (nama, peran) mengikuti src/modules/registry.js + requireRole di server
    ("Login dan ganti password sendiri", ALL),
    ("Melihat beranda sesuai peran", ALL),
    ("Melihat pesanan dan surat jalan", ALL),
    ("Membuat, mengubah, membatalkan pesanan", OG),
    ("Transaksi kasir", OG),
    ("Mencatat pembayaran customer", ALL),
    ("Mengeluarkan barang dan konfirmasi diterima", OG),
    ("Mengizinkan kirim sebelum lunas", O),
    ("Mencatat retur barang", ALL),
    ("Melihat stok, mutasi, dan produksi", ALL),
    ("Mengelola master barang dan impor Excel", OG),
    ("Koreksi stok dan stok opname", OG),
    ("Mencatat / membatalkan produksi", OG),
    ("Mengelola harga modal", O),
    ("Melihat PO", ALL),
    ("Membuat PO dan menerima barang", OG),
    ("Mencatat invoice supplier", ALL),
    ("Memantau piutang dan menagih via WA", OF),
    ("Membayar hutang supplier", OF),
    ("Mengelola arsip dokumen", ALL),
    ("Mengimpor penjualan marketplace", OG),
    ("Melihat laporan", OF),
    ("Mengelola data pelanggan dan supplier", ALL),
    ("Mengelola pengguna, pengaturan, aktivitas", O),
]
ROLES = [("owner", "O", "Owner"), ("gudang", "G", "Admin Gudang & Kasir"), ("keuangan", "F", "Keuangan")]


def usecase(slug, code, label):
    items = [(u, r) for u, r in USE_CASES if code in r]
    pitch = 76
    h = len(items) * pitch + 100
    s = Svg(1000, h)
    s.rect(330, 10, 650, h - 20, fill="#fff", stroke=GRAY, sw=1.5, layer=s.back)
    s.text(655, 48, ["Sistem PALORA"], size=25, weight="bold", color=BLUE)
    ay = h // 2
    s.front.append(f'<g stroke="{INK}" stroke-width="3" fill="none"><circle cx="90" cy="{ay - 50}" r="20"/>'
                   f'<path d="M90,{ay - 30} V{ay + 20} M55,{ay - 12} H125 M90,{ay + 20} L62,{ay + 62} M90,{ay + 20} L118,{ay + 62}"/></g>')
    s.text(90, ay + 100, textwrap.wrap(label, 12), size=23, weight="bold")
    for i, (u, r) in enumerate(items):
        cy = 110 + i * pitch
        only = r == code  # hanya peran ini
        s.lines.append(f'<line x1="140" y1="{ay}" x2="375" y2="{cy}" stroke="{GRAY}" stroke-width="1.5"/>')
        s.front.append(f'<ellipse cx="655" cy="{cy}" rx="280" ry="32" fill="{PALE if only else "#fff"}" stroke="{BLUE if only else INK}" stroke-width="2"/>')
        s.text(655, cy + 8, [u], size=22, box=(385, cy - 32, 540, 64))
        s.nodes.append((375, cy - 32, 560, 64))
    return s.save(f"use-case-{slug}")


# ---------------------------------------------------------------- ERD
def erd():
    s = Svg(1200, 1330)
    T = {  # nama: (x, y, field kunci)
        "customers": (30, 20, ["PK id", "uid (unik)", "name", "credit_limit"]),
        "productions": (445, 20, ["PK id", "batch_no (unik)", "product_id", "total_cost, status"]),
        "suppliers": (840, 20, ["PK id", "uid (unik)", "name", "pkp"]),
        "sales_orders": (30, 260, ["PK id", "order_no (unik)", "customer (nama)", "items[].productCode", "status, channel", "total_amount, paid_amount"]),
        "products": (445, 260, ["PK id", "uid (unik)", "code (unik)", "stock", "buy_price, sell_price"]),
        "purchase_orders": (840, 260, ["PK id", "po_no (unik)", "supplier (nama)", "items[].productCode", "for_orders[].id", "state, total_amount"]),
        "deliveries": (30, 610, ["PK id", "sj_no (unik)", "order_id", "status"]),
        "stock_movements": (445, 610, ["PK id", "product_code", "type, qty", "ref_type, ref_id"]),
        "supplier_invoices": (840, 610, ["PK id", "invoice_no", "po_id", "supplier (nama)", "total_amount, paid_amount"]),
        "users": (30, 900, ["PK id", "email (unik)", "role, active"]),
        "payments": (445, 900, ["PK id", "kind", "order_id", "invoice_id", "amount"]),
        "documents": (840, 900, ["PK id", "ref_no", "category, file"]),
        "audit_trail": (30, 1110, ["PK id", "actor (relation)", "collection_name", "record_id, action"]),
    }
    B = {}
    for name, (x, y, fields) in T.items():
        w, h = 310, 46 + len(fields) * 28 + 8
        s.rect(x, y, w, h)
        s.rect(x, y, w, 44, fill=BLUE, stroke=BLUE)
        s.text(x + w / 2, y + 30, [name], size=23, weight="bold", color="#fff", box=(x, y, w, 44))
        for i, f in enumerate(fields):
            s.text(x + 14, y + 72 + i * 28, [f], size=21, anchor="start", box=(x, y + 44, w, h - 44))
        s.nodes.append((x, y, w, h))
        B[name] = (x, y, w, h)

    def port(name, side, off=None):
        x, y, w, h = B[name]
        return {"t": (x + w // 2, y), "b": (x + w // 2, y + h),
                "l": (x, y + (off or h // 2)), "r": (x + w, y + (off or h // 2))}[side]

    def mark(p, q, kind):
        """Notasi crow's foot di ujung p (garis menuju q). kind: 1 = tepat satu, 01 = nol/satu, 0n = nol/banyak."""
        dx = (q[0] > p[0]) - (q[0] < p[0])
        dy = (q[1] > p[1]) - (q[1] < p[1])

        def at(d, o=0):
            return p[0] + dx * d - dy * o, p[1] + dy * d + dx * o

        def seg(a, b):
            s.front.append(f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="{INK}" stroke-width="2"/>')

        def bar(d):
            seg(at(d, -10), at(d, 10))

        def ring(d):
            cx, cy = at(d)
            s.front.append(f'<circle cx="{cx}" cy="{cy}" r="6" fill="#fff" stroke="{INK}" stroke-width="2"/>')

        if kind == "1":
            bar(9)
            bar(17)
        elif kind == "01":
            bar(10)
            ring(23)
        else:
            seg(at(16), at(0, -10))
            seg(at(16), at(0, 10))
            seg(at(16), at(0))
            ring(23)

    def rel(pts, a, b, dash="", label="", lx=0, ly=0, anchor="middle"):
        s.line(pts, dash=dash, arrow=False, color=BLUE if dash == "3 5" else INK, sw=2.2)
        mark(pts[0], pts[1], a)
        mark(pts[-1], pts[-2], b)
        if label:
            s.text(lx, ly, label.split("\n"), size=18, color=BLUE, anchor=anchor, label=True)

    ID, NM = "10 6", "3 5"
    rel([port("customers", "b"), port("sales_orders", "t")], "01", "0n", NM, "nama", 195, 222, "start")
    rel([port("suppliers", "b"), port("purchase_orders", "t")], "1", "0n", NM, "nama", 1005, 222, "start")
    rel([port("productions", "b"), port("products", "t")], "0n", "1", ID, "product_id", 610, 222, "start")
    rel([port("sales_orders", "r", 150), port("products", "l", 150)], "0n", "0n", NM, "items[]", 392, 396)
    rel([port("products", "r", 150), port("purchase_orders", "l", 150)], "0n", "0n", NM, "items[]", 797, 396)
    rel([port("sales_orders", "b"), port("deliveries", "t")], "1", "0n", ID, "order_id", 195, 560, "start")
    rel([port("products", "b"), port("stock_movements", "t")], "1", "0n", NM, "code", 610, 545, "start")
    rel([port("purchase_orders", "b"), port("supplier_invoices", "t")], "01", "0n", ID, "po_id", 1005, 560, "start")
    p, q = port("suppliers", "r"), port("supplier_invoices", "r")
    rel([p, (1185, p[1]), (1185, q[1]), q], "1", "0n", NM, "nama", 1178, 222, "end")
    p, q = port("sales_orders", "r", 210), port("payments", "l", 75)
    rel([p, (390, p[1]), (390, q[1]), q], "01", "0n", ID, "order_id", 398, 860, "start")
    p, q = port("supplier_invoices", "l"), port("payments", "r", 75)
    rel([p, (772, p[1]), (772, q[1]), q], "01", "0n", ID, "invoice_id", 764, 860, "end")
    p, q = port("purchase_orders", "l", 195), port("documents", "l")
    rel([p, (798, p[1]), (798, q[1]), q], "01", "0n", NM, "ref_no", 791, 530, "end")
    rel([port("users", "b"), port("audit_trail", "t")], "01", "0n", "", "relation", 195, 1076, "start")

    # legenda
    s.rect(445, 1130, 725, 180, fill=SOFT, stroke=GRAY)
    for i, (dash, color, text) in enumerate([
        ("", INK, "Relasi asli PocketBase (tipe field relation)"),
        (ID, INK, "Referensi id record yang disimpan sebagai teks"),
        (NM, BLUE, "Referensi lewat nama / kode / nomor / isi JSON"),
    ]):
        y = 1165 + i * 36
        extra = f' stroke-dasharray="{dash}"' if dash else ""
        s.front.append(f'<line x1="465" y1="{y}" x2="555" y2="{y}" stroke="{color}" stroke-width="2.5"{extra}/>')
        s.text(575, y + 7, [text], size=20, anchor="start")
    for x, t in [(465, "|| tepat satu"), (650, "o| nol atau satu"), (880, "o< nol atau banyak")]:
        s.text(x, 1285, [t], size=20, anchor="start")
    return s.save("erd")


# ---------------------------------------------------------------- render PNG + cek teks
RENDER = r"""
const fs = require('fs');
const [,, repo, out, specFile] = process.argv;
const { chromium } = require(repo + '/node_modules/playwright');
(async () => {
  const specs = JSON.parse(fs.readFileSync(specFile, 'utf8'));
  const browser = await chromium.launch({ channel: 'msedge' });
  const problems = [];
  for (const d of specs) {
    const page = await browser.newPage({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: 3000 / d.w });
    await page.setContent('<style>body{margin:0}</style>' + fs.readFileSync(`${out}/${d.name}.svg`, 'utf8'));
    problems.push(...await page.evaluate(({ nodes, segs, borders, name }) => {
      const bad = [];
      const T = [...document.querySelectorAll('text')].map((el) => ({ el, b: el.getBBox() }));
      const hit = (a, x, y, w, h) => a.x < x + w && x < a.x + a.width && a.y < y + h && y < a.y + a.height;
      T.forEach(({ el, b }, i) => {
        const t = el.textContent;
        if (b.x < 0 || b.x + b.width > document.querySelector('svg').width.baseVal.value) bad.push(`${name}: teks keluar kanvas: ${t}`);
        if (el.dataset.box) {
          const [x, y, w, h] = el.dataset.box.split(',').map(Number);
          if (b.x < x + 3 || b.x + b.width > x + w - 3) bad.push(`${name}: teks terpotong kotak: ${t}`);
        }
        T.slice(i + 1).forEach((o) => {
          if (hit(b, o.b.x, o.b.y + 3, o.b.width, o.b.height - 6)) bad.push(`${name}: teks bertumpuk: ${t} / ${o.el.textContent}`);
        });
        if (el.classList.contains('lbl')) {
          borders.forEach((x) => { if (b.x < x + 4 && b.x + b.width > x - 4) bad.push(`${name}: label menimpa garis lajur: ${t}`); });
          nodes.forEach(([x, y, w, h]) => { if (hit(b, x, y, w, h)) bad.push(`${name}: label menimpa kotak: ${t}`); });
          segs.forEach(([p, q]) => {
            if (hit({ x: b.x, y: b.y + 4, width: b.width, height: b.height - 8 }, Math.min(p[0], q[0]), Math.min(p[1], q[1]),
              Math.abs(p[0] - q[0]) || 1, Math.abs(p[1] - q[1]) || 1)) bad.push(`${name}: garis menimpa label: ${t}`);
          });
        }
      });
      return bad;
    }, d));
    await page.screenshot({ path: `${out}/${d.name}.png` });
    await page.close();
  }
  await browser.close();
  if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }
})();
"""

SCHEMA = r"""
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const repo = process.argv[1];
const load = (p) => import(pathToFileURL(path.join(repo, p)).href);
const { startServer, upsertSuperuser } = await load('scripts/pb-utils.mjs');
const PocketBase = (await load('node_modules/pocketbase/dist/pocketbase.es.mjs')).default;
const dir = mkdtempSync(path.join(os.tmpdir(), 'palora-skema-'));
upsertSuperuser(dir, 'skema@test.local', 'test-skema-12345');
const server = await startServer(dir, 19600 + Math.floor(Math.random() * 300));
try {
  const pb = new PocketBase(server.url);
  await pb.collection('_superusers').authWithPassword('skema@test.local', 'test-skema-12345');
  const all = await pb.collections.getFullList();
  process.stdout.write('@@' + JSON.stringify(all.filter((c) => !c.name.startsWith('_')).map((c) => ({
    name: c.name,
    fields: c.fields.map((f) => ({ name: f.name, type: f.type, values: f.values, required: f.required })),
  }))));
} finally {
  await server.stop();
  rmSync(dir, { recursive: true, force: true });
}
"""


def read_schema():
    r = subprocess.run(["node", "--input-type=module", "-e", SCHEMA, str(REPO)], capture_output=True, text=True,
                       encoding="utf-8", cwd=REPO, timeout=180)
    assert "@@" in r.stdout, r.stderr or r.stdout
    return json.loads(r.stdout.split("@@", 1)[1])


# ---------------------------------------------------------------- isi dokumen
TABLES = {
    "users": "Akun pengguna dan perannya",
    "products": "Master barang dan saldo stok",
    "customers": "Master pelanggan",
    "suppliers": "Master supplier",
    "sales_orders": "Pesanan, nota kasir, dan penjualan marketplace",
    "deliveries": "Surat jalan pengiriman ke customer",
    "payments": "Pembayaran customer, supplier, dan pengembalian dana",
    "purchase_orders": "Purchase order ke supplier",
    "supplier_invoices": "Invoice dan faktur dari supplier (hutang)",
    "documents": "Arsip berkas",
    "stock_movements": "Buku mutasi stok",
    "productions": "Batch produksi sendiri",
    "opname_sessions": "Hasil stok opname",
    "marketplace_imports": "Riwayat impor laporan marketplace",
    "sku_mappings": "Pemetaan SKU marketplace ke kode barang",
    "settings": "Pengaturan perusahaan",
    "counters": "Nomor urut dokumen",
    "audit_trail": "Riwayat perubahan data",
    "system_logs": "Catatan aktivitas sistem",
}
DESC = {
    "id": "Kunci utama record", "uid": "ID yang dipakai aplikasi", "created": "Waktu dibuat", "updated": "Waktu terakhir diubah",
    "deleted": "Tanda diarsipkan (tidak dihapus permanen)", "extra": "Atribut tambahan", "name": "Nama", "email": "Alamat email",
    "password": "Password (disimpan dalam bentuk hash)", "tokenKey": "Kunci token sesi", "emailVisibility": "Email boleh ditampilkan",
    "verified": "Email sudah diverifikasi", "avatar": "Foto profil", "role": "Peran pengguna", "active": "Akun aktif",
    "code": "Kode", "clean_name": "Nama barang yang dirapikan", "category": "Kategori", "json_category": "Kategori dari data awal",
    "factory": "Pabrik asal", "stock": "Saldo stok", "unit": "Satuan", "min_stock": "Batas stok minimum",
    "buy_price": "Harga modal", "sell_price": "Harga jual", "location": "Lokasi simpan", "color": "Warna",
    "color_category": "Kelompok warna", "notes": "Catatan", "image_url": "Alamat gambar", "size": "Ukuran",
    "group_name": "Kelompok barang", "photo": "Foto barang", "photo_source": "Sumber foto", "produced": "Barang produksi sendiri",
    "contact_person": "Nama kontak", "phone": "Telepon", "address": "Alamat", "shipping_address": "Alamat kirim", "npwp": "NPWP",
    "type": "Jenis", "credit_limit": "Batas kredit (informasi, tidak memblokir pesanan)", "current_debt": "Kolom lama piutang",
    "default_terms": "Syarat bayar bawaan", "whatsapp": "Nomor WhatsApp", "sales_person": "Nama sales", "terms": "Syarat bayar",
    "categories": "Kategori barang yang dipasok", "discount_rule": "Keterangan aturan diskon", "pkp": "Supplier PPN (PKP)",
    "order_no": "Nomor nota / invoice", "date": "Tanggal", "customer": "Nama customer", "po_customer_ref": "Nomor PO milik customer",
    "up_person": "Ditujukan kepada (UP)", "destination": "Alamat tujuan", "items": "Baris barang (JSON)",
    "total_amount": "Total nilai", "dp_amount": "Jumlah terbayar (nama kolom lama DP)", "remaining_amount": "Sisa tagihan",
    "payment_type": "Syarat / cara bayar", "payment_status": "Kolom lama, tidak dipakai", "delivery_status": "Kolom lama, tidak dipakai",
    "due_date": "Tanggal jatuh tempo", "tax_invoice_no": "Nomor faktur pajak", "payments": "Kolom lama, tidak dipakai",
    "created_by": "Dibuat oleh", "release_approved": "Izin Owner keluar sebelum lunas", "status": "Status", "channel": "Saluran penjualan",
    "tax_mode": "Cara hitung PPN", "paid_amount": "Jumlah dibayar", "subtotal": "Subtotal / DPP", "tax_amount": "Nilai PPN",
    "store": "Toko marketplace", "marketplace_order_no": "Nomor pesanan marketplace", "customer_phone": "Telepon customer",
    "cancel_reason": "Alasan pembatalan", "dp_override_by": "Pemberi izin kirim sebelum lunas", "returns": "Riwayat retur (JSON)",
    "po_no": "Nomor PO", "supplier": "Nama supplier", "expected_date": "Perkiraan barang datang",
    "receipts": "Penerimaan per surat jalan (JSON)", "invoice": "Kolom lama invoice", "is_direct_ship": "Dikirim langsung ke customer",
    "state": "Status PO", "supplier_phone": "Telepon supplier", "supplier_email": "Email supplier",
    "for_orders": "Pesanan customer tujuan PO (JSON)", "ppn": "PO dikenai PPN", "sj_no": "Nomor surat jalan",
    "driver_name": "Nama supir", "vehicle_plate": "Plat kendaraan", "signed_by": "Penanda tangan penerima",
    "order_id": "id sales_orders", "received_by": "Diterima oleh", "received_date": "Tanggal diterima",
    "signed_file": "Foto surat jalan bertanda tangan", "title": "Judul berkas", "ref_no": "Nomor dokumen rujukan", "partner": "Nama mitra",
    "file_name": "Nama file", "file": "Berkas unggahan", "uploaded_by": "Diunggah oleh", "product_uid": "uid barang",
    "product_code": "Kode barang", "product_name": "Nama barang", "qty": "Jumlah", "reason": "Alasan / keterangan",
    "before_stock": "Stok sebelum", "after_stock": "Stok sesudah", "operator": "Petugas", "ref_type": "Jenis dokumen rujukan",
    "ref_id": "id dokumen rujukan", "company_name": "Nama perusahaan", "tagline": "Slogan", "city": "Kota", "fax": "Faksimile",
    "bank_accounts": "Daftar rekening (JSON)", "signer_name": "Nama penanda tangan", "doc_code": "Kode pada nomor dokumen",
    "ppn_rate": "Tarif PPN (%)", "min_dp_percent": "Minimal DP (%)", "key": "Jenis penomoran", "value": "Nomor terakhir",
    "invoice_no": "Nomor invoice supplier", "po_id": "id purchase_orders", "tax_file": "Berkas faktur pajak",
    "sj_nos": "Surat jalan yang ditagih (JSON)", "kind": "Jenis pembayaran", "invoice_id": "id supplier_invoices", "amount": "Jumlah uang",
    "method": "Metode bayar", "note": "Catatan", "proof": "Bukti bayar", "recorded_by": "Dicatat oleh", "sku": "SKU marketplace",
    "order_count": "Jumlah pesanan", "item_count": "Jumlah barang", "imported_by": "Diimpor oleh", "scope": "Cakupan barang",
    "lines": "Baris hitung (JSON)", "adjusted_count": "Jumlah barang disesuaikan", "batch_no": "Nomor batch", "product_id": "id products",
    "material_cost": "Biaya material", "service_cost": "Biaya jasa", "other_cost": "Biaya lain", "total_cost": "Total biaya",
    "unit_cost": "HPP per unit", "cost_before": "Harga modal sebelum", "cost_after": "Harga modal sesudah", "source": "Asal produksi",
    "collection_name": "Nama tabel yang berubah", "record_id": "id record yang berubah", "record_uid": "uid record yang berubah",
    "action": "Jenis aksi", "actor": "Pengguna pelaku (relasi ke users)", "actor_name": "Nama pelaku", "changes": "Nilai sebelum dan sesudah (JSON)",
    "user": "Nama pengguna", "module": "Modul", "detail": "Rincian",
}
TYPES = {"text": "Teks", "number": "Angka", "bool": "Boolean", "json": "JSON", "autodate": "Tanggal-waktu otomatis",
         "select": "Pilihan", "file": "Berkas", "relation": "Relasi", "email": "Email", "password": "Password"}

# (modul, [(id, skenario, langkah, hasil diharapkan)])
CASES = [
    ("Autentikasi dan Hak Akses", [
        ("Login dengan akun aktif", "Isi email dan password benar, klik Masuk", "Beranda tampil berisi menu dan panel kerja sesuai peran"),
        ("Login dengan password salah", "Isi password yang salah, klik Masuk", "Login ditolak dengan pesan kesalahan"),
        ("Login akun nonaktif", "Owner menonaktifkan akun, lalu akun itu dipakai login", "Login ditolak"),
        ("Keuangan membuka halaman Kasir lewat alamat", "Login Keuangan, ketik alamat halaman kasir (#/kasir)", "Tampil pesan akun tidak punya akses"),
        ("Ganti password sendiri", "Klik tombol kunci di kanan atas, isi password lama dan baru, simpan", "Password berganti; login berikutnya memakai password baru"),
    ]),
    ("Master Barang dan Stok", [
        ("Tambah barang dengan stok awal", "Stok Barang, Tambah Barang, isi kode, nama, stok, simpan", "Barang tampil; mutasi stok awal tercatat"),
        ("Impor master barang dari Excel", "Import Excel, pilih file, periksa pratinjau, simpan", "Barang baru ditambahkan, barang lama diperbarui, kolom kosong tidak menimpa data"),
        ("Koreksi stok tanpa alasan", "Buka kartu stok, Koreksi Stok, kosongkan alasan, simpan", "Ditolak: alasan koreksi wajib diisi"),
        ("Stok opname sebagian barang", "Mulai Opname, isi hitung fisik beberapa barang, Simpan Opname", "Hanya barang yang dihitung disesuaikan; selisih tercatat sebagai mutasi"),
        ("Harga modal hanya untuk Owner", "Login Gudang, buka daftar stok", "Kolom dan menu Harga Modal tidak tampil"),
    ]),
    ("Pembelian (PO)", [
        ("Buat PO untuk supplier PPN", "PO Baru, pilih supplier PPN, isi barang, Simpan PO", "Nomor PO otomatis; tampil subtotal, PPN 11%, dan total"),
        ("Simpan PO sebagai draft", "Isi supplier saja atau qty kosong, Simpan Draft", "PO berstatus draft dan belum bisa dikirim atau diterima sebelum lengkap"),
        ("Tandai PO sudah dikirim", "Buka PO draft lengkap, Tandai Sudah Dikirim", "Status PO menjadi dikirim"),
        ("Terima barang sebagian", "Terima Barang, isi no. surat jalan dan qty kurang dari PO, simpan", "Stok bertambah sebesar qty baik; status PO sebagian"),
        ("Terima sisa barang", "Terima Barang dengan surat jalan lain sebesar sisa", "Status PO selesai"),
        ("Terima melebihi PO tanpa alasan", "Isi qty lebih besar dari sisa, kosongkan alasan", "Penerimaan ditolak dan stok tidak berubah"),
    ]),
    ("Pesanan Penjualan", [
        ("Buat pesanan baru", "Pesanan Baru, pilih customer dan barang, Simpan Pesanan", "Nomor INV otomatis, total dihitung, status baru"),
        ("Catat DP 25%", "Buka pesanan, catat pembayaran sebesar 25% total", "Status menjadi dp; sisa tagihan berkurang"),
        ("Bayar melebihi sisa tagihan", "Isi jumlah lebih besar dari sisa", "Ditolak dengan pesan melebihi sisa tagihan"),
        ("Keluarkan barang sebelum lunas tanpa izin", "Buka pesanan berstatus baru atau dp sebagai Gudang", "Tidak ada aksi keluarkan barang / ditolak server"),
        ("Owner mengizinkan kirim sebelum lunas", "Login Owner, Izinkan Kirim Sebelum Lunas", "Barang dapat dikeluarkan; nama pemberi izin tercatat"),
        ("Order online tanpa nomor pesanan", "Jenis order Online, pilih toko, kosongkan nomor pesanan, simpan", "Ditolak: nomor pesanan marketplace wajib diisi"),
        ("Batalkan pesanan yang belum dikirim", "Batalkan, isi alasan", "Status batal; alasan tercatat"),
    ]),
    ("Kasir", [
        ("Penjualan tunai", "Pilih barang, isi uang diterima lebih dari total, selesaikan", "Nota NT terbit, kembalian benar, stok berkurang, status selesai"),
        ("Uang diterima kurang", "Isi uang diterima di bawah total", "Transaksi ditolak"),
        ("Jumlah jual melebihi stok", "Masukkan qty lebih besar dari stok, selesaikan", "Ditolak dengan pesan stok tidak cukup; stok tidak berubah"),
    ]),
    ("Surat Jalan dan Retur", [
        ("Kirim pesanan lunas", "Keluarkan Barang, pilih Dikirim, isi supir dan plat", "Surat jalan bernomor terbit, stok berkurang, status dikirim"),
        ("Kirim bertahap", "Keluarkan sebagian qty, lalu keluarkan sisanya", "Terbit dua surat jalan; status dikirim setelah semua keluar"),
        ("Konfirmasi barang diterima", "Buka surat jalan, Konfirmasi Diterima, isi nama penerima", "Surat jalan diterima; pesanan lunas menjadi selesai"),
        ("Retur barang rusak dengan uang kembali", "Login Owner, Retur / Ganti Barang, pilih uang dikembalikan dan kondisi rusak", "Tagihan dihitung ulang, dana retur tercatat, stok tidak bertambah"),
    ]),
    ("Piutang dan Hutang", [
        ("Pantau piutang jatuh tempo", "Login Keuangan, buka Piutang Customer", "Tampil sisa tagihan, jatuh tempo, dan penanda lewat tempo"),
        ("Tagih customer via WhatsApp", "Buka piutang customer, klik tombol WhatsApp", "WhatsApp terbuka berisi teks tagihan (dikirim manual oleh pengguna)"),
        ("Catat invoice supplier dobel", "Catat invoice dengan nomor yang sama untuk supplier yang sama", "Ditolak karena sudah pernah dicatat"),
        ("Bayar hutang secara cicil", "Buka invoice supplier, Catat Pembayaran sebagian", "Sisa hutang berkurang; riwayat pembayaran tercatat"),
    ]),
    ("Produksi Sendiri", [
        ("Catat batch produksi", "Catat Produksi, pilih barang, isi qty dan biaya, simpan", "Stok bertambah, HPP per unit dan harga modal rata-rata dihitung"),
        ("Batch tanpa biaya", "Kosongkan semua biaya, simpan", "Ditolak: biaya material atau jasa harus diisi"),
        ("Batalkan batch", "Buka batch, Batalkan Batch, isi alasan", "Stok ditarik kembali, harga modal dipulihkan, status batal"),
    ]),
    ("Marketplace, Arsip, Laporan, dan Administrasi", [
        ("Impor laporan marketplace", "Pilih toko, unggah laporan, cocokkan SKU, proses", "Pesanan tercatat dan stok terpotong"),
        ("Unggah ulang laporan yang sama", "Impor kembali file yang sama", "Pesanan yang sudah ada dilewati; stok tidak terpotong dua kali"),
        ("Unggah berkas ke arsip", "Upload Berkas, isi judul dan nomor referensi, simpan", "Berkas tampil di Arsip Dokumen"),
        ("Laporan per periode", "Login Owner, buka Laporan, pilih periode", "Tampil omzet, laba kotor, kas masuk dan keluar, piutang, hutang, nilai stok, barang terlaris"),
        ("Tambah akun pengguna", "Login Owner, Pengguna, Tambah Akun, pilih peran, simpan", "Akun dapat login sesuai peran"),
        ("Riwayat aktivitas", "Lakukan koreksi stok, lalu buka riwayat barang", "Tercatat pelaku, waktu, dan nilai sebelum dan sesudah"),
        ("Ganti nilai grafik Tren penjualan", "Buka Laporan, pilih Omzet lalu Laba kotor", "Grafik berganti nilai; Laba kotor nonaktif bila periode belum punya data harga modal"),
        ("Urutkan barang terlaris", "Pada Barang terlaris pilih Qty, Nilai, lalu Laba", "Urutan barang berubah mengikuti ukuran yang dipilih"),
    ]),
    ("Beranda per Peran", [
        ("Beranda Owner", "Login Owner", "Tampil omzet hari ini dan bulan ini, laba kotor bulan ini, piutang lewat tempo, Perlu dikerjakan, grafik omzet 14 hari"),
        ("Beranda Gudang", "Login Gudang", "Tampil Perlu dikerjakan, pesanan siap dikirim / diambil, dan stok menipis, tanpa omzet, laba, atau harga"),
        ("Beranda Keuangan", "Login Keuangan", "Tampil kas masuk bulan ini, piutang dan hutang lewat tempo, serta daftar jatuh tempo terdekat"),
    ]),
]

# (modul, kebutuhan, [(indeks_grup, nomor_dalam_grup)])
REQS = [
    ("Autentikasi", "Sistem menyediakan login, ganti password, dan penonaktifan akun", "0:1 0:2 0:3 0:5"),
    ("Hak akses", "Sistem membatasi modul dan aksi berdasarkan peran Owner, Gudang, Keuangan", "0:4 1:5"),
    ("Stok Barang", "Sistem mengelola master barang dan impor dari Excel", "1:1 1:2"),
    ("Stok, Opname", "Sistem mencatat koreksi stok dan stok opname sebagai mutasi", "1:3 1:4"),
    ("Pembelian", "Sistem membuat PO bernomor otomatis, termasuk PPN dan draft", "2:1 2:2 2:3"),
    ("Pembelian", "Sistem menerima barang PO secara bertahap dan menambah stok", "2:4 2:5 2:6"),
    ("Penjualan", "Sistem mencatat pesanan offline dan online dengan status terkendali", "3:1 3:6 3:7"),
    ("Penjualan", "Sistem mencatat DP dan pelunasan serta menahan barang keluar sebelum lunas", "3:2 3:3 3:4 3:5"),
    ("Kasir", "Sistem memproses penjualan langsung dan memotong stok", "4:1 4:2 4:3"),
    ("Surat Jalan", "Sistem menerbitkan surat jalan, mendukung kirim bertahap dan konfirmasi diterima", "5:1 5:2 5:3"),
    ("Retur", "Sistem mencatat retur beserta dampaknya pada tagihan dan stok", "5:4"),
    ("Piutang", "Sistem memantau piutang dan menyiapkan pesan tagihan WhatsApp", "6:1 6:2"),
    ("Hutang Supplier", "Sistem mencatat invoice dan pembayaran supplier tanpa tagihan dobel", "6:3 6:4"),
    ("Produksi", "Sistem mencatat batch produksi sendiri beserta HPP", "7:1 7:2 7:3"),
    ("Marketplace", "Sistem mengimpor penjualan marketplace tanpa data dobel", "8:1 8:2"),
    ("Arsip", "Sistem menyimpan berkas dokumen transaksi", "8:3"),
    ("Laporan", "Sistem menyajikan laporan operasional per periode beserta grafik dan peringkat barang", "8:4 8:7 8:8"),
    ("Pengguna, Aktivitas", "Sistem mengelola akun dan menyimpan riwayat perubahan", "8:5 8:6"),
    ("Beranda", "Sistem menampilkan beranda kerja sesuai peran", "9:1 9:2 9:3"),
]

UAT = {
    "Owner": [
        "Beranda memperlihatkan omzet, laba kotor, piutang lewat tempo, dan pekerjaan tertunda",
        "Persetujuan kirim sebelum lunas mudah dilakukan",
        "Harga modal dan data sensitif hanya terlihat oleh peran yang berhak",
        "Laporan membantu memantau omzet, kas, piutang, hutang, dan stok",
        "Riwayat perubahan memperlihatkan siapa melakukan apa",
        "Pengelolaan akun pengguna mudah dilakukan",
        "Secara keseluruhan sistem sesuai dengan alur kerja perusahaan",
    ],
    "Admin Gudang & Kasir": [
        "Beranda memudahkan melihat pesanan siap keluar dan stok menipis",
        "Pembuatan pesanan dan transaksi kasir mudah dilakukan",
        "Surat jalan yang dicetak sesuai dengan format kerja",
        "PO dan penerimaan barang bertahap mudah dicatat",
        "Stok di sistem membantu mengetahui stok fisik",
        "Stok opname dan koreksi stok mudah dilakukan",
        "Pesan kesalahan mudah dipahami",
        "Secara keseluruhan sistem mempercepat pekerjaan gudang dan kasir",
    ],
    "Keuangan": [
        "Beranda memudahkan memantau kas masuk dan jatuh tempo",
        "Daftar piutang dan jatuh tempo mudah dipantau",
        "Pencatatan pelunasan dan cicilan mudah dilakukan",
        "Penagihan lewat WhatsApp membantu pekerjaan",
        "Invoice supplier dan pembayaran hutang tercatat jelas",
        "Laporan sesuai kebutuhan bagian keuangan",
        "Secara keseluruhan sistem mengurangi pencatatan ganda",
    ],
}

FIGURES = [
    ("erd", "Entity Relationship Diagram PALORA",
     "Diagram memuat tabel inti dan field kunci. PocketBase menyimpan sebagian besar rujukan sebagai teks; satu-satunya field bertipe "
     "relation adalah audit_trail.actor ke users. Integritas rujukan lain dijaga oleh aturan server. Kardinalitas menggambarkan aturan "
     "pemakaian di aplikasi, bukan constraint database. Nama customer pada pesanan kasir atau marketplace tidak harus ada di master customers."),
    ("use-case-owner", "Use Case Diagram Owner", "Elips berlatar biru adalah fungsi yang hanya dimiliki Owner."),
    ("use-case-gudang", "Use Case Diagram Admin Gudang dan Kasir",
     "Pembayaran customer oleh Gudang hanya untuk pesanan yang barangnya belum keluar. Gudang hanya dapat membatalkan pesanan yang belum dibayar."),
    ("use-case-keuangan", "Use Case Diagram Keuangan",
     "Keuangan dapat melihat data operasional, mencatat pembayaran dan retur, serta mengelola piutang, hutang, dan laporan."),
    ("swimlane-pembelian", "Swimlane Proses Pembelian",
     "PO yang sisanya tidak dikirim dapat ditutup dengan alasan (status selesai). PO draft atau dikirim yang belum ada penerimaan dapat "
     "dibatalkan. Invoice dapat dicatat begitu dokumen datang; urutan pada diagram adalah urutan umum. Pembayaran dapat dicatat Owner atau Keuangan."),
    ("swimlane-hutang", "Swimlane Proses Hutang Supplier",
     "Invoice dapat dicatat tanpa PO. Pemeriksaan nilai PO dan surat jalan berlaku bila invoice ditautkan ke PO. Invoice yang sudah dibayar tidak dapat diarsipkan. Pembayaran hanya dapat dicatat Owner atau Keuangan."),
    ("swimlane-produksi", "Swimlane Proses Produksi Sendiri",
     "Sistem hanya mencatat hasil produksi; perencanaan produksi dan pemakaian bahan baku berada di luar sistem. Harga modal baru dihitung "
     "sebagai rata-rata tertimbang stok lama dan biaya batch."),
    ("swimlane-opname", "Swimlane Proses Stok Opname",
     "Hanya barang yang diisi hasil hitungnya yang disesuaikan. Selisih dihitung terhadap stok sistem saat barang dihitung, sehingga transaksi selama opname tidak ikut dikoreksi."),
    ("swimlane-penjualan", "Swimlane Proses Penjualan",
     "Status pesanan: baru, dp, lunas, dikirim atau diambil, selesai. Pengiriman bertahap mempertahankan status sebelumnya sampai semua barang "
     "keluar. Izin Owner berlaku untuk pelanggan tempo. Penjualan kasir digambarkan terpisah. Pembatalan hanya sebelum barang keluar; sesudahnya memakai retur."),
    ("swimlane-kasir", "Swimlane Proses Kasir",
     "Keranjang dapat dikosongkan sebelum dibayar tanpa menyimpan data. Nota yang sudah tersimpan berstatus selesai dan tidak dapat dibatalkan; koreksinya memakai retur."),
    ("swimlane-marketplace", "Swimlane Proses Impor Marketplace",
     "File diunduh pengguna dari Seller Center lalu diunggah; sistem tidak terhubung langsung ke marketplace. Pemetaan SKU disimpan untuk impor berikutnya. Impor berjalan dalam satu transaksi."),
    ("swimlane-piutang", "Swimlane Proses Piutang Customer",
     "Pesan WhatsApp disiapkan sistem dan dikirim manual oleh pengguna. Pesanan yang lunas menjadi selesai setelah semua surat jalannya dikonfirmasi diterima."),
    ("swimlane-retur", "Swimlane Proses Retur dan Ganti Barang",
     "Retur hanya untuk barang yang sudah keluar. Barang berkondisi baik masuk stok, barang rusak tidak. Bila perlu pengembalian dana, pencatatnya harus Owner atau Keuangan; pencatatan oleh Gudang ditolak sistem."),
]

CUT, LATER = "Diubah dari lingkup", "Pengembangan lanjutan"
GAPS = [
    ("Transfer antar-gudang (Transfer Order, Goods Issue, Goods Receipt)", "Tidak ada; stok dicatat sebagai satu saldo per barang", LATER),
    ("Reservasi stok otomatis saat pesanan dibuat", "Stok baru terpotong saat barang keluar; daftar stok hanya menampilkan jumlah dipesan", LATER),
    ("Credit Limit Guard", "Limit kredit disimpan dan ditampilkan, tidak memblokir pesanan", LATER),
    ("Harga bertingkat, MOQ, diskon volume", "Tidak ada; harga per baris dapat diubah manual, aturan diskon supplier hanya teks", LATER),
    ("Kode QR pada surat jalan", "Tidak ada; penerimaan dikonfirmasi dengan nama penerima dan foto surat jalan", LATER),
    ("Pemilihan armada internal atau kurir", "Hanya isian nama supir dan plat kendaraan", LATER),
    ("Status pengiriman draft, in-transit, delivered", "Status surat jalan: dikirim dan diterima", CUT),
    ("Delivery Order terpisah dari Surat Jalan", "Surat jalan dibuat langsung dari pesanan", CUT),
    ("Invoice diturunkan dari Surat Jalan tervalidasi", "Nomor invoice dibuat saat pesanan disimpan", CUT),
    ("WhatsApp Gateway API", "Tautan wa.me berisi teks; dikirim manual", CUT),
    ("AR Aging Schedule", "Penanda jatuh tempo per nota dan saringan lewat tempo / 7 hari; tanpa tabel umur piutang berkelompok", LATER),
    ("Status PO disetujui", "Status PO: draft, dikirim, sebagian, selesai, batal", CUT),
    ("Laporan barang slow-moving", "Laporan hanya menampilkan barang terlaris", LATER),
    ("Multi-alamat pengiriman per kontak", "Satu alamat penagihan dan satu alamat kirim", LATER),
    ("Peran Owner, Purchasing, Sales/Kasir, Gudang, Keuangan", "Tiga peran: Owner, Admin Gudang dan Kasir, Keuangan", CUT),
    ("CMS katalog produk dan Google Maps Review Loop", "Tidak ada", CUT),
]

# hasil `npx vitest run` yang benar-benar dijalankan; perbarui bila test dijalankan lagi
VITEST = ("24 Desember 2026", [("tests/integration/api.test.js", "Aturan bisnis dan endpoint pada PocketBase asli", 83),
                               ("tests/unit/format.test.js", "Format angka, tanggal, terbilang, pembaca file", 17),
                               ("tests/unit/photos.test.js", "Pemetaan foto, nama, dan warna barang", 8),
                               ("tests/unit/report.test.js", "Perhitungan laporan dan seri grafik", 6)])
FONT = "Palatino Linotype"  # sama dengan proposal PALORA


# ---------------------------------------------------------------- docx
def shade(cell, color):
    el = OxmlElement("w:shd")
    el.set(qn("w:val"), "clear")
    el.set(qn("w:fill"), color)
    cell._tc.get_or_add_tcPr().append(el)


def table(doc, head, rows, widths, size=10):
    t = doc.add_table(rows=1, cols=len(head), style="Table Grid")
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    for row in [head] + rows:
        cells = t.rows[0].cells if row is head else t.add_row().cells
        for c, value, w in zip(cells, row, widths):
            c.width = Cm(w)
            c.text = str(value)
            p = c.paragraphs[0]
            p.paragraph_format.space_after = 0
            p.paragraph_format.line_spacing = 1.0
            p.runs[0].font.size = Pt(size)
            if row is head:
                p.runs[0].bold = True
                shade(c, "D9E2F3")
    repeat = OxmlElement("w:tblHeader")
    t.rows[0]._tr.get_or_add_trPr().append(repeat)
    for r in t.rows:
        r._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
    return t


def docx(schema, specs):
    doc = Document()
    for style in ["Normal", "Heading 1", "Heading 2", "Caption"]:
        st = doc.styles[style]
        st.font.name = FONT
        st.font.color.rgb = RGBColor(0, 0, 0)
        fonts = st.element.get_or_add_rPr().get_or_add_rFonts()
        for a in ["w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"]:
            fonts.set(qn(a), FONT)
        for a in ["w:asciiTheme", "w:hAnsiTheme", "w:cstheme", "w:eastAsiaTheme"]:
            fonts.attrib.pop(qn(a), None)
    doc.styles["Normal"].font.size = Pt(12)
    doc.styles["Heading 1"].font.size = Pt(14)
    doc.styles["Heading 2"].font.size = Pt(12)
    doc.styles["Caption"].font.size = Pt(11)
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.left_margin, sec.right_margin, sec.top_margin, sec.bottom_margin = Cm(3), Cm(2), Cm(2), Cm(3)

    def para(text, justify=True):
        p = doc.add_paragraph(text)
        if justify:
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        return p

    counter = {"t": 0}

    def tcap(text):
        counter["t"] += 1
        p = doc.add_paragraph(f"Tabel {counter['t']}. {text}", style="Caption")
        p.paragraph_format.keep_with_next = True

    def orient(landscape):
        s = doc.add_section()
        s.orientation = WD_ORIENT.LANDSCAPE if landscape else WD_ORIENT.PORTRAIT
        s.page_width, s.page_height = (Cm(29.7), Cm(21)) if landscape else (Cm(21), Cm(29.7))

    doc.add_heading("Bahan Lampiran Project Work: Sistem PALORA", 1)
    para("PT Paletindo Prakarsa Unggul. Kolom hasil aktual, kesimpulan, penilaian, nama responden, tanggal, dan tanda tangan sengaja "
         "dikosongkan untuk diisi saat pengujian dilaksanakan.")

    doc.add_heading("1. Diagram Perancangan", 1).paragraph_format.page_break_before = True
    size = {d["name"]: (d["w"], d["h"]) for d in specs}
    for i, (name, title, note) in enumerate(FIGURES, 1):
        w, h = size[name]
        width = min(16.0, 18.5 * w / h)
        doc.add_picture(str(OUT / f"{name}.png"), width=Cm(width))
        doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
        doc.paragraphs[-1].paragraph_format.keep_with_next = True
        doc.paragraphs[-1].paragraph_format.page_break_before = i > 1
        doc.add_paragraph(f"Gambar {i}. {title}", style="Caption").alignment = WD_ALIGN_PARAGRAPH.CENTER
        para(note)

    doc.add_heading("2. Kamus Data", 1).paragraph_format.page_break_before = True
    para("Diambil dari skema hasil seluruh migrasi (backend/pb_migrations). Tanda * pada tipe berarti wajib diisi di tingkat database.")
    order = list(TABLES)
    assert {c["name"] for c in schema} == set(order), {c["name"] for c in schema} ^ set(order)
    for c in sorted(schema, key=lambda c: order.index(c["name"])):
        tcap(f"Struktur tabel {c['name']} ({TABLES[c['name']]})")
        rows = []
        for f in c["fields"]:
            desc = DESC[f["name"]]  # KeyError = ada field baru yang belum diberi keterangan
            if f.get("values"):
                desc += ": " + ", ".join(f["values"])
            rows.append([f["name"], TYPES.get(f["type"], f["type"]) + (" *" if f.get("required") else ""), desc])
        table(doc, ["Field", "Tipe", "Keterangan"], rows, [4.2, 3.3, 8.5])

    orient(True)
    ids, n = [], 0
    for g, (_, cases) in enumerate(CASES):
        ids.append([])
        for _ in cases:
            n += 1
            ids[g].append(f"TC-{n:02d}")
    assert 40 <= n <= 50, n
    used = set()
    req_rows = []
    for i, (module, req, refs) in enumerate(REQS, 1):
        tc = [ids[int(g)][int(k) - 1] for g, k in (r.split(":") for r in refs.split())]
        used.update(tc)
        req_rows.append([f"KF-{i:02d}", req, module, ", ".join(tc)])
    assert len(used) == n, "ada kasus uji yang tidak terhubung ke kebutuhan"

    doc.add_heading("3. Kebutuhan Fungsional dan Keterlacakan", 1)
    tcap("Kebutuhan fungsional, modul, dan kasus uji")
    table(doc, ["Kode", "Kebutuhan Fungsional", "Modul", "Kasus Uji"], req_rows, [1.8, 12.5, 4, 6.4])

    doc.add_page_break()
    doc.add_heading("4. Skenario Pengujian Black-Box", 1)
    para(f"Jumlah skenario: {n}. Kolom Kesimpulan diisi Berhasil atau Tidak Berhasil. Tanggal pengujian: ......................  "
         "Penguji: ......................")
    for g, (module, cases) in enumerate(CASES):
        tcap(f"Pengujian black-box modul {module}")
        rows = [[ids[g][k], s, step, exp, "", ""] for k, (s, step, exp) in enumerate(cases)]
        table(doc, ["No", "Skenario", "Langkah", "Hasil yang Diharapkan", "Hasil Aktual", "Kesimpulan"], rows,
              [1.6, 4, 6, 6.2, 4.2, 2.7])

    orient(False)
    doc.add_heading("5. Lembar User Acceptance Test (UAT)", 1)
    for i, (role, items) in enumerate(UAT.items()):
        if i:
            doc.add_page_break()
        doc.add_heading(f"5.{i + 1} UAT Peran {role}", 2)
        for label in ["Nama responden", "Jabatan", "Tanggal pelaksanaan"]:
            para(f"{label}\t\t: ................................................", justify=False)
        para("Beri tanda centang. Skala: 5 = Sangat Setuju, 4 = Setuju, 3 = Cukup, 2 = Tidak Setuju, 1 = Sangat Tidak Setuju.")
        tcap(f"Penilaian UAT peran {role}")
        table(doc, ["No", "Pernyataan", "5", "4", "3", "2", "1"],
              [[k, s, "", "", "", "", ""] for k, s in enumerate(items, 1)], [1, 10, 1, 1, 1, 1, 1])
        para("Saran dan masukan: ................................................................................................"
             "\n\n................................................................................................", justify=False)
        para("Responden,\n\n\n\n(................................)", justify=False).alignment = WD_ALIGN_PARAGRAPH.RIGHT
    para("Persentase kelayakan = (total skor / (jumlah pernyataan x 5)) x 100%.")

    doc.add_page_break()
    doc.add_heading("6. Ringkasan Pengujian Otomatis", 1)
    date, files = VITEST
    total = sum(c for *_, c in files)
    para(f"Unit dan integrasi test dijalankan dengan Vitest pada {date} memakai database sementara: {total} kasus, {total} lulus. "
         "Angka ini potret pada tanggal tersebut; jalankan ulang bila kode berubah.")
    tcap("Hasil pengujian unit dan integrasi (Vitest)")
    table(doc, ["Berkas", "Cakupan", "Kasus", "Lulus"], [[f, d, c, c] for f, d, c in files], [5.8, 7.2, 1.5, 1.5])
    e2e = [[p.name, len(re.findall(r"^\s*test\(", p.read_text(encoding="utf-8"), re.M))] for p in sorted((REPO / "tests/e2e").glob("*.spec.js"))]
    para(f"\nSelain itu tersedia {sum(c for _, c in e2e)} skenario end-to-end Playwright di Microsoft Edge. Skenario ini dihitung dari kode "
         "dan tidak dijalankan saat dokumen dibuat, sehingga kolom hasil dikosongkan.")
    tcap("Skenario end-to-end (Playwright)")
    table(doc, ["Berkas", "Skenario", "Lulus", "Tanggal dijalankan"], [[f, c, "", ""] for f, c in e2e], [7, 2.5, 2.5, 4])

    orient(True)
    doc.add_heading("7. Kesenjangan Proposal dan Sistem", 1)
    para("DRAF untuk diputuskan mahasiswa bersama dosen pembimbing. Kolom usulan sikap bukan keputusan.")
    para("Fungsi yang ada di sistem tetapi tidak disebut di proposal: produksi sendiri, impor penjualan marketplace, retur barang, "
         "invoice dan hutang supplier, serta arsip dokumen.")
    tcap("Butir proposal yang belum sesuai dengan sistem (draf)")
    table(doc, ["Butir Proposal", "Kondisi di Sistem", "Usulan Sikap"], [list(g) for g in GAPS], [8.5, 11.5, 4.7], size=9)
    doc.save(OUT / "Bahan_Skripsi_PALORA.docx")
    print(f"docx: {n} skenario black-box, {len(req_rows)} kebutuhan, {len(schema)} tabel")


if __name__ == "__main__":
    import sys
    import tempfile

    specs = [erd(), purchase(), sales(), production(), cashier(), returns(), opname(), marketplace(), receivable(), payable()]
    specs += [usecase(*r) for r in ROLES]
    with tempfile.TemporaryDirectory() as tmp:
        js, data = Path(tmp) / "render.cjs", Path(tmp) / "specs.json"
        js.write_text(RENDER, encoding="utf-8")
        data.write_text(json.dumps(specs), encoding="utf-8")
        r = subprocess.run(["node", str(js), REPO.as_posix(), OUT.as_posix(), str(data)], capture_output=True, text=True, encoding="utf-8")
    if r.returncode:
        print(r.stderr)
    if "--diagram" not in sys.argv:
        docx(read_schema(), specs)
    sys.exit(r.returncode)

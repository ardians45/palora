// Konten Manual Book Bagian 2: Modul 03, 04, 05
import { getImgBase64 } from './manual-builder.mjs';

export function getModul03() {
  const imgKatalog = getImgBase64('11_stok_katalog.png');
  const imgMutasi = getImgBase64('12_stok_mutasi.png');
  const imgOpnameList = getImgBase64('13_stok_opname_list.png');
  const imgOpnameBaru = getImgBase64('14_stok_opname_baru.png');
  const imgHarga = getImgBase64('15_stok_harga_modal.png');
  const imgKartu = getImgBase64('16_stok_kartu_detail.png');
  const imgProduksiList = getImgBase64('30_produksi_list.png');
  const imgProduksiBaru = getImgBase64('31_produksi_baru.png');
  const imgProduksiDetail = getImgBase64('32_produksi_detail.png');

  return {
    docCode: 'MB-03/PLR/2026',
    title: 'Modul Stok Gudang, Produksi & Stok Opname',
    moduleName: 'Stok Gudang, Produksi & Stok Opname',
    roleList: ['Gudang', 'Owner', 'Finance'],
    version: '2.0',
    summary: 'Daftar stok, kartu stok, mutasi, pencatatan hasil produksi sendiri beserta HPP, stok opname, dan harga modal.',
    contentHtml: `
      <h1>1. Cara Stok Berubah</h1>
      <p>Angka stok disimpan di server dan berubah otomatis lewat: penerimaan PO, produksi sendiri, barang keluar (surat jalan, diambil sendiri, kasir), import marketplace, retur barang baik, import Excel, koreksi stok, dan stok opname. Setiap perubahan tercatat sebagai mutasi.</p>

      <h1>2. Daftar Stok Barang</h1>
      <p>Buka <strong>Stok Gudang</strong> &rarr; <strong>Stok Barang</strong>.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgKatalog}" alt="Daftar Stok Barang">
        </div>
        <div class="screenshot-caption">Gambar 3.1: Daftar stok barang</div>
      </div>

      <h2>2.1 Mencari Barang</h2>
      <ul>
        <li>Ketik kode, nama, warna, atau ukuran. Cek foto agar tidak tertukar antara kode yang mirip (misalnya <code>2808</code> dan <code>2288</code>).</li>
        <li>Saring per kelompok, atau pilih <strong>Stok menipis</strong> / <strong>Stok habis</strong>.</li>
        <li><strong>Qty merah</strong> berarti stok sudah sampai atau di bawah stok minimum barang itu.</li>
        <li>Kolom <strong>Dipesan</strong> berisi jumlah yang sudah dipesan customer.</li>
        <li><strong>Ekspor Excel</strong> mengunduh daftar stok.</li>
      </ul>

      <h2>2.2 Menambah dan Mengimpor Barang (Owner, Gudang)</h2>
      <ul>
        <li><strong>Tambah Barang:</strong> isi Kode, Nama barang, dan data lain, lalu <strong>Simpan</strong>. Kode tidak bisa diganti sesudahnya.</li>
        <li><strong>Import Excel:</strong> baris pertama berisi judul kolom, kolom Kode wajib. Kolom kosong tidak mengubah data lama.</li>
      </ul>

      <div class="page-break"></div>

      <h1>3. Kartu Stok & Mutasi</h1>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgKartu}" alt="Kartu Stok Barang">
        </div>
        <div class="screenshot-caption">Gambar 3.2: Kartu stok satu barang</div>
      </div>

      <h2>3.1 Membuka Kartu Stok</h2>
      <ol>
        <li>Buka <strong>Stok Barang</strong>.</li>
        <li>Klik baris barang. Halaman kartu stok menampilkan stok sekarang, data barang, foto, <strong>Riwayat mutasi stok</strong> (waktu, jenis, dokumen, keterangan, masuk/keluar, saldo, oleh), dan <strong>Riwayat perubahan data</strong>.</li>
        <li>Owner dan Gudang dapat memakai <strong>Ubah Data</strong>, <strong>Koreksi Stok</strong> (wajib alasan), <strong>Arsipkan</strong> (hanya bila stok 0 dan tidak dipakai pesanan/PO berjalan), serta mengganti foto. Barang produksi sendiri juga punya tombol <strong>Catat Produksi</strong>.</li>
      </ol>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgMutasi}" alt="Mutasi Stok">
        </div>
        <div class="screenshot-caption">Gambar 3.3: Mutasi Stok semua barang</div>
      </div>
      <p>Menu <strong>Mutasi Stok</strong> menampilkan 2.000 mutasi terakhir. Jenis: Masuk, Keluar, Opname, Koreksi, Retur, Produksi.</p>

      <div class="page-break"></div>

      <h1>4. Produksi Sendiri</h1>
      <p>Untuk barang jadi hasil produksi sendiri (bukan pembelian). Tidak membuat PO, invoice, atau hutang supplier. Setiap kali produksi selesai dicatat sebagai satu <strong>batch</strong> (nomor contoh: <code>PRD-001/PPU/2026</code>).</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgProduksiList}" alt="Daftar Produksi">
        </div>
        <div class="screenshot-caption">Gambar 3.4: Daftar batch Produksi dengan HPP dan margin</div>
      </div>

      <h2>4.1 Mencatat Hasil Produksi (Owner, Gudang)</h2>
      <ol>
        <li>Buka <strong>Stok Gudang</strong> &rarr; <strong>Produksi</strong>, klik <strong>Catat Produksi</strong>.</li>
        <li>Pilih <strong>Barang hasil produksi</strong>.</li>
        <li>Isi <strong>Tanggal selesai produksi</strong>, <strong>Qty barang jadi</strong> (yang layak jual saja), dan <strong>Diproduksi oleh</strong> (opsional).</li>
        <li>Isi <strong>Biaya material / bahan</strong>, <strong>Biaya jasa / upah</strong>, dan <strong>Biaya lain</strong> untuk batch ini. Total biaya harus lebih dari 0.</li>
        <li>Periksa <strong>Hasil hitung</strong>: HPP per unit, margin, stok, dan harga modal baru.</li>
        <li>Klik <strong>Simpan &amp; Masukkan ke Stok</strong>.</li>
      </ol>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgProduksiBaru}" alt="Catat Hasil Produksi">
        </div>
        <div class="screenshot-caption">Gambar 3.5: Formulir Catat Hasil Produksi</div>
      </div>

      <h2>4.2 Arti HPP dan Harga Modal</h2>
      <ul>
        <li><strong>HPP per unit</strong> = total biaya batch dibagi qty jadi. Tiap batch boleh berbeda.</li>
        <li><strong>Harga modal baru</strong> = rata-rata dari nilai stok lama dan biaya batch, dibagi stok baru. Bila stok lama 0, harga modal sama dengan HPP batch.</li>
        <li>Barang otomatis ditandai <strong>Produksi sendiri</strong> saat batch pertama dicatat. Tanda ini juga bisa dicentang di data barang.</li>
      </ul>

      <h2>4.3 Membatalkan Batch</h2>
      <ol>
        <li>Buka batch yang salah, klik <strong>Batalkan Batch</strong>.</li>
        <li>Isi alasan, lalu konfirmasi. Stok ditarik kembali dan harga modal dikembalikan.</li>
      </ol>
      <p>Pembatalan ditolak bila stok barang sudah tidak cukup (barang sudah terjual).</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgProduksiDetail}" alt="Detail Batch Produksi">
        </div>
        <div class="screenshot-caption">Gambar 3.6: Detail batch produksi</div>
      </div>

      <div class="page-break"></div>

      <h1>5. Stok Opname</h1>
      <p>Mencocokkan jumlah fisik di rak dengan angka di sistem. Hanya Owner dan Admin Gudang & Kasir. Disarankan minimal seminggu sekali.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgOpnameList}" alt="Daftar Stok Opname">
        </div>
        <div class="screenshot-caption">Gambar 3.7: Daftar Stok Opname</div>
      </div>

      <div class="callout callout-danger">
        <div class="callout-title">Hanya barang yang diisi yang berubah</div>
        Barang yang kolom Hitung Fisik-nya kosong tidak disentuh. Ketik 0 hanya bila barangnya memang tidak ada.
      </div>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgOpnameBaru}" alt="Stok Opname Baru">
        </div>
        <div class="screenshot-caption">Gambar 3.8: Formulir Stok Opname Baru</div>
      </div>

      <h2>5.1 Langkah Opname</h2>
      <div class="step-flow">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-content">
            <div class="step-title">Buka "Stok Opname", klik "Mulai Opname"</div>
            <p class="step-desc">Pilih kelompok barang yang akan dihitung.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-content">
            <div class="step-title">Cetak lembar hitung</div>
            <p class="step-desc">Klik <strong>Cetak Lembar Hitung</strong>, bawa ke rak, catat hasil hitungan.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-content">
            <div class="step-title">Isi kolom "Hitung Fisik"</div>
            <p class="step-desc">Kolom <strong>Selisih</strong> dihitung otomatis: merah berarti kurang, hijau berarti lebih.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-content">
            <div class="step-title">Simpan</div>
            <p class="step-desc">Isi <strong>Catatan opname</strong> bila ada selisih, klik <strong>Simpan Opname</strong>, lalu konfirmasi.</p>
          </div>
        </div>
      </div>

      <div class="page-break"></div>

      <h1>6. Harga Modal (Khusus Owner)</h1>
      <p><strong>Stok Gudang</strong> &rarr; <strong>Harga Modal</strong> menampilkan Pricelist, Modal, Harga Jual, dan Margin per barang.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgHarga}" alt="Daftar Harga Modal">
        </div>
        <div class="screenshot-caption">Gambar 3.9: Daftar Harga Modal</div>
      </div>

      <h2>6.1 Mengubah Harga Modal</h2>
      <ol>
        <li>Klik barang di daftar untuk membuka kartu stoknya.</li>
        <li>Klik <strong>Ubah Data</strong>.</li>
        <li>Ubah <strong>Harga modal</strong>, lalu klik <strong>Simpan</strong>.</li>
      </ol>
      <p>Harga modal juga berubah otomatis: mengikuti harga PO terakhir yang diterima, atau rata-rata saat produksi dicatat.</p>
    `,
  };
}

export function getModul04() {
  const imgPiutang = getImgBase64('17_keuangan_piutang.png');
  const imgPiutangDetail = getImgBase64('18_keuangan_piutang_detail.png');
  const imgHutang = getImgBase64('19_keuangan_hutang.png');
  const imgHutangDetail = getImgBase64('36_keuangan_hutang_detail.png');

  return {
    docCode: 'MB-04/PLR/2026',
    title: 'Modul Keuangan: Piutang & Hutang Supplier',
    moduleName: 'Piutang & Hutang Supplier',
    roleList: ['Finance', 'Owner'],
    version: '2.0',
    summary: 'Menagih piutang customer, mencatat pembayaran, mencatat invoice supplier, dan membayar hutang.',
    contentHtml: `
      <h1>1. Dua Sisi Tagihan</h1>
      <ul>
        <li><strong>Piutang:</strong> tagihan ke customer yang belum lunas.</li>
        <li><strong>Hutang Supplier:</strong> invoice supplier yang belum dibayar.</li>
      </ul>
      <p>Halaman ini hanya untuk Owner dan Keuangan.</p>

      <h1>2. Piutang Customer</h1>
      <p>Menu <strong>Piutang</strong> menampilkan ringkasan per customer. Pesanan baru tanpa DP dan draft belum dihitung sebagai piutang.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgPiutang}" alt="Daftar Piutang Customer">
        </div>
        <div class="screenshot-caption">Gambar 4.1: Piutang Customer</div>
      </div>

      <h2>2.1 Kolom Tabel</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 30%;">Kolom</th>
            <th style="width: 70%;">Arti</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><strong>Customer</strong></td><td>Nama customer yang punya tagihan.</td></tr>
          <tr><td><strong>Nota</strong></td><td>Jumlah nota belum lunas.</td></tr>
          <tr><td><strong>Total Tagihan / Dibayar / Sisa</strong></td><td>Jumlah nilai nota, yang sudah dibayar, dan sisanya.</td></tr>
          <tr><td><strong>Jatuh Tempo Terdekat</strong></td><td>Tanggal jatuh tempo paling awal dan berapa hari lagi / sudah lewat.</td></tr>
          <tr><td><strong>Lewat Tempo</strong></td><td>Sisa tagihan yang sudah melewati jatuh tempo.</td></tr>
        </tbody>
      </table>
      <p>Saringan: <strong>Semua</strong>, <strong>Lewat jatuh tempo</strong>, <strong>Jatuh tempo &le; 7 hari</strong>.</p>

      <div class="page-break"></div>

      <h1>3. Rincian Piutang per Customer</h1>
      <p>Klik nama customer. Tampil nota belum lunas, riwayat pembayaran, dan nota lunas (50 terakhir).</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgPiutangDetail}" alt="Rincian Piutang Customer">
        </div>
        <div class="screenshot-caption">Gambar 4.2: Rincian piutang satu customer</div>
      </div>

      <h2>3.1 Menagih lewat WhatsApp</h2>
      <ol>
        <li>Di halaman customer, klik <strong>Tagih via WA</strong>.</li>
        <li>WhatsApp terbuka dengan pesan berisi daftar nota, sisa, jatuh tempo, total, dan rekening dari Pengaturan Perusahaan.</li>
        <li>Periksa pesannya, lalu kirim dari WhatsApp.</li>
      </ol>

      <h2>3.2 Mencatat Pembayaran</h2>
      <ol>
        <li>Klik <strong>Bayar</strong> pada baris nota.</li>
        <li>Isi <strong>Jumlah</strong>, <strong>Tanggal</strong>, <strong>Metode</strong>, <strong>Keterangan</strong>, dan bukti transfer bila ada.</li>
        <li>Klik <strong>Simpan Pembayaran</strong>. Sisa piutang berkurang otomatis.</li>
      </ol>

      <div class="page-break"></div>

      <h1>4. Hutang Supplier</h1>
      <p>Menu <strong>Hutang Supplier</strong> berisi invoice supplier. Invoice <strong>tidak muncul otomatis</strong> dari penerimaan barang; harus dicatat.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgHutang}" alt="Daftar Hutang Supplier">
        </div>
        <div class="screenshot-caption">Gambar 4.3: Hutang Supplier</div>
      </div>

      <h2>4.1 Mencatat Invoice Supplier</h2>
      <ol>
        <li>Klik <strong>Catat Invoice Supplier</strong> (atau dari halaman PO: <strong>Catat Invoice / Faktur Datang</strong>).</li>
        <li>Isi <strong>Supplier</strong>, <strong>No. invoice</strong>, <strong>Untuk PO</strong>, dan <strong>Total tagihan</strong>. Cocokkan totalnya dengan barang yang diterima.</li>
        <li>Isi <strong>Tanggal invoice</strong>, <strong>Jatuh tempo</strong>, <strong>Dokumen diterima tanggal</strong>, <strong>No. faktur pajak</strong>, dan foto/PDF invoice dan faktur.</li>
        <li>Klik <strong>Simpan</strong>.</li>
      </ol>
      <p>Nomor invoice yang sama dari supplier yang sama ditolak.</p>

      <h2>4.2 Membayar Hutang</h2>
      <ol>
        <li>Klik invoice di daftar.</li>
        <li>Klik <strong>Catat Pembayaran</strong>.</li>
        <li>Isi jumlah, tanggal, metode, keterangan, dan bukti transfer.</li>
        <li>Klik <strong>Simpan Pembayaran</strong>. Status menjadi <strong>Dicicil</strong> atau <strong>Lunas</strong>.</li>
      </ol>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgHutangDetail}" alt="Detail Invoice Supplier">
        </div>
        <div class="screenshot-caption">Gambar 4.4: Detail invoice supplier, berkas, dan pembayaran</div>
      </div>

      <div class="callout callout-info">
        <div class="callout-title">Masuk ke map PO</div>
        Invoice, faktur, dan pembayaran yang terhubung ke PO tampil di halaman PO tersebut.
      </div>
    `,
  };
}

export function getModul05() {
  const imgMarketplace = getImgBase64('20_marketplace.png');

  return {
    docCode: 'MB-05/PLR/2026',
    title: 'Modul Marketplace',
    moduleName: 'Marketplace',
    roleList: ['Gudang', 'Owner'],
    version: '2.0',
    summary: 'Mengimpor laporan pesanan dari Seller Center, mencocokkan SKU, dan memotong stok gudang.',
    contentHtml: `
      <h1>1. Kegunaan</h1>
      <p>Menu <strong>Marketplace</strong> membaca laporan pesanan dari Seller Center lalu memotong stok sekaligus. Toko yang tersedia: Shopee 1, Shopee 2, Shopee 3, Tokopedia 1, Tokopedia 2, TikTok Shop, Lazada, dan Blibli.</p>

      <h1>2. Langkah Import</h1>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgMarketplace}" alt="Import Penjualan Marketplace">
        </div>
        <div class="screenshot-caption">Gambar 5.1: Import Penjualan Marketplace</div>
      </div>

      <div class="step-flow">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-content">
            <div class="step-title">Unduh laporan dari Seller Center</div>
            <p class="step-desc">Buka daftar pesanan, pilih Export dan rentang tanggal. Gunakan laporan pesanan (<code>.xlsx</code> atau <code>.csv</code>), bukan laporan keuangan.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-content">
            <div class="step-title">Pilih toko dan file</div>
            <p class="step-desc">Pilih <strong>Toko</strong> yang benar, lalu klik <strong>Pilih file</strong>.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-content">
            <div class="step-title">Periksa</div>
            <p class="step-desc">Tampil jumlah pesanan dan baris barang, baris batal/retur yang dilewati, pesanan yang sudah pernah diimpor, dan contoh baris (no. pesanan, tanggal, SKU, nama, qty, harga).</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-content">
            <div class="step-title">Import</div>
            <p class="step-desc">Klik <strong>Import ... pesanan &amp; potong stok</strong>. Bila stok salah satu barang tidak cukup, seluruh import dibatalkan.</p>
          </div>
        </div>
      </div>

      <p>Pesanan hasil import langsung berstatus Selesai dan lunas, tampil di Penjualan sebagai jenis Online.</p>

      <div class="page-break"></div>

      <h1>3. SKU yang Belum Dikenal</h1>
      <p>Bila SKU di marketplace tidak sama dengan kode barang, muncul daftar SKU yang belum dikenal.</p>
      <ol>
        <li>Pilih <strong>Kode barang Paletindo</strong> untuk setiap SKU.</li>
        <li>Selama masih ada yang kosong, tombol bertuliskan <strong>Cocokkan ... SKU dulu</strong> dan tidak bisa diklik.</li>
        <li>Pilihan disimpan per toko dan dipakai lagi pada import berikutnya.</li>
      </ol>

      <div class="callout callout-warning">
        <div class="callout-title">Periksa pilihan SKU</div>
        Pencocokan yang salah akan memotong stok barang yang salah, juga pada import berikutnya.
      </div>

      <h2>3.1 Riwayat Import</h2>
      <p>Bagian <strong>Riwayat import</strong> mencatat waktu, toko, nama file, jumlah pesanan dan barang, nilai, dan siapa yang mengimpor.</p>
    `,
  };
}

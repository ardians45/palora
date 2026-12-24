// Konten Manual Book Bagian 3: Modul 06, 07, 08, 09
import { getImgBase64 } from './manual-builder.mjs';

export function getModul06() {
  const imgArsip = getImgBase64('21_arsip.png');

  return {
    docCode: 'MB-06/PLR/2026',
    title: 'Modul Arsip Dokumen per PO',
    moduleName: 'Arsip Dokumen',
    roleList: ['Finance', 'Gudang', 'Owner'],
    version: '2.0',
    summary: 'Menyimpan dan mencari surat jalan, invoice, faktur pajak, dan bukti transfer per nomor PO.',
    contentHtml: `
      <h1>1. Kegunaan</h1>
      <p>Dokumen kertas mudah tercecer. Di PALORA, foto atau PDF dokumen disimpan menurut nomor PO sehingga bisa dicari kapan saja.</p>

      <h1>2. Map per PO</h1>
      <p>Buka <strong>Arsip Dokumen</strong>. Tab <strong>Map per PO</strong> berisi satu baris per PO; tab <strong>Semua berkas</strong> berisi semua file.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgArsip}" alt="Arsip Dokumen">
        </div>
        <div class="screenshot-caption">Gambar 6.1: Arsip Dokumen, Map per PO</div>
      </div>

      <h2>2.1 Isi Map PO</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 25%;">Dokumen</th>
            <th style="width: 30%;">Masuk Lewat</th>
            <th style="width: 45%;">Keterangan</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><strong>PO</strong></td><td>Otomatis</td><td>PO yang dibuat di sistem.</td></tr>
          <tr><td><strong>Surat Jalan</strong></td><td>Terima Barang</td><td>Satu per pengiriman supplier.</td></tr>
          <tr><td><strong>Invoice</strong></td><td>Catat Invoice Supplier</td><td>Tagihan dari supplier.</td></tr>
          <tr><td><strong>Faktur Pajak</strong></td><td>Catat Invoice Supplier</td><td>Untuk supplier PPN.</td></tr>
        </tbody>
      </table>

      <div class="page-break"></div>

      <h1>3. Memeriksa dan Mengunggah</h1>
      <div class="step-flow">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-content">
            <div class="step-title">Cari PO</div>
            <p class="step-desc">Cari dengan no. PO, supplier, atau no. invoice; bisa dibatasi rentang tanggal.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-content">
            <div class="step-title">Periksa tanda kelengkapan</div>
            <p class="step-desc">
              Kolom PO, Surat Jalan, Invoice, Faktur, dan Lunas diberi tanda centang bila ada. Saringan:
              <br>&bull; <strong>Barang sudah datang, invoice belum</strong>
              <br>&bull; <strong>Invoice belum lunas</strong>
              <br>&bull; <strong>Lengkap &amp; lunas</strong> (untuk PO PPN, faktur pajak juga harus sudah ada; PO Non-PPN tidak memerlukan faktur)
            </p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-content">
            <div class="step-title">Buka map</div>
            <p class="step-desc">Klik baris PO. Halaman PO menampilkan kelengkapan, urutan dokumen menurut tanggal, kontak supplier (tombol <strong>Minta invoice/faktur</strong> dan <strong>Minta surat jalan</strong>), dan hutang PO.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-content">
            <div class="step-title">Unggah berkas susulan</div>
            <p class="step-desc">Klik <strong>Upload Berkas</strong>, pilih <strong>Jenis berkas</strong>, isi <strong>Untuk PO / no. dokumen</strong>, pilih file foto atau PDF (maks 5 MB), lalu <strong>Simpan</strong>.</p>
          </div>
        </div>
      </div>

      <div class="callout callout-success">
        <div class="callout-title">Membuka berkas</div>
        Klik <strong>Buka</strong> di tab Semua berkas, atau tautan foto di halaman PO. File hanya bisa dibuka oleh pengguna yang sudah login.
      </div>
    `,
  };
}

export function getModul07() {
  const imgLaporan = getImgBase64('22_laporan.png');

  return {
    docCode: 'MB-07/PLR/2026',
    title: 'Modul Laporan',
    moduleName: 'Laporan',
    roleList: ['Owner', 'Finance'],
    version: '2.0',
    summary: 'Membaca omzet, laba kotor, kas, piutang, hutang, nilai stok, barang terlaris, dan mengekspor ke Excel.',
    contentHtml: `
      <h1>1. Membuka Laporan</h1>
      <p>Menu <strong>Laporan</strong> hanya untuk Owner dan Keuangan. Pilih <strong>Periode</strong>: Hari ini, 7 hari terakhir, Bulan ini, Bulan lalu, Tahun ini, atau Pilih tanggal.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgLaporan}" alt="Halaman Laporan">
        </div>
        <div class="screenshot-caption">Gambar 7.1: Halaman Laporan</div>
      </div>

      <h1>2. Isi Laporan</h1>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 32%;">Angka / Tabel</th>
            <th style="width: 68%;">Arti</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><strong>Omzet (semua saluran)</strong></td><td>Total nilai penjualan pada periode. Draft, pesanan batal, dan pesanan baru tanpa DP tidak dihitung.</td></tr>
          <tr><td><strong>Laba kotor (margin %)</strong></td><td>Nilai jual dikurangi harga modal. Lihat bagian 3.</td></tr>
          <tr><td><strong>Kas masuk</strong></td><td>Pembayaran customer dikurangi dana retur.</td></tr>
          <tr><td><strong>Kas keluar (bayar supplier)</strong></td><td>Pembayaran ke supplier.</td></tr>
          <tr><td><strong>Piutang saat ini / Hutang saat ini</strong></td><td>Sisa tagihan saat ini, tidak mengikuti periode.</td></tr>
          <tr><td><strong>Nilai stok (harga modal)</strong></td><td>Stok sekarang dikali harga modal.</td></tr>
          <tr><td><strong>Omzet per saluran</strong></td><td>Pesanan dan Kasir (offline), Marketplace (online, termasuk pesanan online yang diketik manual).</td></tr>
          <tr><td><strong>Tren penjualan</strong></td><td>Grafik per hari, minggu, atau bulan sesuai panjang periode. Pilih <strong>Omzet</strong> atau <strong>Laba kotor</strong> (tidak bisa dipilih bila belum ada data harga modal).</td></tr>
          <tr><td><strong>Barang terlaris</strong></td><td>Pilih urutan <strong>Qty</strong>, <strong>Nilai</strong>, atau <strong>Laba</strong>. Grafik menampilkan 5 teratas, tabel di bawahnya 20 teratas menurut pilihan itu.</td></tr>
          <tr><td><strong>Penjualan per hari</strong></td><td>Jumlah transaksi, omzet, sudah dibayar, dan laba kotor per tanggal.</td></tr>
        </tbody>
      </table>

      <div class="page-break"></div>

      <h1>3. Membaca Laba Kotor</h1>
      <ul>
        <li>Laba kotor = nilai jual dikurangi harga modal saat barang keluar (HPP).</li>
        <li>Angka ini <strong>sebelum biaya operasional dan pajak</strong>, jadi bukan laba bersih.</li>
        <li>Transaksi lama yang tidak punya data harga modal tidak dihitung. Jumlah barisnya disebutkan di bawah angka ringkasan.</li>
        <li>Barang yang harga modalnya belum diisi juga tidak dihitung.</li>
        <li>Bila belum ada data sama sekali, tertulis <strong>belum ada data</strong>.</li>
      </ul>

      <h1>4. Ekspor ke Excel</h1>
      <ol>
        <li>Pilih <strong>Periode</strong>.</li>
        <li>Klik <strong>Ekspor Excel</strong>.</li>
        <li>File berisi lembar <strong>Penjualan</strong>, <strong>Kas</strong>, dan <strong>Terlaris</strong>.</li>
      </ol>
    `,
  };
}

export function getModul08() {
  const imgPelanggan = getImgBase64('23_master_pelanggan.png');
  const imgSupplier = getImgBase64('24_master_supplier.png');
  const imgKatalog = getImgBase64('11_stok_katalog.png');

  return {
    docCode: 'MB-08/PLR/2026',
    title: 'Modul Pelanggan, Supplier & Master Barang',
    moduleName: 'Pelanggan & Supplier',
    roleList: ['Owner', 'Gudang', 'Finance'],
    version: '2.0',
    summary: 'Menambah dan mengubah data pelanggan, supplier, dan barang.',
    contentHtml: `
      <h1>1. Mengapa Data Master Harus Rapi</h1>
      <p>Data pelanggan, supplier, dan barang dipakai untuk mengisi pesanan, PO, dan dokumen cetak secara otomatis. Data yang salah akan ikut tercetak.</p>

      <h1>2. Pelanggan</h1>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgPelanggan}" alt="Daftar Pelanggan">
        </div>
        <div class="screenshot-caption">Gambar 8.1: Daftar Pelanggan</div>
      </div>

      <ol>
        <li>Buka <strong>Pelanggan</strong>, klik <strong>Tambah pelanggan</strong>, atau klik baris untuk mengubah.</li>
        <li>Isi <strong>Nama customer / toko</strong> (wajib), <strong>Tipe</strong>, <strong>UP / kontak</strong>, <strong>No. WhatsApp</strong>, <strong>Telepon kantor</strong>, <strong>Email</strong>, <strong>NPWP</strong>, <strong>Syarat bayar biasa</strong>, <strong>Alamat (penagihan)</strong>, dan <strong>Alamat kirim</strong>.</li>
        <li><strong>Limit kredit</strong> hanya diisi Owner atau Keuangan.</li>
        <li>Klik <strong>Simpan</strong>. Pelanggan yang tidak dipakai lagi: <strong>Arsipkan</strong>.</li>
      </ol>

      <div class="page-break"></div>

      <h1>3. Supplier</h1>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgSupplier}" alt="Daftar Supplier">
        </div>
        <div class="screenshot-caption">Gambar 8.2: Daftar Supplier dengan label PPN / Non-PPN</div>
      </div>

      <ol>
        <li>Buka <strong>Supplier</strong>, klik <strong>Tambah supplier</strong>, atau klik baris untuk mengubah.</li>
        <li>Isi <strong>Nama supplier / pabrik</strong> (wajib), <strong>Syarat bayar</strong>, <strong>Up (sales)</strong>, <strong>No. WhatsApp</strong>, <strong>Email</strong>, <strong>Telepon kantor</strong>, <strong>Aturan diskon</strong>, dan <strong>Alamat</strong>.</li>
        <li>Centang <strong>Supplier PPN (PKP)</strong> bila supplier menagih PPN.</li>
        <li>Klik <strong>Simpan</strong>.</li>
      </ol>

      <h1>4. Master Barang</h1>
      <p>Barang dikelola di <strong>Stok Gudang</strong> (tombol <strong>Tambah Barang</strong>, <strong>Import Excel</strong>, dan <strong>Ubah Data</strong>) oleh Owner dan Gudang.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgKatalog}" alt="Daftar Barang">
        </div>
        <div class="screenshot-caption">Gambar 8.3: Daftar barang di Stok Gudang</div>
      </div>

      <h2>4.1 Isian Barang</h2>
      <ul>
        <li>Kode, Nama barang, Kelompok / merek, Warna, Ukuran, Satuan.</li>
        <li>Harga jual; Harga modal (hanya Owner).</li>
        <li>Stok minimum, Lokasi, Pabrik / supplier, Keterangan.</li>
        <li><strong>Produksi sendiri</strong>: centang untuk barang yang masuk stok lewat menu Produksi.</li>
      </ul>

      <div class="callout callout-info">
        <div class="callout-title">Saran penamaan: [Jenis Barang] [Kode] [Warna]</div>
        Contoh: <strong>Keranjang Segi 2808 Biru</strong>. Kode yang tertulis jelas mengurangi salah ambil.
      </div>
    `,
  };
}

export function getModul09() {
  const imgPengguna = getImgBase64('25_admin_pengguna.png');
  const imgAktivitas = getImgBase64('26_admin_aktivitas.png');
  const imgPengaturan = getImgBase64('27_admin_pengaturan.png');

  return {
    docCode: 'MB-09/PLR/2026',
    title: 'Modul Pengguna, Aktivitas, Pengaturan & Backup',
    moduleName: 'Pengguna, Aktivitas & Pengaturan',
    roleList: ['Owner'],
    version: '2.0',
    summary: 'Mengelola akun, melihat aktivitas, mengatur kop dokumen, serta backup dan update di PC gudang.',
    contentHtml: `
      <h1>1. Khusus Owner</h1>
      <p>Menu <strong>Pengguna</strong>, <strong>Pengaturan Perusahaan</strong>, dan <strong>Aktivitas</strong> hanya bisa dibuka Owner.</p>

      <h1>2. Pengguna</h1>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgPengguna}" alt="Pengguna dan Hak Akses">
        </div>
        <div class="screenshot-caption">Gambar 9.1: Pengguna &amp; Hak Akses</div>
      </div>

      <h2>2.1 Menambah atau Mengubah Akun</h2>
      <ol>
        <li>Buka <strong>Pengguna</strong>, klik <strong>Tambah Akun</strong>, atau klik baris akun.</li>
        <li>Isi <strong>Nama</strong>, <strong>Email (untuk login)</strong>, dan <strong>Password</strong> (minimal 8 karakter).</li>
        <li>Pilih <strong>Role</strong>: <strong>Owner</strong>, <strong>Admin Gudang &amp; Kasir</strong>, atau <strong>Keuangan</strong>.</li>
        <li>Klik <strong>Simpan</strong>.</li>
      </ol>
      <ul>
        <li>Lupa password: buka akun itu, isi <strong>Password baru</strong>, klik Simpan.</li>
        <li>Karyawan keluar: hilangkan centang <strong>Akun aktif (bisa login)</strong>. Akun langsung ditolak.</li>
        <li>Anda tidak bisa menonaktifkan atau menurunkan role akun sendiri.</li>
        <li>Setiap orang mengganti password sendiri lewat ikon kunci di pojok kanan atas.</li>
      </ul>

      <div class="page-break"></div>

      <h1>3. Aktivitas</h1>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgAktivitas}" alt="Aktivitas Sistem">
        </div>
        <div class="screenshot-caption">Gambar 9.2: Aktivitas Sistem</div>
      </div>

      <p>Pilih tanggal, pengguna, dan modul, atau ketik di kotak cari. Tiap baris berisi waktu, pengguna, modul, aksi, data, dan perubahan (nilai lama &rarr; nilai baru).</p>
      <div class="callout callout-info">
        <div class="callout-title">Catatan otomatis</div>
        Aktivitas dicatat otomatis oleh server dan tidak bisa diubah atau dihapus dari aplikasi. Riwayat per dokumen juga tampil di halaman pesanan, PO, barang, dan lainnya.
      </div>

      <div class="page-break"></div>

      <h1>4. Pengaturan Perusahaan</h1>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgPengaturan}" alt="Pengaturan Perusahaan">
        </div>
        <div class="screenshot-caption">Gambar 9.3: Pengaturan Perusahaan</div>
      </div>

      <ul>
        <li><strong>Kop dokumen:</strong> Nama perusahaan, Keterangan usaha, Alamat, Kota (tempat tanda tangan), Telepon / WA, Fax, Email, NPWP, Nama penandatangan (Mengetahui).</li>
        <li><strong>Rekening bank:</strong> tercetak di nota/invoice dan pesan tagihan WA.</li>
        <li><strong>Aturan:</strong> Kode di nomor dokumen, PPN (%), Minimal DP (%).</li>
      </ul>
      <p>Klik <strong>Simpan</strong> setelah mengubah.</p>

      <h1>5. Backup dan Update di PC Gudang</h1>
      <div class="step-flow">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-content">
            <div class="step-title">Backup otomatis harian</div>
            <p class="step-desc">Setiap hari pukul 23.00 WIB, 14 salinan terakhir disimpan di <code>pb_data/backups</code>. PC gudang harus menyala pada jam itu.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-content">
            <div class="step-title">Salin backup ke tempat lain</div>
            <p class="step-desc">Backup masih satu disk dengan database. Salin berkala ke flashdisk atau Google Drive. Backup manual: matikan server, jalankan <code>windows\\backup-palora.bat</code>, lalu nyalakan lagi.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-content">
            <div class="step-title">Pemulihan data</div>
            <p class="step-desc">Minta bantuan pengelola sistem. Restore dilakukan dari dashboard admin (<code>/_/</code> &rarr; Settings &rarr; Backups).</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-content">
            <div class="step-title">Update otomatis</div>
            <p class="step-desc">Bila sudah dipasang (<code>pasang-update-otomatis.bat</code>), PC gudang memeriksa rilis baru tiap 10 menit. Saat ada rilis, database dibackup, server berhenti kurang dari 1 menit, lalu menyala lagi. Bila versi baru bermasalah, sistem kembali ke versi sebelumnya.</p>
          </div>
        </div>
      </div>
    `,
  };
}

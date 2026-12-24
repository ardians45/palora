// Konten Manual Book Bagian 1: Modul 00, 01, 02
import { getImgBase64 } from './manual-builder.mjs';

export function getModul00() {
  const imgLogin = getImgBase64('00_login.png');
  const imgLauncherOwner = getImgBase64('01_launcher_owner.png');
  const imgLauncherGudang = getImgBase64('28_launcher_gudang.png');
  const imgLauncherFinance = getImgBase64('29_launcher_keuangan.png');
  const imgPassword = getImgBase64('35_ganti_password.png');

  return {
    docCode: 'MB-00/PLR/2026',
    title: 'Panduan Umum, Hak Akses & Navigasi Sistem',
    moduleName: 'Panduan Umum & Sistem (System Overview)',
    roleList: ['Owner', 'Gudang', 'Finance'],
    version: '2.0',
    summary: 'Cara masuk ke PALORA, pembagian hak akses, tampilan Beranda, dan aturan umum yang berlaku di semua modul.',
    contentHtml: `
      <h1>1. Mengenal Sistem Internal PALORA</h1>
      <p>
        <strong>PALORA</strong> adalah aplikasi web internal <strong>PT Paletindo Prakarsa Unggul</strong> untuk mencatat pembelian ke supplier, produksi sendiri, stok gudang, pesanan customer (offline dan online), surat jalan, kasir, arsip dokumen, piutang, hutang, dan laporan.
      </p>

      <div class="callout callout-info">
        <div class="callout-title">Sistem internal</div>
        PALORA terpisah dari situs katalog publik (paletindo.id/paletindo.com). Hanya orang yang dibuatkan akun oleh Owner yang bisa masuk.
      </div>

      <h2>1.1 Masalah yang Diselesaikan</h2>
      <ul>
        <li><strong>Stok tidak sinkron:</strong> semua orang melihat angka stok yang sama dari satu server.</li>
        <li><strong>Salah tulis kode barang di PO:</strong> barang dipilih dari daftar, bukan ditulis tangan.</li>
        <li><strong>Dokumen hilang:</strong> foto surat jalan, invoice, dan faktur disimpan per nomor PO.</li>
        <li><strong>Piutang tidak terpantau:</strong> setiap nota punya jatuh tempo.</li>
        <li><strong>Tidak tahu siapa mengubah data:</strong> setiap perubahan tercatat di Riwayat dan menu Aktivitas.</li>
      </ul>

      <h2>1.2 Aturan Umum</h2>
      <div class="step-flow">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-content">
            <div class="step-title">Harga bisa dinego</div>
            <p class="step-desc">Harga di master barang hanya isian awal. Harga di pesanan, kasir, dan PO bisa diubah per baris. Barang dengan harga 0 (gratis) hanya boleh dicatat Owner.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-content">
            <div class="step-title">Harga modal hanya diubah Owner</div>
            <p class="step-desc">Kolom Harga Modal di daftar stok dan kartu stok hanya tampil untuk Owner. Harga modal juga berubah otomatis saat penerimaan PO dan pencatatan produksi.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-content">
            <div class="step-title">Stok dan uang diproses di server</div>
            <p class="step-desc">Jika satu langkah gagal (misalnya stok tidak cukup), seluruh transaksi dibatalkan dan muncul pesan alasannya.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-content">
            <div class="step-title">Data tidak dihapus permanen</div>
            <p class="step-desc">Data yang tidak dipakai lagi diarsipkan atau dibatalkan, sehingga riwayatnya tetap ada.</p>
          </div>
        </div>
      </div>

      <div class="page-break"></div>

      <h1>2. Hak Akses & Peran Pengguna</h1>
      <p>Ada 3 peran:</p>

      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 22%;">Peran</th>
            <th style="width: 23%;">Pengguna & Login</th>
            <th style="width: 55%;">Yang Bisa Dikerjakan</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><span class="badge-role badge-owner">Owner</span></td>
            <td><strong>Pak Yanto / Pak De</strong><br><small>Email yang dibuatkan Owner</small></td>
            <td>
              &bull; Semua modul.<br>
              &bull; Mengubah harga modal dan mencatat barang gratis.<br>
              &bull; Izin kirim sebelum lunas.<br>
              &bull; Pengguna, Pengaturan Perusahaan, dan Aktivitas.
            </td>
          </tr>
          <tr>
            <td><span class="badge-role badge-gudang">Admin Gudang & Kasir</span></td>
            <td><strong>Mas Heri</strong><br><small>Email yang dibuatkan Owner</small></td>
            <td>
              &bull; Pesanan, Kasir, Surat Jalan.<br>
              &bull; PO dan penerimaan barang.<br>
              &bull; Stok Gudang, Produksi, Stok Opname, Marketplace.<br>
              &bull; Catat DP / pelunasan sebelum barang keluar.<br>
              &bull; Tidak bisa membuka Piutang, Hutang Supplier, dan Laporan.
            </td>
          </tr>
          <tr>
            <td><span class="badge-role badge-finance">Keuangan</span></td>
            <td><strong>Bude (Ibu)</strong><br><small>Email yang dibuatkan Owner</small></td>
            <td>
              &bull; Piutang, Hutang Supplier, Laporan, Arsip Dokumen.<br>
              &bull; Mencatat pembayaran customer dan supplier.<br>
              &bull; Melihat stok, produksi, pesanan, PO, dan surat jalan.<br>
              &bull; Tidak membuat pesanan, PO, kasir, atau surat jalan.
            </td>
          </tr>
        </tbody>
      </table>

      <h1>3. Masuk ke Sistem (Login)</h1>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgLogin}" alt="Layar Login PALORA">
        </div>
        <div class="screenshot-caption">Gambar 0.1: Layar Masuk PALORA</div>
      </div>

      <ol>
        <li>Buka browser di komputer atau HP, lalu buka alamat PALORA yang diberikan Owner (di jaringan gudang berbentuk <code>http://IP-PC-gudang:8090</code>).</li>
        <li>Isi <strong>Email</strong> dengan email yang dibuatkan Owner.</li>
        <li>Isi <strong>Password</strong>. Ikon mata menampilkan atau menyembunyikan password.</li>
        <li>Klik <strong>Masuk</strong>. Anda akan masuk ke Beranda (menu utama).</li>
      </ol>

      <div class="callout callout-warning">
        <div class="callout-title">Keamanan akun</div>
        Jangan berikan password kepada orang lain. Sesi login berlaku 8 jam; setelah habis muncul pesan <em>"Sesi login sudah habis. Silakan masuk lagi."</em> Akun yang dinonaktifkan Owner langsung ditolak, walaupun masih sedang login. Lupa password: minta Owner mengatur ulang dari menu <strong>Pengguna</strong>.
      </div>

      <h2>3.1 Ganti Password Sendiri</h2>
      <ol>
        <li>Klik ikon kunci (<strong>Ganti password</strong>) di pojok kanan atas.</li>
        <li>Isi <strong>Password sekarang</strong>.</li>
        <li>Isi <strong>Password baru</strong> (minimal 8 karakter, berbeda dari yang lama) dan <strong>Ulangi password baru</strong>.</li>
        <li>Klik <strong>Ganti Password</strong>. Anda tetap login dengan password baru.</li>
      </ol>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgPassword}" alt="Jendela Ganti Password">
        </div>
        <div class="screenshot-caption">Gambar 0.2: Jendela Ganti Password</div>
      </div>

      <div class="page-break"></div>

      <h1>4. Beranda (Menu Utama)</h1>
      <p>Beranda berisi ikon menu (dengan kotak <strong>Cari menu...</strong>) dan panel kerja sesuai peran. Angka merah pada ikon menunjukkan hal yang perlu ditindaklanjuti. Klik tulisan <strong>PALORA</strong> di pojok kiri atas untuk kembali ke Beranda.</p>
      <p>Semua peran punya daftar <strong>Perlu dikerjakan</strong>. Klik satu baris untuk membuka daftarnya.</p>

      <h2>4.1 Beranda Owner</h2>
      <ul>
        <li><strong>Omzet hari ini</strong>.</li>
        <li><strong>Omzet bulan ini</strong>, dengan naik/turun dibanding tanggal yang sama bulan lalu.</li>
        <li><strong>Laba kotor bulan ini</strong> dan margin.</li>
        <li><strong>Piutang lewat jatuh tempo</strong>.</li>
        <li><strong>Perlu dikerjakan</strong> dan grafik <strong>Omzet 14 hari terakhir</strong>.</li>
      </ul>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgLauncherOwner}" alt="Beranda Owner">
        </div>
        <div class="screenshot-caption">Gambar 0.3: Beranda untuk Owner</div>
      </div>

      <h2>4.2 Beranda Gudang dan Keuangan</h2>
      <ul>
        <li><strong>Gudang:</strong> <strong>Perlu dikerjakan</strong>, <strong>Siap dikirim / diambil</strong>, dan <strong>Stok menipis</strong>. Tidak ada angka omzet atau harga.</li>
        <li><strong>Keuangan:</strong> <strong>Kas masuk bulan ini</strong>, <strong>Piutang lewat jatuh tempo</strong>, <strong>Hutang lewat jatuh tempo</strong>, <strong>Perlu dikerjakan</strong>, <strong>Piutang jatuh tempo terdekat</strong>, dan <strong>Hutang supplier jatuh tempo terdekat</strong>.</li>
      </ul>
      <p>Menu yang tidak boleh dibuka oleh suatu peran tidak ditampilkan.</p>

      <div style="display: flex; gap: 14px; margin: 16px 0;">
        <div style="flex: 1;">
          <div class="screenshot-frame">
            <img src="${imgLauncherGudang}" alt="Beranda Gudang">
          </div>
          <div class="screenshot-caption">Gambar 0.4: Beranda Admin Gudang & Kasir</div>
        </div>
        <div style="flex: 1;">
          <div class="screenshot-frame">
            <img src="${imgLauncherFinance}" alt="Beranda Keuangan">
          </div>
          <div class="screenshot-caption">Gambar 0.5: Beranda Keuangan</div>
        </div>
      </div>

      <h2>4.3 Bagian yang Ada di Setiap Halaman</h2>
      <ul>
        <li><strong>Bilah atas:</strong> tombol PALORA (ke Beranda), nama modul, sub-menu modul, nama dan peran pengguna.</li>
        <li><strong>Ikon kunci:</strong> <strong>Ganti password</strong>.</li>
        <li><strong>Ikon pintu keluar:</strong> <strong>Keluar</strong>. Klik setiap selesai memakai komputer bersama.</li>
      </ul>
    `,
  };
}

export function getModul01() {
  const imgList = getImgBase64('02_penjualan_list.png');
  const imgBaru = getImgBase64('03_penjualan_baru.png');
  const imgDetail = getImgBase64('04_pesanan_detail.png');
  const imgKasir = getImgBase64('05_kasir_pos.png');
  const imgSJList = getImgBase64('06_surat_jalan_list.png');
  const imgSJDetail = getImgBase64('07_surat_jalan_detail.png');
  const imgOnline = getImgBase64('33_penjualan_online.png');

  return {
    docCode: 'MB-01/PLR/2026',
    title: 'Modul Penjualan, Kasir & Surat Jalan',
    moduleName: 'Penjualan, Kasir & Surat Jalan',
    roleList: ['Gudang', 'Owner', 'Finance'],
    version: '2.0',
    summary: 'Membuat pesanan offline dan online, mencatat DP dan pelunasan, mengeluarkan barang dengan surat jalan, retur, dan penjualan lewat Kasir.',
    contentHtml: `
      <h1>1. Jenis Penjualan</h1>
      <ul>
        <li><strong>Pesanan (offline):</strong> pesanan lewat WhatsApp, telepon, atau datang. Alurnya: Masuk &rarr; DP &rarr; Lunas &rarr; Dikirim / Diambil &rarr; Selesai.</li>
        <li><strong>Kasir (offline):</strong> pembeli datang, bayar, dan langsung membawa barang. Tidak ada surat jalan.</li>
        <li><strong>Online:</strong> penjualan toko marketplace, baik diketik sebagai pesanan maupun diimpor lewat menu <strong>Marketplace</strong>.</li>
      </ul>

      <div class="callout callout-info">
        <div class="callout-title">Kapan stok dipotong</div>
        Stok <strong>tidak</strong> dipotong saat pesanan dibuat. Stok dipotong saat:
        <br>1. Barang pesanan dikeluarkan lewat <strong>Keluarkan Barang</strong> (dikirim atau diambil sendiri), atau
        <br>2. Transaksi <strong>Kasir</strong> dibayar, atau
        <br>3. Laporan marketplace diimpor.
      </div>

      <h1>2. Daftar Pesanan</h1>
      <p>Buka <strong>Penjualan</strong>. Kotak cari menerima no. nota, customer, no. PO customer, dan no. pesanan marketplace. Tombol saringan jenis: <strong>Semua</strong>, <strong>Offline</strong>, <strong>Online · Marketplace</strong>. Kolom <strong>Jenis</strong> menampilkan Offline atau Online beserta nama tokonya.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgList}" alt="Daftar Pesanan">
        </div>
        <div class="screenshot-caption">Gambar 1.1: Daftar pesanan dengan saringan jenis dan tab status</div>
      </div>

      <h2>2.1 Tab Status</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 28%;">Tab</th>
            <th style="width: 72%;">Isi</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><strong>Semua</strong></td><td>Semua pesanan kecuali draft.</td></tr>
          <tr><td><strong>Draft</strong></td><td>Disimpan dulu, belum lengkap, belum bernomor nota.</td></tr>
          <tr><td><strong>Menunggu DP</strong></td><td>Pesanan masuk, DP belum mencapai minimal (bawaan 25%).</td></tr>
          <tr><td><strong>DP Diterima</strong></td><td>DP sudah cukup, belum lunas.</td></tr>
          <tr><td><strong>Siap Keluar</strong></td><td>Sudah lunas, atau diizinkan Owner keluar sebelum lunas.</td></tr>
          <tr><td><strong>Dikirim / Diambil</strong></td><td>Barang sudah keluar, pesanan belum selesai (belum diterima atau belum lunas).</td></tr>
          <tr><td><strong>Selesai</strong></td><td>Barang sudah diterima dan lunas.</td></tr>
          <tr><td><strong>Dibatalkan</strong></td><td>Pesanan batal.</td></tr>
        </tbody>
      </table>

      <div class="page-break"></div>

      <h1>3. Membuat Pesanan Baru</h1>
      <p>Di Penjualan, klik <strong>Pesanan Baru</strong>. Hanya Owner dan Admin Gudang & Kasir.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgBaru}" alt="Formulir Pesanan Baru">
        </div>
        <div class="screenshot-caption">Gambar 1.2: Formulir Pesanan Baru</div>
      </div>

      <h2>3.1 Langkah Pengisian</h2>
      <ol>
        <li><strong>Jenis order:</strong> pilih <strong>Offline</strong> atau <strong>Online (Marketplace)</strong>.</li>
        <li><strong>Customer:</strong> ketik nama. Jika sudah ada di master Pelanggan, UP, telepon, alamat kirim, dan syarat bayar terisi otomatis.</li>
        <li>Periksa <strong>Tanggal</strong>, <strong>UP (penerima)</strong>, <strong>Telepon / WA</strong>, dan <strong>Alamat kirim</strong> (kosongkan bila diambil sendiri).</li>
        <li><strong>No. PO dari customer:</strong> isi bila customer memberi nomor PO. Nomor ini tercetak di invoice/nota (baris "PO") dan di surat jalan (PO #), dan bisa dicari.</li>
        <li><strong>Barang:</strong> ketik nama, warna, atau ukuran, atau klik <strong>Pilih dari Katalog</strong>. Isi <strong>Qty</strong> dan periksa <strong>Harga</strong>.</li>
        <li><strong>PPN:</strong> pilih <strong>Tanpa PPN</strong>, <strong>Harga + PPN 11%</strong>, atau <strong>Harga sudah termasuk PPN</strong>.</li>
        <li><strong>Pembayaran:</strong> pilih <strong>Syarat bayar</strong> dan <strong>Jatuh tempo pelunasan</strong>. Bila DP sudah diterima, isi <strong>DP diterima sekarang</strong>, <strong>Metode</strong>, dan bukti transfer.</li>
        <li>Klik <strong>Simpan Pesanan</strong>. Nomor dibuat otomatis (contoh: <code>INV/PPU/202612/0001</code>). Bila data belum lengkap, klik <strong>Simpan Draft</strong>.</li>
      </ol>

      <h2>3.2 Pesanan Online (Marketplace)</h2>
      <ol>
        <li>Pada <strong>Jenis order</strong>, pilih <strong>Online (Marketplace)</strong>.</li>
        <li>Pilih <strong>Toko marketplace</strong>: Shopee 1, Shopee 2, Shopee 3, Tokopedia 1, Tokopedia 2, TikTok Shop, Lazada, atau Blibli.</li>
        <li>Isi <strong>No. pesanan marketplace</strong> (salin dari Seller Center). Wajib diisi dan tidak boleh sama dengan pesanan lain di toko itu, termasuk hasil import.</li>
        <li>Lanjutkan seperti pesanan biasa: isi barang, catat pembayaran, lalu keluarkan barang.</li>
      </ol>
      <p>Pesanan online yang diketik manual dihitung sebagai Marketplace di Laporan. Jangan diimpor lagi lewat menu Marketplace; sistem melewati nomor pesanan yang sudah ada.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgOnline}" alt="Pesanan Online Marketplace">
        </div>
        <div class="screenshot-caption">Gambar 1.3: Pesanan online dengan toko dan nomor pesanan marketplace</div>
      </div>

      <div class="page-break"></div>

      <h1>4. DP, Pelunasan, Ubah, dan Batal</h1>
      <p>Setelah disimpan, terbuka halaman pesanan berisi status, tombol aksi, riwayat pembayaran, surat jalan, dan Riwayat perubahan.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgDetail}" alt="Halaman Pesanan">
        </div>
        <div class="screenshot-caption">Gambar 1.4: Halaman pesanan</div>
      </div>

      <h2>4.1 Mencatat DP dan Pelunasan</h2>
      <ol>
        <li>Klik <strong>Catat DP</strong> (bila belum ada pembayaran) atau <strong>Catat Pembayaran</strong>.</li>
        <li>Isi <strong>Jumlah</strong> (terisi sisa tagihan, ubah bila hanya DP), <strong>Tanggal</strong>, <strong>Metode</strong> (Tunai, Transfer BCA, Transfer Mandiri, Transfer BRI, Transfer lainnya, Giro), dan bukti bila ada.</li>
        <li>Klik <strong>Simpan Pembayaran</strong>. Jumlah tidak boleh melebihi sisa.</li>
      </ol>
      <p>DP yang sudah mencapai minimal mengubah status menjadi <strong>DP Diterima</strong>. Lunas penuh mengubah status menjadi <strong>Lunas, Siap Keluar</strong>. Setelah barang keluar, pembayaran hanya dicatat Owner atau Keuangan.</p>

      <h2>4.2 Cetak dan Kirim Dokumen</h2>
      <ul>
        <li>Belum ada DP: tombolnya <strong>Cetak Konfirmasi Pesanan</strong> (bukan bukti pembayaran).</li>
        <li>Sesudah itu: <strong>Cetak Nota</strong>, atau <strong>Cetak Invoice</strong> untuk pesanan tempo yang belum lunas.</li>
        <li><strong>Kirim WA</strong> membuka WhatsApp dengan ringkasan pesanan.</li>
      </ul>

      <h2>4.3 Tombol Lain</h2>
      <ul>
        <li><strong>Ubah:</strong> selama belum lunas dan belum ada barang keluar.</li>
        <li><strong>Izinkan Kirim Sebelum Lunas:</strong> hanya Owner, untuk pelanggan tempo.</li>
        <li><strong>Batalkan:</strong> hanya sebelum ada barang keluar, wajib isi alasan. Pesanan yang sudah ada pembayaran hanya bisa dibatalkan Owner.</li>
        <li><strong>Retur / Ganti Barang:</strong> untuk barang yang sudah keluar. Pilih uang dikembalikan / tagihan dikurangi, atau barang diganti. Isi qty, <strong>Kondisi</strong> (Rusak tidak masuk stok, Baik masuk stok lagi), dan <strong>Alasan</strong>, lalu <strong>Simpan Retur</strong>. Pengembalian dana hanya dicatat Owner atau Keuangan.</li>
      </ul>

      <div class="page-break"></div>

      <h1>5. Kasir</h1>
      <p>Menu <strong>Kasir</strong> untuk Owner dan Admin Gudang & Kasir, melayani pembeli yang langsung membayar dan membawa barang.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgKasir}" alt="Layar Kasir">
        </div>
        <div class="screenshot-caption">Gambar 1.5: Layar Kasir</div>
      </div>

      <div class="step-flow">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-content">
            <div class="step-title">Pilih barang</div>
            <p class="step-desc">Klik barang bergambar, atau ketik kode, nama, atau warna lalu tekan Enter. Tombol F2 kembali ke kotak cari. Barang yang stoknya habis tidak bisa dipilih.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-content">
            <div class="step-title">Atur qty dan harga di Keranjang</div>
            <p class="step-desc">Harga bisa diubah bila nego. <strong>Data pembeli (opsional)</strong> diisi bila perlu nama dan nomor WA.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-content">
            <div class="step-title">Bayar</div>
            <p class="step-desc">Pilih <strong>Tunai</strong>, <strong>Transfer</strong>, atau <strong>QRIS</strong>. Untuk tunai isi <strong>Uang diterima</strong> (kembalian dihitung otomatis). Klik <strong>Bayar Rp ... (F9)</strong>. Stok langsung dipotong. Lalu klik <strong>Cetak Nota</strong>, <strong>Kirim WA</strong>, atau <strong>Transaksi Baru</strong>.</p>
          </div>
        </div>
      </div>

      <div class="page-break"></div>

      <h1>6. Mengeluarkan Barang & Surat Jalan</h1>

      <h2>6.1 Langkah Mengeluarkan Barang</h2>
      <ol>
        <li>Buka pesanan di tab <strong>Siap Keluar</strong>.</li>
        <li>Klik <strong>Keluarkan Barang</strong>.</li>
        <li>Pilih <strong>Dikirim (buat surat jalan)</strong> atau <strong>Diambil sendiri</strong>.</li>
        <li>Periksa kolom <strong>Keluar sekarang</strong>. Bila mobil tidak muat, isi sebagian; sisanya dikeluarkan nanti dengan <strong>Keluarkan Sisa Barang</strong>.</li>
        <li>Untuk pengiriman, isi <strong>Tanggal</strong>, <strong>UP (penerima)</strong>, <strong>Kirim ke</strong> (wajib), <strong>Supir</strong>, <strong>No. kendaraan</strong>, dan <strong>PO customer</strong>.</li>
        <li>Klik <strong>Terbitkan Surat Jalan</strong> atau <strong>Serahkan Barang</strong>. Stok dipotong saat itu juga. Nomor surat jalan contohnya <code>0063/DO/PPU/XII/2026</code>.</li>
      </ol>

      <h2>6.2 Daftar Surat Jalan dan Konfirmasi Diterima</h2>
      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgSJList}" alt="Daftar Surat Jalan">
        </div>
        <div class="screenshot-caption">Gambar 1.6: Daftar surat jalan (Semua, Dalam Pengiriman, Diterima)</div>
      </div>

      <ol>
        <li>Buka surat jalan, klik <strong>Cetak Surat Jalan</strong>.</li>
        <li>Setelah barang sampai, klik <strong>Konfirmasi Diterima</strong>.</li>
        <li>Isi <strong>Nama penerima</strong>, <strong>Tanggal diterima</strong>, dan foto surat jalan bertanda tangan bila ada, lalu klik <strong>Simpan</strong>.</li>
      </ol>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgSJDetail}" alt="Surat Jalan">
        </div>
        <div class="screenshot-caption">Gambar 1.7: Halaman surat jalan</div>
      </div>

      <div class="callout callout-success">
        <div class="callout-title">Isi cetakan surat jalan (A5)</div>
        Kop perusahaan, tanggal, tujuan, no. surat jalan, tabel Quantity dan Item Barang, PO # (bila ada), UP, Kirim ke, Ref. nota, serta 3 kolom tanda tangan: <em>Penerima, Mengetahui, Pengirim</em>.
      </div>
    `,
  };
}

export function getModul02() {
  const imgList = getImgBase64('08_pembelian_list.png');
  const imgBaru = getImgBase64('09_pembelian_baru.png');
  const imgDetail = getImgBase64('10_pembelian_detail_terima.png');
  const imgPpn = getImgBase64('34_pembelian_ppn.png');

  return {
    docCode: 'MB-02/PLR/2026',
    title: 'Modul Pembelian (PO) & Penerimaan Barang',
    moduleName: 'Pembelian (PO)',
    roleList: ['Owner', 'Gudang', 'Finance'],
    version: '2.0',
    summary: 'Membuat PO ke supplier PPN maupun non-PPN, mengirimnya, dan menerima barang bertahap termasuk barang rusak.',
    contentHtml: `
      <h1>1. Aturan PO</h1>
      <ul>
        <li><strong>Satu PO untuk satu supplier.</strong></li>
        <li><strong>Nomor PO dibuat otomatis</strong> (contoh: <code>PO-038/PPU/2026</code>).</li>
        <li><strong>Penerimaan bertahap:</strong> satu PO bisa diterima beberapa kali, masing-masing dengan surat jalan supplier sendiri.</li>
        <li><strong>Barang rusak</strong> dicatat terpisah dan tidak masuk stok.</li>
        <li><strong>Barang produksi sendiri tidak lewat PO.</strong> Catat di menu <strong>Produksi</strong> (lihat modul Stok Gudang).</li>
      </ul>

      <h1>2. Daftar PO</h1>
      <p>Buka <strong>Pembelian (PO)</strong> &rarr; <strong>Daftar PO</strong>. PO dengan PPN diberi label <strong>PPN</strong>. Kolom <strong>Diterima</strong> menunjukkan jumlah yang sudah datang dibanding yang dipesan.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgList}" alt="Daftar PO">
        </div>
        <div class="screenshot-caption">Gambar 2.1: Daftar PO</div>
      </div>

      <h2>2.1 Status PO</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 30%;">Status</th>
            <th style="width: 70%;">Arti</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><strong>Draft</strong></td><td>Belum dikirim ke supplier, boleh belum lengkap.</td></tr>
          <tr><td><strong>Dikirim ke Supplier</strong></td><td>Sudah dikirim, barang belum datang.</td></tr>
          <tr><td><strong>Diterima Sebagian</strong></td><td>Sebagian barang sudah datang.</td></tr>
          <tr><td><strong>Selesai</strong></td><td>Semua barang diterima, atau PO ditutup walau ada yang kurang.</td></tr>
          <tr><td><strong>Dibatalkan</strong></td><td>PO batal.</td></tr>
        </tbody>
      </table>
      <p>Tab di daftar: <strong>Semua</strong>, <strong>Draft</strong>, <strong>Menunggu Barang</strong>, <strong>Selesai</strong>, <strong>Dibatalkan</strong>.</p>

      <div class="page-break"></div>

      <h1>3. Membuat PO Baru</h1>
      <p>Hanya Owner dan Admin Gudang & Kasir.</p>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgBaru}" alt="Formulir PO Baru">
        </div>
        <div class="screenshot-caption">Gambar 2.2: Formulir PO Baru</div>
      </div>

      <h2>3.1 Langkah Pengisian</h2>
      <ol>
        <li>Buka <strong>Pembelian (PO)</strong> &rarr; <strong>PO Baru</strong>.</li>
        <li>Ketik nama <strong>Supplier</strong>. Up, WA, email, dan centang PPN terisi dari master Supplier.</li>
        <li>Periksa <strong>Tanggal</strong>.</li>
        <li>Masukkan barang (ketik, atau <strong>Pilih dari Katalog</strong>), <strong>Qty</strong>, dan <strong>Harga</strong>. Harga terisi dari harga modal dan bisa diubah sesuai hasil nego.</li>
        <li>Periksa centang <strong>Supplier PPN: harga + PPN 11%</strong> (lihat 3.2).</li>
        <li>Bila barang akan langsung dikirim ke customer, pilih pesanannya di <strong>Untuk pesanan customer (opsional)</strong>.</li>
        <li>Isi <strong>Perkiraan barang siap</strong> dan <strong>Catatan</strong> bila perlu.</li>
        <li>Klik <strong>Simpan PO</strong> (atau <strong>Simpan Draft</strong>).</li>
      </ol>

      <h2>3.2 Supplier PPN dan Non-PPN</h2>
      <ul>
        <li>Di menu <strong>Supplier</strong>, centang <strong>Supplier PPN (PKP)</strong> untuk supplier yang menagih PPN.</li>
        <li>PO ke supplier itu otomatis tercentang PPN; centang bisa diubah untuk PO tertentu.</li>
        <li>PO PPN menampilkan <strong>Subtotal (DPP)</strong>, <strong>PPN</strong>, dan <strong>Total</strong> di layar, di cetakan PO, dan di pesan WA/Email. PO Non-PPN hanya <strong>Total</strong>.</li>
        <li>Harga barang di PO adalah harga sebelum PPN.</li>
        <li>Setelah ada penerimaan barang, PPN, supplier, tanggal, dan barang PO <strong>terkunci</strong>.</li>
        <li>Ceklis <strong>Faktur pajak</strong> di kelengkapan map PO muncul untuk PO PPN.</li>
      </ul>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgPpn}" alt="PO dengan PPN">
        </div>
        <div class="screenshot-caption">Gambar 2.3: PO PPN dengan Subtotal (DPP), PPN, dan Total</div>
      </div>

      <h2>3.3 Mengirim PO</h2>
      <ol>
        <li><strong>Cetak PO</strong> untuk dicetak atau disimpan sebagai PDF.</li>
        <li><strong>Kirim WA</strong> atau <strong>Kirim Email</strong> membuka pesan berisi rincian PO. Lampirkan PDF sendiri bila supplier minta.</li>
        <li>PO Draft berubah menjadi Dikirim ke Supplier setelah dikirim lewat WA/Email, atau lewat <strong>Tandai Sudah Dikirim</strong>.</li>
      </ol>
      <p>Tombol lain: <strong>Ubah</strong> dan <strong>Batalkan</strong> (sebelum ada penerimaan), <strong>Tutup PO (sisa tidak datang)</strong> pada PO Diterima Sebagian (wajib alasan), dan <strong>Cetak Lembar Map</strong>.</p>

      <div class="page-break"></div>

      <h1>4. Menerima Barang</h1>

      <div class="screenshot-container">
        <div class="screenshot-frame">
          <img src="${imgDetail}" alt="Halaman PO dan Terima Barang">
        </div>
        <div class="screenshot-caption">Gambar 2.4: Penerimaan barang PO</div>
      </div>

      <div class="step-flow">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-content">
            <div class="step-title">Buka PO, klik "Terima Barang"</div>
            <p class="step-desc">Cari nomor PO yang sesuai dengan kiriman supplier.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-content">
            <div class="step-title">Isi data surat jalan</div>
            <p class="step-desc"><strong>No. surat jalan supplier</strong> (wajib), <strong>Tanggal terima</strong>, dan <strong>Supir / pengantar</strong>.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-content">
            <div class="step-title">Hitung barang</div>
            <p class="step-desc">Isi <strong>Diterima baik</strong> dan <strong>Rusak</strong> per barang. Bila diterima melebihi sisa PO, wajib isi <strong>Alasan kelebihan</strong>.</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-content">
            <div class="step-title">Foto surat jalan</div>
            <p class="step-desc">Tambahkan <strong>Foto surat jalan supplier</strong> dari kamera HP atau file PDF (maks 5 MB).</p>
          </div>
        </div>
        <div class="step-item">
          <div class="step-num">5</div>
          <div class="step-content">
            <div class="step-title">Klik "Simpan Penerimaan"</div>
            <p class="step-desc">Barang baik masuk stok, barang rusak hanya dicatat, sisa PO diperbarui, harga modal barang mengikuti harga PO, dan surat jalan masuk ke map PO.</p>
          </div>
        </div>
      </div>

      <h2>4.1 Invoice dan Faktur dari Supplier</h2>
      <p>Saat invoice datang, klik <strong>Catat Invoice / Faktur Datang</strong> di halaman PO. Hutang supplier baru muncul setelah invoice dicatat, bukan saat barang diterima.</p>

      <div class="callout callout-warning">
        <div class="callout-title">Satu surat jalan hanya untuk satu PO</div>
        Jangan menggabungkan dua PO dalam satu penerimaan. Sistem menolak nomor surat jalan yang sudah dipakai PO lain dari supplier yang sama.
      </div>
    `,
  };
}

# Dompet Simkuring

Aplikasi keuangan pribadi Android yang **offline-first**: semua data tersimpan di HP (SQLite), tanpa akun dan tanpa server. Cocok untuk mencatat transaksi pribadi maupun kelompok supaya keuangan lebih terencana.

> Dibuat dan dikembangkan sepenuhnya dari HP Android (Termux), dibangun bertahap sambil belajar.

**Unduh APK:** [Releases terbaru](https://github.com/fahrisaputra0989-afk/Dompet-Simkuring-releases/releases/latest)

## Tampilan

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-beranda.jpg" width="220"><br><sub>Beranda</sub></td>
    <td align="center"><img src="docs/screenshots/02-catat.jpg" width="220"><br><sub>Catat transaksi</sub></td>
    <td align="center"><img src="docs/screenshots/08-analisis.jpg" width="220"><br><sub>Analisis</sub></td>
  </tr>
</table>

## Fitur

### Beranda
Ringkasan keuangan dalam satu layar: total saldo, pemasukan dan pengeluaran bulan ini, progres anggaran, progres tabungan, akses cepat ke Pasar, dan transaksi terbaru. Saldo bisa disembunyikan dengan tombol mata.

**Saldo dalam mata uang lain:** ketuk chip mata uang di kartu saldo, lalu pilih dari daftar lengkap (bendera, nama negara, kode, dan kolom cari) seperti memilih bahasa di Google Translate. Nilainya perkiraan dari kurs terakhir, dan pilihan diingat.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-beranda.jpg" width="220"><br><sub>Beranda</sub></td>
    <td align="center"><img src="docs/screenshots/03-pilih-mata-uang.jpg" width="220"><br><sub>Pilih mata uang</sub></td>
  </tr>
</table>

### Catat transaksi
Bottom sheet cepat dengan numpad untuk mencatat **pengeluaran, pemasukan, dan transfer** antar dompet. Pilih dompet, kategori, tanggal, dan catatan. Nominal juga bisa diinput dalam **mata uang asing**: saldo dompet tetap dalam rupiah (dihitung dari kurs saat itu), sedangkan nominal asli dan kurs yang dipakai ikut tersimpan dan tampil di riwayat.

### Transaksi
Riwayat dikelompokkan per hari dengan total harian. Bisa dicari berdasarkan catatan atau kategori, difilter per jenis dan rentang tanggal.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/02-catat.jpg" width="220"><br><sub>Catat transaksi</sub></td>
    <td align="center"><img src="docs/screenshots/04-transaksi.jpg" width="220"><br><sub>Riwayat transaksi</sub></td>
  </tr>
</table>

### Dompet
Kelola banyak dompet sekaligus (tunai, bank, e-wallet). Setiap dompet punya saldo sendiri, dan dompet yang tidak dipakai bisa diarsipkan tanpa menghapus riwayatnya.

### Anggaran
Atur batas pengeluaran per kategori setiap bulan. Progres tampil dalam persen, lengkap dengan sisa anggaran atau kelebihannya, dan warnanya berubah saat mendekati atau melewati batas.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/05-dompet.jpg" width="220"><br><sub>Dompet</sub></td>
    <td align="center"><img src="docs/screenshots/06-anggaran.jpg" width="220"><br><sub>Anggaran</sub></td>
  </tr>
</table>

### Target tabungan
Buat target tabungan dengan nominal dan tanggal target. Target bisa memakai **mata uang asing** (misalnya tabungan dalam USD atau SGD), dilengkapi bendera dan perkiraan nilai dalam rupiah dari kurs terakhir. Progres dihitung dari catatan setoran dan penarikan.

### Analisis
Laporan pemasukan dan pengeluaran per **mingguan, bulanan, tahunan, atau rentang kustom**: grafik batang, selisih, perbandingan dengan periode sebelumnya, insight otomatis (misalnya kategori terbesar dan rata-rata per hari), serta grafik donat pengeluaran per kategori.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/07-tabungan.jpg" width="220"><br><sub>Target tabungan</sub></td>
    <td align="center"><img src="docs/screenshots/08-analisis.jpg" width="220"><br><sub>Analisis</sub></td>
    <td align="center"><img src="docs/screenshots/09-analisis-insight.jpg" width="220"><br><sub>Insight dan kategori</sub></td>
  </tr>
</table>

### Pasar
Pantau **kurs rupiah** ke berbagai mata uang, serta saham dan kripto. Kurs disimpan sebagai cache sehingga tetap tampil saat offline (dengan keterangan kapan terakhir diperbarui), dan dipakai juga untuk konversi di fitur multi mata uang.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/10-pasar.jpg" width="220"><br><sub>Kurs ke rupiah</sub></td>
  </tr>
</table>

### Keamanan
- **Kunci aplikasi** dengan PIN 6 digit
- **Buka dengan sidik jari** (PIN tetap bisa dipakai kapan saja)
- **Layar blank di recent apps**: isi aplikasi disembunyikan saat keluar (screenshot tetap bisa)
- **Kunci otomatis** setelah aplikasi di latar belakang: langsung, 1 menit, atau 5 menit
- Percobaan PIN yang salah dibatasi dengan jeda waktu

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/13-kunci-pin.jpg" width="220"><br><sub>Layar kunci</sub></td>
    <td align="center"><img src="docs/screenshots/14-sidik-jari.jpg" width="220"><br><sub>Sidik jari</sub></td>
    <td align="center"><img src="docs/screenshots/12-keamanan.jpg" width="220"><br><sub>Pengaturan keamanan</sub></td>
  </tr>
</table>

### Otomatis dan notifikasi
- **Transaksi berulang:** gaji bulanan atau tagihan rutin tercatat otomatis saat aplikasi dibuka.
- **Notifikasi pengingat:** transaksi berulang (H-1 dan hari-H), anggaran (saat mencapai 80% dan melewati batas), target tabungan (7 hari dan 1 hari sebelum tanggal target), dan pengingat harian untuk mencatat transaksi (pilih jam pagi, siang, atau malam).

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/15-notifikasi.jpg" width="220"><br><sub>Notifikasi</sub></td>
    <td align="center"><img src="docs/screenshots/16-berulang.jpg" width="220"><br><sub>Transaksi berulang</sub></td>
  </tr>
</table>

### Pengaturan dan data
- Tema **Sistem, Terang, atau Gelap**, plus pilihan warna aplikasi
- **Cadangkan data** ke file `.db` yang bisa dikirim ke Drive atau WhatsApp
- **Pulihkan data** dari file cadangan
- **Reset semua data** dengan dialog konfirmasi

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/11-pengaturan.jpg" width="220"><br><sub>Pengaturan</sub></td>
    <td align="center"><img src="docs/screenshots/18-reset.jpg" width="220"><br><sub>Konfirmasi reset</sub></td>
  </tr>
</table>

### Pembaruan dalam aplikasi
Aplikasi mengecek versi baru saat dibuka (setelah kunci terbuka) dan menampilkan popup berisi daftar yang baru. APK yang diunduh **diverifikasi dengan checksum SHA-256** sebelum dipasang, dan file dibuang jika tidak cocok. Pengguna tetap memegang kendali penuh lewat konfirmasi dan izin instalasi Android.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/17-tentang.jpg" width="220"><br><sub>Tentang Aplikasi</sub></td>
  </tr>
</table>

## Tech stack

- React Native + Expo
- TypeScript
- SQLite (`expo-sqlite`), data lokal dengan sistem migrasi versi
- React Navigation
- GitHub Actions untuk build APK dan rilis otomatis

## Struktur proyek

```
src/
  screens/     layar aplikasi (Beranda, Transaksi, Dompet, Analisis, dll.)
  components/  komponen UI (dialog, sheet catat, pemilih mata uang, dll.)
  db/          skema, migrasi, dan repository SQLite
  context/     kunci aplikasi (PIN dan sidik jari)
  utils/       format, kurs pasar, updater, notifikasi
  theme/       warna dan font
assets/        ikon dan gambar
```

## Menjalankan

```bash
npm install
npx expo start
```

Build APK dilakukan otomatis lewat GitHub Actions setiap ada tag versi (`v*`).

## Pengembang

Muhamad Fahri Saputra (Mufhri), mahasiswa Teknik Informatika.

## Lisensi

MIT. Lihat berkas [LICENSE](LICENSE).

# RSP CPL USU — Manajemen Tugas Rumah Sakit

Aplikasi web untuk mengelola **to-do list personel rumah sakit**. Setiap tugas
memiliki **status** (Belum dikerjakan → Sedang dikerjakan → Selesai) dan
**persentase progress (0–100%)** yang dapat diatur user sampai pekerjaan selesai.
Akses dilindungi **login** (autentikasi).

## Fitur

- 🔐 **Login & autentikasi** — password di-hash (bcrypt), sesi disimpan di JWT
  pada cookie httpOnly, seluruh halaman dilindungi middleware.
- 📋 **Papan tugas berjenjang** (`/tugas`) — personel melihat tugasnya sendiri dan
  tugas semua bawahannya sesuai jabatan (rekan setingkat tidak saling melihat);
  Admin, Direktur, dan Kepala SPI melihat semua. Berlaku juga untuk Laporan dan
  riwayat aktivitas. Dilengkapi filter per personel, per status, dan pencarian.
- 📊 **Progress ganda** — status bertahap **+** persentase (slider). Status &
  persentase otomatis diselaraskan (100% = Selesai).
- ✍️ **Pembuatan tugas fleksibel** — setiap user dapat membuat tugasnya sendiri,
  dan **admin** dapat menugaskan ke personel mana pun.
- 👥 **Manajemen personel** (khusus admin) — tambah/ubah/hapus akun, atur peran &
  **jabatan sesuai SOTK** (Direktur → Wadir → Manajer → Koordinator → Staf, plus
  SPI & Komite). Jabatan struktural hanya boleh dipegang 1 orang.
- 🏛 **Kelola Jabatan** (`/admin/jabatan`, khusus admin) — daftar jabatan baku
  (terisi otomatis dari SOTK) yang dapat ditambah/diubah, termasuk atasan langsung.
- 🆕 **Pendaftaran mandiri + verifikasi admin** — siapa pun dapat mendaftar di
  `/daftar` (nama, username, password). Akun baru berstatus **menunggu
  verifikasi** dan **tidak bisa login** sampai **admin menyetujui** di panel
  "Kelola Personel". Admin mendapat notifikasi pendaftar baru & dapat
  memverifikasi/menolak — termasuk lewat **browser HP** (tampilan responsif).
- 📲 **Install aplikasi (PWA)** — tombol "Install aplikasi" di halaman login, profil RS,
  dan bilah atas (di HP: spanduk yang bisa ditutup). Android/Chrome memakai dialog
  install bawaan; iPhone/iPad menampilkan petunjuk "Tambah ke Layar Utama". Halaman
  offline sederhana saat koneksi terputus.
- 🔑 **Akun saya** (`/akun`) — tiap user dapat melihat profilnya & **mengganti
  password sendiri** (wajib verifikasi password lama).
- 🔔 **Notifikasi & pengingat tenggat** — lonceng di top bar dengan badge:
  notifikasi saat tugas **ditugaskan** ke Anda atau ada **komentar baru**, plus
  **pengingat tenggat** otomatis (lewat tempo / hari ini / ≤ 2 hari). Polling
  tiap 60 detik; klik notifikasi membuka detail tugas.
- 📧 **Email pengingat tenggat** (ditandai *penting* di Gmail/Outlook) — dikirim
  otomatis pukul 07.00 WIB ke penanggung jawab pada **H-3, H-1, dan hari-H**;
  tugas yang **lewat tenggat** mendapat **satu** email lanjutan dengan salinan (CC)
  ke **atasan langsung**. Tiap jenis hanya terkirim sekali per tenggat (bila
  tenggat diubah, pengingat berjalan lagi). Butuh `SMTP_USER`/`SMTP_PASS`.
- 👥 **Menugaskan bawahan** — atasan dapat memberi tugas kepada bawahan berjenjang
  sesuai SOTK (Direktur → semua; Wadir → manajer/koordinator/staf di bawahnya; dst.;
  Admin → siapa saja). Detail tugas menampilkan "Ditugaskan oleh".
- 🗂️ **Papan Tugas berkelompok** — tugas **Belum selesai** di atas (lewat tenggat paling
  atas), tugas **Selesai** di bawah dan tertutup secara bawaan. Tombol **Ekspor laporan**
  menghasilkan PDF (kop RS, ringkasan, tanda tangan) atau Excel sesuai filter & periode
  tenggat, lengkap dengan keterangan "lewat X hari" / "selesai tanggal … (terlambat)".
- 📅 **Tenggat tugas dari atasan dikunci** — penanggung jawab tidak dapat mengubah judul,
  prioritas, dan tenggat tugas yang diberikan atasan; ia dapat **mengajukan perpanjangan**
  (tanggal baru + alasan) yang disetujui/ditolak pemberi tugas, atasan berjenjang, atau
  Admin (notifikasi + email). Setiap perubahan tenggat tercatat di riwayat aktivitas.
  Papan Tugas menampilkan **Tugas Saya** lalu **Tugas Bawahan**, diurutkan prioritas
  lalu tenggat terdekat.
- 🤝 **Tugas bersama lintas bidang** — satu tugas dengan **PIC utama** (dipilih dari diri sendiri/bawahan;
  Direktur & Admin: siapa saja) + **anggota tim**
  dari bidang mana pun; checklist dapat dibagi per anggota. Atasan → tingkat di bawahnya
  langsung masuk (atasan langsung orang tsb diberi tahu bila lintas bidang); sesama
  tingkat atau tingkat lebih tinggi menerima **undangan** yang harus diterima/ditolak
  (alasan wajib bila menolak). Tugas terlihat oleh tim & atasan berjenjang masing-masing,
  pengingat email dikirim ke anggota yang bagiannya belum selesai.
- 🎯 Prioritas (Rendah/Sedang/Tinggi) dan tenggat (due date) dengan penanda lewat tempo.
- ☑️ **Sub-tugas / checklist** — pecah tugas menjadi langkah-langkah; progress &
  status dihitung **otomatis** dari rasio langkah yang selesai.
- 💬 **Komentar & handover** — catatan serah-terima antar personel di tiap tugas
  (cocok untuk pergantian shift).
- 🧾 **Riwayat aktivitas (audit log)** — mencatat otomatis siapa membuat/mengubah/
  menyelesaikan/menghapus apa & kapan (per tugas dan global).
- 🏠 **Dashboard** (`/dashboard`, halaman awal setelah login) — ringkasan tugas saya
  (+ tenggat terdekat), logbook minggu ini (hari kerja yang belum diisi), bawahan
  (logbook menunggu persetujuan, belum mengisi, tugas lewat tenggat), tugas per
  bidang (Direktur/Wadir), dan pendaftar menunggu verifikasi (admin). Papan tugas
  kini di menu **Tugas** (`/tugas`).
- 📈 **Performa RS** (`/performa`, semua personel dapat melihat) — volume pelayanan,
  efisiensi rawat inap (BOR, ALOS, TOI, BTO, GDR, NDR dihitung otomatis dari sensus),
  13 Indikator Nasional Mutu + kepuasan pasien (pembilang/penyebut, status vs target),
  dan insiden keselamatan pasien. Tampilan mingguan, bulanan, triwulan, semester,
  tahunan & multi-tahun; detail tren per indikator; ekspor PDF/CSV. Data diinput
  mingguan/bulanan oleh **Admin/Subadmin** (`/performa/input`) atau **diimpor dari
  template Excel standar**; parameter & target dikelola admin (`/performa/parameter`).
  Akun peran **Subadmin Performa** hanya dapat mengakses menu Performa RS & Akun Saya.
- 📝 **Logbook kegiatan** (`/logbook`) — personel mencatat kegiatan harian (jam,
  kategori, uraian, hasil, link bukti Google Drive, tautan tugas); rekap mingguan
  otomatis. Hak lihat berjenjang sesuai jabatan (Admin, Direktur & Kepala SPI
  melihat semua). Atasan langsung menyetujui per minggu **setelah minggu selesai**
  (mulai Senin berikutnya) → minggu terkunci dan hanya
  bisa diubah Direktur/Wadir terkait. Atasan dapat **mengembalikan untuk
  perbaikan** (alasan wajib) → bawahan memperbaiki & menandai "Sudah diperbaiki".
  **Komentar** per kegiatan & per minggu oleh atasan berjenjang / Kepala SPI /
  Admin, dan pemilik dapat membalas (notifikasi lonceng; komentar ikut tercetak
  di PDF). Pengingat Senin–Jumat bila belum mengisi.
  Ekspor PDF/CSV per personel & rekap bawahan.
- 🏥 **Performa RS ← Jadwal Operasi (otomatis)** — tiap hari pukul 07.00 WIB (sesudah email pengingat, dalam satu cron `/api/cron/harian`) laporan bulanan
  Kamar Operasi (IBP) ditarik dari aplikasi Jadwal Operasi: jumlah operasi elektif, indikator
  mutu (INM penundaan operasi elektif, pembatalan, perubahan jadwal, ketepatan mulai operasi
  pertama, waktu tunggu, utilisasi) dan **rekap per KSM** (bagian "G. Kamar Operasi" di
  dashboard). Parameter otomatis tidak diinput manual. Admin/Subadmin dapat "Tarik sekarang".
  Butuh env `JADWAL_OK_URL` & `JADWAL_OK_TOKEN` (= `INTEGRASI_TOKEN` di aplikasi Jadwal Operasi).
- 🏥 **Performa RS ← Laporan Rekam Medis** — Admin/Subadmin mengunggah file Excel laporan
  bulanan Unit RM (boleh banyak `.xlsx` atau `.zip`) di `/performa/input`. File dibaca di
  browser; bila ada beberapa revisi untuk satu bulan, yang terakhir disimpan dipakai
  (pratinjau + cek konsistensi sebelum simpan). Mengisi otomatis kunjungan rawat jalan, IGD,
  pasien dirawat inap, laboratorium, radiologi, dan BOR/ALOS/TOI/BTO/GDR/NDR (bagian B;
  BTO RM per bulan disetahunkan). Sensus mingguan manual dinonaktifkan. Bagian
  **"H. Rekam Medis"**: penjamin, 10 penyakit terbanyak RJ/RI, kunjungan per poli, pasien
  per ruang & per spesialis, operasi IBP per sub-spesialis, kematian & IGD DOA/DOE.
- 📑 **Performa RS ← Laporan Dewan Pengawas (impor tahunan)** — `/performa/input` →
  "Impor Laporan Tahunan (format Dewas)": file Excel laporan RS ke Dewas (data bulanan Jan–Des)
  dibaca di browser, pratinjau + peringatan data janggal, lalu mengisi volume pelayanan, Barber-Johnson,
  bagian Rekam Medis (per poli, per KSM, operasi), INM cuci tangan/APD, IKP, persalinan, grup baru
  **I. Layanan unit & penunjang** dan **J. PPI**, riwayat RJ/RI/bedah multi-tahun (definisi Dewas), serta
  BOR–NDR tahunan. RJ disamakan dengan definisi laporan RM (tanpa IGD & Pemkes PPDS). Bulan yang
  sudah punya laporan RM tidak ditimpa; nilai yang sudah ada hanya ditimpa bila dipilih.
- 🤝 **Kerjasama** (`/kerjasama`) — daftar PKS/MoU/MoA per tipe (Pendidikan, Operasional,
  Pelayanan, Penyediaan, Penelitian, Lainnya), satu kerjasama bisa **lebih dari satu mitra**
  (tripartit/multipihak). Data: mitra, jenis, nama pimpinan & kontak PIC mitra, bidang, masa,
  periode evaluasi wajib (1/3/6/12 bulan), isi ringkas, nomor & link dokumen. Dilihat oleh
  Direktur, Wadir, Kepala SPI, Admin & unit Kerja Sama; seluruh Manajer & Koordinator bidang lain
  dapat melihat data final saja (kartu Dashboard ringkas, tanpa alarm). Input Staf Kerja Sama (termasuk usulan
  perubahan & hasil evaluasi) **diverifikasi Koordinator/Manajer Kerja Sama** sebelum final.
  Alarm evaluasi (H-14 & terlambat) dan masa akhir (H-90, H-30, berakhir) di lonceng, kartu
  Dashboard, dan **email harian** ke Manajer & Koordinator (CC Wadir pembina; tiap alarm sekali).
  Impor Excel tabulasi lama (semua sheet, baris ganda digabung) & ekspor Excel/PDF.
- 📈 **Laporan & statistik** (`/laporan`) — ringkasan status, tugas lewat tenggat,
  tingkat penyelesaian, beban kerja per personel & per bidang.

## Teknologi

- [Next.js 15](https://nextjs.org/) (App Router) — frontend + backend (route handlers)
- [Prisma](https://www.prisma.io/) + **PostgreSQL** — database
- `jose` (JWT) + `bcryptjs` — autentikasi
- CSS murni (tanpa framework)

## Menjalankan secara lokal

Prasyarat: **Node.js 18+** dan sebuah **database PostgreSQL**. Cara termudah:
buat database gratis di [Neon](https://neon.tech), salin *connection string*-nya
(tidak perlu memasang PostgreSQL di komputer).

```bash
# 1. Pasang dependensi
npm install

# 2. Siapkan environment
cp .env.example .env
# Buka .env, lalu:
#  - isi DATABASE_URL dengan connection string PostgreSQL (mis. dari Neon)
#  - isi JWT_SECRET dengan nilai acak panjang:
#      node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3. Buat tabel + data contoh (demo)
npm run setup

# 4. Jalankan
npm run dev
# buka http://localhost:3000
```

> `npm run setup` menjalankan `prisma generate`, `prisma db push`, dan seed (data demo).
> Reset database: `npm run db:reset`. Untuk produksi tanpa data demo, lihat
> bagian **Deploy online** di bawah.

## Akun demo (hasil seed)

| Peran    | Username       | Password       |
| -------- | -------------- | -------------- |
| Admin    | `admin`        | `admin123`     |
| Dokter   | `dr.andi`      | `password123`  |
| Perawat  | `ns.budi`      | `password123`  |
| Apoteker | `siti.farmasi` | `password123`  |

> Seed juga membuat satu **pendaftar contoh** (`calon.staf`) berstatus *menunggu
> verifikasi*, agar fitur verifikasi admin langsung terlihat di panel "Kelola Personel".

> **Penting:** ganti password default & `JWT_SECRET` sebelum dipakai sungguhan.

## Deploy online (Vercel + Neon)

Aplikasi ini siap di-deploy **gratis** ke **Vercel** dengan database **PostgreSQL**
dari **Neon** — **tanpa perlu mengetik perintah apa pun**. Saat deploy, Vercel
otomatis membuat tabel database & akun admin (lewat skrip `vercel-build` →
`prisma/build-db.js`). Sinkron skema & seed **hanya berjalan pada build Production**;
build Preview melewatinya agar tidak bentrok dengan build Production yang memakai
database yang sama.
Hasilnya: URL `https://....vercel.app` yang bisa dibuka dari **HP mana pun**,
HTTPS otomatis, dan data tersimpan permanen.

**Prasyarat:** kode sudah ada di branch yang akan di-deploy (mis. PR sudah
di-*merge* ke `main`).

1. **Buat database (Neon).** Daftar di [neon.tech](https://neon.tech) (login via
   GitHub) → buat project → salin **connection string**. Pakai koneksi
   **langsung/Direct** (bukan Pooled) agar pembuatan tabel saat deploy lancar.
   Bentuknya: `postgresql://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`

2. **Deploy ke Vercel.** Daftar di [vercel.com](https://vercel.com) (login via GitHub)
   → **Add New… → Project** → pilih repo ini → buka **Environment Variables**, isi:
   - `DATABASE_URL` = connection string Neon (langkah 1)
   - `JWT_SECRET` = teks acak panjang & rahasia
     (mis. hasil `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
   - *(opsional)* `ADMIN_USERNAME` & `ADMIN_PASSWORD` = login admin pilihan Anda
     (bila dikosongkan, default **admin / admin123**)

   Klik **Deploy**. Vercel otomatis: buat tabel → buat admin → build.

3. **Pakai.** Buka URL Vercel di HP → login admin → **segera ganti password admin**.
   Personel lain **mendaftar di `/daftar`**, lalu Anda **verifikasi** mereka di
   **Kelola Personel**.

> ⚡ **Region:** `vercel.json` menjalankan server di **Singapura (`sin1`)** — sama dengan
> region database Neon & dekat pengguna. Jika database Neon Anda di region lain,
> sesuaikan `regions` agar server & database berada di lokasi yang sama (beda benua
> membuat setiap query jauh lebih lambat).

> Selain Vercel, kode ini juga jalan di Railway/Render/Fly (gunakan PostgreSQL
> yang sama). Untuk mengisi data demo, jalankan `npm run db:seed` secara manual.

## Struktur proyek

```
prisma/
  schema.prisma        # model User (punya status PENDING/ACTIVE), Task, dll.
  seed.js              # data demo (admin + personel + tugas + pendaftar contoh)
  create-admin.js      # buat 1 akun admin untuk produksi (npm run db:admin)
src/
  middleware.js        # proteksi route ("/" & "/login" publik, sisanya butuh login)
  lib/
    auth.js            # hash password, JWT, sesi cookie
    prisma.js          # singleton Prisma Client
    constants.js       # konstanta & label (status, peran, prioritas)
    tasks.js           # sinkronisasi status<->progress & progress dari checklist
    activity.js        # pencatat audit log
    format.js          # helper format (tanggal, waktu relatif, inisial)
    hospitalProfile.js # KONTEN PROFIL RS (visi/misi/falsafah/milestone) - edit di sini
  app/
    page.js            # halaman awal publik (profil RS)
    login/             # halaman login
    daftar/            # halaman pendaftaran mandiri (publik)
    dashboard/         # papan tugas utama
    admin/             # kelola personel (khusus admin)
    laporan/           # statistik, audit log, ekspor CSV/PDF
    api/
      auth/            # login, logout, me, register (pendaftaran)
      tasks/           # CRUD tugas + /[id]/checklist + /[id]/comments
      users/           # kelola personel
      stats/           # agregasi laporan
      activity/        # riwayat aktivitas global
  components/          # Board, TaskCard, TaskDetailModal, Reports, dll.
```

## Catatan keamanan

- Password tidak pernah disimpan dalam bentuk teks (selalu di-hash bcrypt).
- Cookie sesi `httpOnly` + `sameSite=lax`; aktifkan HTTPS di produksi agar
  flag `secure` berlaku.
- Otorisasi diperiksa di setiap endpoint API (bukan hanya di UI).

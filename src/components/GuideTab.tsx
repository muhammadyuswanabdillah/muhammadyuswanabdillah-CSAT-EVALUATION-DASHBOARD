import React from 'react';
import {
  BookOpen,
  MessageSquare,
  BarChart3,
  FileSpreadsheet,
  FileEdit,
  Phone,
  Download,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';

const GUIDE_SECTIONS = [
  {
    num: '01',
    title: 'Alur kerja singkat',
    icon: BookOpen,
    items: [
      <>
        Upload file CSAT (Excel/CSV) lewat <strong>Upload Excel</strong> (kolom{' '}
        <strong>Ticket No</strong> wajib ada), lalu pilih <strong>Mode Gabung</strong> untuk
        menambahkan tiket baru tanpa menghapus progres lama atau <strong>Ganti Semua</strong>; Anda
        juga dapat masuk ke <strong>Tim Cloud</strong> agar dataset tim otomatis tersinkron.
      </>,
      <>
        Periksa dan rapikan nama serta nomor penerima pada menu <strong>Nama &amp; Nomor</strong>{' '}
        (aktifkan <strong>Simpan ke Master DT</strong> bila perbaikan berlaku permanen untuk kode
        distributor terkait).
      </>,
      <>
        Klaim atau bagi tugas tiket melalui <strong>Ambil / Tugaskan PIC</strong>, lalu hubungi
        distributor lewat tombol <strong>Call</strong>, <strong>Kirim WA</strong>,{' '}
        <strong>Follow-up Email</strong>, atau <strong>Reminder WA</strong> (aktifkan{' '}
        <strong>Opt-Out</strong> bila distributor menolak dihubungi lagi).
      </>,
      <>
        Perbarui status tindak lanjut, isi catatan, pantau <strong>Riwayat Aktivitas</strong> dan{' '}
        <strong>SLA</strong>, atau gunakan <strong>Eskalasi L2</strong> untuk kasus kritis.
      </>,
      <>
        Muat respons Google Form (atau cek notifikasi popup saat respons baru masuk), lalu klik{' '}
        <strong>Export Excel</strong> atau <strong>Export Audit Log</strong> untuk menyusun
        laporan dan log aktivitas tim.
      </>,
    ],
  },
  {
    num: '02',
    title: 'Tiket & Kirim WA',
    icon: MessageSquare,
    items: [
      <>
        Gunakan pencarian, <strong>Preset cepat</strong> (<em>Prioritas Rating ≤ 2</em>,{' '}
        <em>Siap Follow-up</em>, <em>Jatuh Tempo Hari Ini</em>, <em>Perlu Cek Nomor</em>,{' '}
        <em>Lewat SLA</em>, <em>Tiket Saya</em>, <em>Belum Diklaim</em>,{' '}
        <em>Dieskalasi L2</em>, dan <em>Opt-Out</em>), filter multi-rating, filter status, filter{' '}
        <strong>Agent L1</strong>, serta rentang tanggal tiket.
      </>,
      <>
        <strong>Klaim, Penugasan &amp; Bagi PIC Otomatis</strong>: pastikan nama pada lencana{' '}
        <strong>PIC Aktif</strong> sudah sesuai, klik <strong>Ambil</strong> / <strong>Lepas</strong>{' '}
        pada baris tiket, atau gunakan tombol <strong>Bagi PIC</strong> di toolbar untuk membagi
        tiket belum diklaim ke beberapa PIC secara merata otomatis dengan prioritas SLA &amp;
        rating rendah lebih dulu.
      </>,
      <>
        <strong>Scorecard Agent L1 &amp; Leaderboard Beban PIC</strong>: buka panel{' '}
        <strong>Scorecard &amp; Leaderboard PIC</strong> di atas filter untuk melihat ringkasan
        tiket per Agent L1 atau beralih ke tab <strong>Leaderboard &amp; Beban PIC</strong> guna
        memantau antrean aktif, tingkat tuntas, lewat SLA, FU terlewat, dan eskalasi tiap PIC, lalu
        klik <strong>Fokus Antrean PIC</strong>, <strong>Fokus Tugas</strong>, atau{' '}
        <strong>Export Scorecard (.xlsx)</strong> untuk mengunduh laporan 2 sheet ke Excel.
      </>,
      <>
        <strong>Aksi Massal</strong>: centang beberapa tiket sekaligus untuk mengubah status secara
        serentak, menambah/menimpa catatan massal, <strong>Tag Masalah</strong> massal (kategori +
        status perbaikan + action plan), <strong>Jadwal FU</strong> massal,{' '}
        <strong>Tugaskan PIC</strong> massal, menandai <strong>Opt-Out</strong> massal, atau
        memasukkannya ke antrean <strong>Kirim berurutan</strong>.
      </>,
      <>
        <strong>Tombol Call &amp; Catat Hasil Panggilan</strong>: klik <strong>Call</strong> untuk
        menghubungi nomor distributor lewat dialer telepon (<code>tel:</code>), lalu pilih hasil
        panggilan cepat (seperti <em>Janji Isi Form</em>, <em>Dibantu Isi Form</em>,{' '}
        <em>Selesai Dijelaskan</em>, atau <em>Tidak Diangkat</em>) guna memperbarui catatan,
        status, jadwal telepon ulang, dan riwayat aktivitas tiket sekaligus membuka form bila
        diperlukan.
      </>,
      <>
        <strong>Agenda Jadwal Follow-up &amp; Geser Jadwal Cepat</strong>: atur tanggal &amp; jam
        follow-up per tiket atau massal, lalu klik tombol <strong>Agenda FU</strong> di toolbar
        maupun banner pengingat untuk meninjau janji aktif yang dikelompokkan dalam{' '}
        <em>Terlewat</em>, <em>Hari Ini</em>, <em>Besok</em>, dan <em>Mendatang</em>, lengkap
        dengan aksi cepat <strong>Call</strong>, <strong>Reminder WA</strong>,{' '}
        <strong>+1 Jam</strong>, <strong>Besok 09:00</strong>, dan <strong>Selesai</strong>.
      </>,
      <>
        <strong>Isi Form Langsung (Pre-fill Otomatis) &amp; QR Code Form</strong>: klik{' '}
        <strong>Isi Form</strong> pada baris tiket untuk membuka Google Form terisi otomatis, atau
        klik tombol <strong>QR Code Form</strong> di modal tersebut untuk menampilkan &amp;
        mengunduh PNG QR Code siap pindai HP distributor.
      </>,
      <>
        <strong>Penanda Kasus Berulang (Repeat Case)</strong>: bila satu distributor memiliki
        lebih dari satu tiket di dataset aktif, lencana <strong>Repeat Case · Nx</strong> muncul di
        bawah nama distributor; klik untuk meninjau riwayat seluruh kasus dan filter cepat.
      </>,
      <>
        <strong>Kirim WA, Follow-up WA &amp; Reminder WA</strong>: gunakan <strong>Kirim WA</strong>{' '}
        untuk pesan awal, <strong>Follow-up WA</strong> saat melewati batas hari follow-up, dan{' '}
        <strong>Reminder WA</strong> (tepat di bawah tombol Kirim WA) untuk mengirim pesan pengingat
        evaluasi. Nomor tidak valid menonaktifkan tombol WA.
      </>,
      <>
        <strong>Follow-up Email</strong> aktif saat nomor WA bermasalah (kosong/tidak valid) dan
        email requestor tersedia. Status otomatis menjadi Dikirim dan tercatat{' '}
        <em>via Email</em>.
      </>,
      <>
        <strong>Lihat/Edit, Kirim Berurutan &amp; Balasan Cepat WA</strong>: pratinjau dan ubah
        teks pesan atau nomor sebelum dikirim, serta gunakan bar <strong>Balasan Cepat WA</strong>{' '}
        (mode <em>Sisipkan</em> atau <em>Ganti Isi</em>) di modal pratinjau untuk memasukkan
        snippet respons cepat dengan variabel tiket terisi otomatis.
      </>,
      <>
        <strong>Rekap WA Harian &amp; Mingguan Leader</strong>: klik tombol{' '}
        <strong>Rekap WA</strong> di toolbar tabel dan pilih mode <strong>Harian</strong> atau{' '}
        <strong>Mingguan (7 Hari)</strong> untuk menyusun ringkasan CSAT, perbandingan pekanan,
        Pareto root cause, lewat SLA, dan daftar prioritas siap kirim ke grup WhatsApp.
      </>,
      <>
        <strong>Eskalasi Kasus Kritis ke L2 / Supervisor &amp; Monitor L2</strong>: klik tombol{' '}
        <strong>Eskalasi L2</strong> di baris tiket untuk menyusun ringkasan kronologi otomatis
        (rating, kontak, riwayat telepon/WA, dan isi form terakhir) dan mengirimnya ke L2 DMS atau
        Supervisor, serta klik tombol <strong>Monitor L2</strong> di toolbar tabel untuk memantau
        seluruh eskalasi aktif/selesai, aging kasus (≥24 jam / ≥48 jam), salin brief pengingat,
        maupun menandai <em>L2 Selesai</em> dalam 1 klik.
      </>,
      <>
        <strong>Penanda Opt-Out (Jangan Hubungi Lagi)</strong>: aktifkan toggle{' '}
        <strong>Opt-Out</strong> di baris tiket atau via aksi massal jika distributor menolak
        dihubungi. Tiket Opt-Out otomatis menonaktifkan tombol Call/WA/Email serta dikecualikan dari
        antrean Kirim berurutan, hitungan perlu follow-up, pelanggaran SLA, dan daftar urgent Rekap
        WA.
      </>,
      <>
        <strong>Watchlist Distributor Berisiko (Watchlist DT)</strong>: klik tombol{' '}
        <strong>Watchlist DT</strong> di toolbar untuk memantau peringkat distributor dengan skor
        risiko tertinggi (<em>Kritis</em>, <em>Perhatian</em>, <em>Pantau</em>) beserta tombol
        filter tabel dan tinjauan <em>Repeat Case</em>.
      </>,
      <>
        <strong>Saran &amp; Auto-Tag Kategori Masalah + Action Plan</strong>: gunakan tombol{' '}
        <strong>Tag Masalah</strong> pada baris tiket (lengkap dengan deteksi{' '}
        <em>Saran Otomatis</em> berdasar kata kunci keluhan) maupun tombol{' '}
        <strong>Auto-Tag Masalah</strong> di toolbar untuk menandai banyak tiket rating ≤ 3★ yang
        belum di-tag dalam 1 klik, menulis <em>Action Plan</em>, dan melacak status perbaikan.
      </>,
      <>
        <strong>Notifikasi Desktop, SLA Berjenjang R1/R2 &amp; Kalender Libur Nasional</strong>:
        aktifkan tombol <strong>Notif Desktop</strong> di opsi toolbar agar browser memberi
        notifikasi desktop saat jadwal follow-up jatuh tempo atau respons Google Form baru masuk;
        atur batas SLA terpisah <strong>Rating 1★ (SLA R1)</strong> dan{' '}
        <strong>Rating 2★ (SLA R2)</strong>, aktifkan <strong>Jam kerja L1</strong>, serta tandai
        hari libur nasional agar dikecualikan dari keterlambatan SLA.
      </>,
      <>
        <strong>Tampilan Tersimpan (Saved Filter Views), Command Palette &amp; Shortcut</strong>: klik{' '}
        <strong>+ Simpan Filter Saat Ini</strong> di bawah Preset Cepat untuk menyimpan kombinasi
        filter &amp; urutan kolom sebagai tombol 1-klik, tekan{' '}
        <kbd className="rounded border border-[var(--border)] px-1 text-[11px]">Ctrl+K</kbd> untuk
        mencari tiket atau menjalankan aksi cepat dari halaman mana pun, dan tekan{' '}
        <kbd className="rounded border border-[var(--border)] px-1 text-[11px]">Ctrl+Enter</kbd> di
        modal pratinjau WA untuk mengirim &amp; lanjut antrean.
      </>,
      <>
        <strong>Urutkan, Halaman, Audit Log &amp; Mode Presentasi</strong>: klik judul kolom untuk
        mengurutkan, atur jumlah baris (10–100), unduh log aktivitas lewat{' '}
        <strong>Export Audit Log</strong>, dan gunakan <strong>Mode Presentasi</strong> (tekan{' '}
        <kbd className="rounded border border-[var(--border)] px-1 text-[11px]">Esc</kbd> untuk
        keluar) untuk tampilan ringkasan layar penuh tanpa data kontak pribadi.
      </>,
    ],
  },
  {
    num: '03',
    title: 'Grafik CSAT',
    icon: BarChart3,
    items: [
      <>
        Menampilkan sebaran rating, perbandingan Agent L1, tren mingguan, distribusi tiket per
        agent, dan per tanggal.
      </>,
      <>
        <strong>Progres Penyelesaian &amp; SLA Agent L1</strong>: merangkum jumlah tiket ditangani,
        progres tindak lanjut selesai, serta tiket yang melewati batas SLA per agent.
      </>,
      <>
        <strong>Funnel Konversi Kanal &amp; Kecepatan Tindak Lanjut</strong>: melacak tingkat
        konversi dari total tiket → dihubungi → mengisi form → selesai, perbandingan performa tiap
        kanal (<em>WA</em>, <em>Email</em>, <em>Telepon</em>), serta rata-rata kecepatan tindak
        lanjut.
      </>,
      <>
        <strong>Pareto Kategori Masalah, Topik Keluhan &amp; Alasan Rating Rendah</strong>:
        merangkum kategori akar masalah &amp; progres Action Plan (Pareto Review), topik keluhan
        terbanyak, grafik tahap bermasalah dari form respons, serta sorotan permintaan ganti agent.
      </>,
      <>
        <strong>Heatmap Jam Rawan &amp; Tren Skor Agent L1</strong>: lihat matriks kepadatan tiket
        dan jumlah rating ≤ 2★ per hari &amp; slot jam operasional L1 (08–20 WIB + Luar Jam), serta
        tabel perbandingan kenaikan/penurunan skor CSAT tiap Agent L1 terhadap periode sebelumnya.
      </>,
      <>
        <strong>Snapshot &amp; Perbandingan Bulanan</strong>: simpan snapshot metrik periode aktif
        dengan label bulan/pekan, lalu bandingkan dua periode (termasuk terhadap{' '}
        <em>Periode Aktif Saat Ini</em>) untuk melihat selisih skor CSAT, total tiket, tingkat
        penyelesaian, tiket lewat SLA, hingga 3 topik keluhan teratas.
      </>,
      <>
        Pilih <strong>periode</strong> cepat atau rentang tanggal kustom untuk memfilter seluruh
        grafik dengan perbandingan otomatis terhadap periode sebelumnya, lalu cetak via{' '}
        <strong>Laporan cetak / PDF</strong> atau <strong>Salin ringkasan</strong>.
      </>,
    ],
  },
  {
    num: '04',
    title: 'Respons Form',
    icon: FileSpreadsheet,
    items: [
      <>
        Klik <strong>Muat dari Google Sheet</strong> (atau <strong>Sheet bawaan</strong> untuk kembali
        ke sheet default tim), atur interval <strong>Auto-Sync</strong> berkala (2–10 menit atau
        Matikan, otomatis jeda saat tab browser di latar belakang), atau upload file CSV/Excel
        respons secara langsung.
      </>,
      <>
        <strong>Notifikasi &amp; Auto-Update Status Dibalas</strong>: setiap ada pengisian Google
        Form baru yang terdeteksi, popup notifikasi muncul otomatis dan tiket berstatus{' '}
        <em>Belum</em> atau <em>Dikirim</em> yang cocok dengan respons form dapat langsung berubah
        menjadi <strong>Dibalas</strong> secara otomatis (dapat diatur lewat centang{' '}
        <em>Otomatis ubah status tiket ke Dibalas</em>).
      </>,
      <>
        <strong>Pencocokan Cerdas</strong>: bila respons memiliki kolom <strong>Ticket No</strong>,
        dashboard langsung mencocokkan 1-on-1 ke nomor tiket terkait; jika tidak ada, pencocokan
        memakai kode distributor (termasuk kode di deskripsi/resolusi tiket seperti{' '}
        <code>DMS/2026/...</code>), email requestor, dan kedekatan waktu pengisian.
      </>,
      <>
        <strong>Filter tanggal &amp; Export</strong>: filter periode respons, lihat grafik tahap
        bermasalah dan detail tiap jawaban, lalu unduh hasilnya ke Excel lewat{' '}
        <strong>Export respons</strong>.
      </>,
    ],
  },
  {
    num: '05',
    title: 'Template WA & Email',
    icon: FileEdit,
    items: [
      <>
        <strong>Ganti Link Google Form ({'{link_form}'})</strong>: di bagian atas menu{' '}
        <strong>Template WA &amp; Email</strong>, tempel tautan Google Form baru lalu klik{' '}
        <strong>Simpan Link Form</strong>. Tautan baru langsung menggantikan{' '}
        <code>{'{link_form}'}</code> di seluruh pesan WA/Email, tombol <strong>Isi Form</strong>,
        serta tersinkron ke Tim Cloud.
      </>,
      <>
        Tersedia 6 kelompok template: <strong>Semua Rating (Umum)</strong>,{' '}
        <strong>Rating 1–2</strong>, <strong>Rating 3</strong>,{' '}
        <strong>Pengingat Follow-up WA</strong>, <strong>Reminder Follow-up WA</strong>, serta{' '}
        <strong>Email Follow-up</strong> (subjek dan isi terpisah).
      </>,
      <>
        Klik tombol variabel seperti <strong>{'{salam}'}</strong>, <strong>{'{nama}'}</strong>,{' '}
        <strong>{'{tiket}'}</strong>, <strong>{'{dt_code}'}</strong>, atau{' '}
        <strong>{'{link_form}'}</strong> untuk menyisipkan data secara dinamis pada posisi kursor.
      </>,
      <>
        Template <strong>Reminder Follow-up WA</strong> dipakai khusus saat menekan tombol{' '}
        <strong>Reminder WA</strong> di bawah Kirim WA pada daftar tiket.
      </>,
      <>
        Klik <strong>Simpan template</strong> untuk menyimpan perubahan (otomatis ikut tersinkron ke
        Tim Cloud jika terhubung), atau gunakan <strong>Kembalikan bawaan</strong>. Di bagian bawah
        tab ini tersedia pula panel kelola <strong>Pustaka Balasan Cepat WA</strong> untuk menambah,
        menyunting, menghapus, dan menyinkronkan snippet cepat ke Tim Cloud.
      </>,
    ],
  },
  {
    num: '06',
    title: 'Nama & Nomor Penerima',
    icon: Phone,
    items: [
      <>
        Ubah nama atau nomor telepon penerima (mendukung awalan <code>0</code>, <code>62</code>,
        maupun <code>+62</code>), centang <strong>Simpan ke Master DT</strong> bila ingin koreksi
        otomatis berlaku untuk semua tiket dengan Kode Distributor yang sama dan bertahan saat
        unggah Excel baru, lalu tekan Enter atau klik <strong>Simpan</strong>.
      </>,
      <>
        Perubahan nama dan nomor (termasuk dari <strong>Master Kontak per Kode Distributor</strong>)
        langsung dipakai oleh tombol <strong>Call</strong>, <strong>Kirim WA</strong>, dan{' '}
        <strong>Reminder WA</strong>, serta ikut tersinkron saat berkolaborasi di Tim Cloud.
      </>,
      <>
        <strong>Export &amp; Import Koreksi Massal (Excel/CSV)</strong>: unduh daftar seluruh kontak
        atau hanya baris <strong>nomor bermasalah</strong> lewat <strong>Export Kontak (.xlsx)</strong>{' '}
        / <strong>Export Bermasalah</strong> (lengkap dengan kolom <em>Sumber Nomor</em>), perbaiki
        nama &amp; nomor di Excel berdasarkan <strong>Ticket No</strong>, lalu unggah kembali lewat{' '}
        <strong>Import Koreksi (Excel/CSV)</strong> dengan opsi simpan otomatis ke Master DT.
      </>,
      <>
        <strong>Rapikan Format Nomor &amp; Cek Duplikat Lintas DT</strong>: gunakan tombol{' '}
        <strong>Rapikan Format</strong> untuk menyeragamkan semua nomor valid (08…, spasi, atau
        tanda strip) ke format standar <code>628…</code> dalam 1 klik, serta buka panel{' '}
        <strong>Cek Duplikat Lintas DT</strong> untuk mengaudit nomor yang terpakai di beberapa Kode
        Distributor berbeda.
      </>,
      <>
        Kelola daftar <strong>Master Kontak per Kode Distributor</strong> langsung dari panel khusus
        di tab ini, atau gunakan tombol <strong>Data asli</strong> / <strong>Reset Semua</strong>{' '}
        untuk mengembalikan kontak sesuai isi file sumber.
      </>,
    ],
  },
  {
    num: '07',
    title: 'Export Laporan',
    icon: Download,
    items: [
      <>
        <strong>Export Excel</strong> menghasilkan workbook berisi 3 sheet: <strong>Ringkasan</strong>{' '}
        (mengikuti periode grafik aktif), <strong>Evaluasi CSAT</strong> (lengkap dengan status,
        catatan, nomor penerima, kanal kirim, PIC penanggung jawab, eskalasi L2, kategori masalah,
        action plan, opt-out, serta jawaban form yang cocok), dan <strong>Log Aktivitas Tim</strong>.
      </>,
      <>
        <strong>Export Audit Log</strong> &amp; <strong>Export Scorecard (.xlsx)</strong>: tombol{' '}
        <strong>Export Audit Log</strong> mengunduh jejak aktivitas tim untuk audit Leader, sedangkan{' '}
        <strong>Export Scorecard (.xlsx)</strong> di panel Scorecard menghasilkan file Excel 2 sheet
        berisi evaluasi performa tiap <strong>Agent L1</strong> dan{' '}
        <strong>Leaderboard Beban PIC</strong>.
      </>,
    ],
  },
  {
    num: '08',
    title: 'Kolaborasi Tim Cloud & Google Drive',
    icon: Users,
    items: [
      <>
        <strong>Tim Cloud Real-time</strong>: klik tombol <strong>Tim Cloud</strong>, masuk dengan
        akun Google, lalu buat tim baru atau gabung memakai <strong>ID Tim</strong> dan{' '}
        <strong>Kode Gabung</strong>. Status tindak lanjut, catatan, PIC penanggung jawab, jadwal
        follow-up, eskalasi L2, opt-out, tag masalah, Master Kontak DT, aturan hari libur SLA,
        template, koreksi nomor, dan dataset tersinkron otomatis antar PIC &amp; Leader.
      </>,
      <>
        <strong>Peran Tim</strong>: <strong>Leader</strong> dapat mengelola identitas tim, kode
        gabung, peran anggota, serta mendorong dataset Excel ke cloud; <strong>PIC</strong> dapat
        memperbarui status, catatan, dan riwayat tindak lanjut secara bersama.
      </>,
      <>
        <strong>Penanganan Kuota Harian Cloud</strong>: apabila kuota tulis harian cloud habis,
        aplikasi otomatis menunda penulisan cloud hingga reset pukul <strong>15.00 WIB</strong>{' '}
        sambil tetap menyimpan perubahan di browser. Anda dapat menekan{' '}
        <strong>Coba Aktifkan Lagi</strong> pada modal Tim Cloud setelah kuota direset.
      </>,
      <>
        <strong>Sync Drive</strong>: opsi cadangan untuk menyimpan dan memuat file snapshot kerja
        secara manual melalui Google Drive pribadi.
      </>,
    ],
  },
  {
    num: '09',
    title: 'Tampilan, Layout & Banner Slide Show',
    icon: SlidersHorizontal,
    items: [
      <>
        Menu <strong>Tampilan</strong> menyediakan pilihan mode <strong>Otomatis</strong>,{' '}
        <strong>Terang</strong>, atau <strong>Gelap</strong>, 5 pilihan <strong>Aksen Warna</strong>,
        serta 3 mode layout: <strong>Sidebar Klasik</strong>, <strong>Top Nav</strong> (2 baris
        penuh tanpa scroll horizontal), dan <strong>Mode Fokus</strong>.
      </>,
      <>
        <strong>Tambah banner</strong> menambahkan gambar (maksimal 5 banner tambahan) dengan rasio
        terbaik 8:3 (misalnya 1600 × 600 px) yang otomatis dikompresi agar hemat penyimpanan.
      </>,
      <>
        Banner berganti otomatis setiap 5 detik, berhenti saat disorot atau tombol Jeda ditekan, dan
        dapat dihapus kapan saja tanpa menghapus banner utama.
      </>,
    ],
  },
  {
    num: '10',
    title: 'Log Update, Cadangan & Keamanan Data',
    icon: ShieldCheck,
    items: [
      <>
        Menu <strong>Log Update</strong> mencatat setiap tanggal rilis beserta rincian fitur baru,
        peningkatan, dan perbaikan yang ditambahkan pada dashboard.
      </>,
      <>
        <strong>Cadangkan / Pulihkan</strong> mengunduh atau mengembalikan seluruh konfigurasi,
        status, catatan, data upload, template, dan banner dalam satu file JSON lokal; gunakan{' '}
        <strong>Data bawaan</strong> untuk kembali ke dataset contoh.
      </>,
      <>
        <strong>Penyimpanan</strong> menampilkan perkiraan pemakaian penyimpanan browser beserta
        tombol pembersihan banner tambahan bila kapasitas mulai penuh.
      </>,
      <>
        File kerja dan hasil export memuat data kontak pelanggan. Bagikan hanya kepada pihak yang
        berwenang dan hindari penggunaan di perangkat publik.
      </>,
    ],
  },
];

export const GuideTab: React.FC = () => {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[var(--text)]">Panduan Penggunaan Dashboard</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Dokumentasi lengkap alur kerja operasional evaluasi CSAT L1 DMS, kolaborasi tim cloud,
            tindak lanjut pelanggan, serta keamanan data.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center self-start rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono-num text-xs font-semibold text-[var(--muted)] sm:self-center">
          {GUIDE_SECTIONS.length} Bagian Panduan
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {GUIDE_SECTIONS.map((sec) => {
          const Icon = sec.icon;
          return (
            <article
              key={sec.num}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="mb-3 flex items-center gap-3 border-b border-[var(--border)] pb-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Bagian {sec.num}
                  </span>
                  <h3 className="text-sm font-bold text-[var(--text)]">{sec.title}</h3>
                </div>
              </div>
              <ul className="space-y-2 pl-4 text-sm leading-relaxed text-[var(--text)] list-disc marker:text-[var(--accent)]">
                {sec.items.map((item, idx) => (
                  <li key={idx} className="text-[13px] text-[var(--text)]/90">
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
};

export type UpdateCategory = 'Fitur Baru' | 'Peningkatan' | 'Perbaikan';

export interface UpdateItem {
  id: string;
  category: UpdateCategory;
  area: string;
  title: string;
  description: string;
  details?: string[];
}

export interface ChangelogRelease {
  id: string;
  date: string;
  isoDate: string;
  version: string;
  summary: string;
  isLatest?: boolean;
  items: UpdateItem[];
}

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    id: '2026-12-08-v33',
    date: '08 Desember 2026',
    isoDate: '2026-12-08',
    version: 'v3.3',
    summary:
      'Peluncuran v3.3 menghadirkan Command Palette Cepat (Ctrl+K) & shortcut Ctrl+Enter kirim antrean WA, Saved Filter Views 1-klik, Heatmap Jam Rawan Tiket & Tren Naik/Turun Skor CSAT per Agent L1, pengaturan interval Auto-Sync Google Sheet respons yang hemat tab latar belakang, serta Perapian Format Nomor WA (628…) & Detektor Nomor Duplikat Lintas Distributor.',
    isLatest: true,
    items: [
      {
        id: 'upd-v33-command-palette',
        category: 'Fitur Baru',
        area: 'Navigasi & Produktivitas',
        title: 'Command Palette Cepat (Ctrl+K) & Shortcut Antrean Ctrl+Enter',
        description:
          'Menambahkan navigasi cepat lewat tombol Cari Cepat atau pintasan Ctrl+K / Cmd+K untuk berpindah antar tab, membuka modal/export favorit (Agenda FU, Monitor L2, Watchlist DT, Rekap WA, Export Scorecard/Audit Log), serta mencari tiket langsung berdasarkan nomor tiket, DT, atau agent.',
        details: [
          'Di modal Pratinjau / Antrean Kirim Berurutan WA, tekan Ctrl+Enter (atau Cmd+Enter) untuk langsung mengirim WA dan melompat ke antrean berikutnya tanpa menyentuh mouse.',
        ],
      },
      {
        id: 'upd-v33-saved-filter-views',
        category: 'Fitur Baru',
        area: 'Tiket & Kirim WA',
        title: 'Saved Filter Views (Simpan Kombinasi Filter Kustom 1-Klik)',
        description:
          'Menambahkan bar Tampilan Tersimpan tepat di bawah Preset Cepat untuk menyimpan kombinasi pencarian, multi-rating, status, agent, PIC, rentang tanggal, hingga urutan kolom menjadi tombol 1-klik.',
        details: [
          'Maksimal 12 view tersimpan otomatis di browser dan ikut tercakup dalam file cadangan JSON aplikasi.',
        ],
      },
      {
        id: 'upd-v33-heatmap-agent-trend',
        category: 'Fitur Baru',
        area: 'Grafik CSAT & Analitik',
        title: 'Heatmap Jam Rawan Tiket & Tren Naik/Turun CSAT per Agent L1',
        description:
          'Menambahkan matriks Heatmap Senin–Minggu per slot 2 jam kerja L1 (08–10 s/d 18–20 & Luar Jam) guna memetakan jam puncak tiket dan slot paling rawan rating ≤ 2★.',
        details: [
          'Dilengkapi tabel Tren Naik/Turun Skor CSAT per Agent L1 yang membandingkan rata-rata periode aktif vs periode sebelumnya (atau paruh awal vs paruh akhir) lengkap dengan selisih delta dan status Membaik / Menurun.',
        ],
      },
      {
        id: 'upd-v33-auto-poll-sheet',
        category: 'Peningkatan',
        area: 'Respons Form',
        title: 'Pengaturan Interval Auto-Sync Google Sheet & Smart Background Pause',
        description:
          'Menambahkan pilihan interval Auto-Sync di tab Respons Form (Mati, 2 Menit, 3 Menit, 5 Menit, 10 Menit) beserta jam terakhir sinkronisasi Sheet.',
        details: [
          'Sinkronisasi berkala otomatis dijeda saat tab browser berada di latar belakang agar lebih hemat kuota dan baterai.',
        ],
      },
      {
        id: 'upd-v33-phone-normalize-dup',
        category: 'Fitur Baru',
        area: 'Nama & Nomor Penerima',
        title: 'Perapian Format Nomor Massal (628…) & Detektor Duplikat Lintas DT',
        description:
          'Menambahkan tombol Rapikan Format 1-klik untuk menormalisasi seluruh nomor valid berformat 08… / spasi / tanda hubung ke standar internasional 628…, serta panel Cek Duplikat Lintas DT.',
        details: [
          'Panel Detektor Duplikat otomatis mendeteksi nomor WA yang dipakai bersama oleh dua atau lebih Kode Distributor berbeda lengkap dengan tombol Filter Nomor Ini untuk audit cepat.',
        ],
      },
    ],
  },
  {
    id: '2026-12-07-v32',
    date: '07 Desember 2026',
    isoDate: '2026-12-07',
    version: 'v3.2',
    summary:
      'Peluncuran v3.2 dengan Monitor Eskalasi L2 & Aging Terpusat, Pustaka Balasan Cepat WA Kustom tersinkron Tim Cloud, Saran & Auto-Tag Kategori Masalah 1-klik, Export Scorecard Agent L1 & Leaderboard PIC (.xlsx), serta Notifikasi Desktop Browser untuk jatuh tempo follow-up & respons baru.',
    items: [
      {
        id: 'upd-v32-escalation-monitor',
        category: 'Fitur Baru',
        area: 'Tiket & Eskalasi L2',
        title: 'Monitor Eskalasi L2 & Aging Terpusat (Monitor L2)',
        description:
          'Menghadirkan tombol Monitor L2 di toolbar tabel tiket untuk memantau seluruh kasus eskalasi L2 DMS / Supervisor dalam satu layar lengkap dengan usia eskalasi (aging ≥24 jam / ≥48 jam).',
        details: [
          'Mendukung filter status (Aktif, Selesai L2, Semua), filter PIC, pencarian cepat referensi L2/tiket, tombol Salin Brief reminder 1-klik, Detail / Edit, serta Tandai L2 Selesai / Buka Lagi langsung.',
        ],
      },
      {
        id: 'upd-v32-custom-quick-snippets',
        category: 'Fitur Baru',
        area: 'Template WA & Tim Cloud',
        title: 'Pustaka Balasan Cepat WA Kustom & Sinkronisasi Tim Cloud',
        description:
          'Menambahkan panel kelola Pustaka Balasan Cepat WA di menu Template WA & Email sehingga tim dapat menambah, menyunting, menghapus, maupun mereset snippet balasan cepat lengkap dengan dukungan variabel tiket.',
        details: [
          'Seluruh perubahan balasan cepat langsung muncul di modal pratinjau/antrean WA dan otomatis tersinkron ke Tim Cloud, Google Drive, serta file cadangan JSON.',
        ],
      },
      {
        id: 'upd-v32-auto-tag-root-cause',
        category: 'Fitur Baru',
        area: 'Tiket & Root Cause',
        title: 'Saran Otomatis & Batch Auto-Tag Kategori Masalah 1-Klik',
        description:
          'Modal Tag Masalah kini menampilkan saran kategori otomatis berbasis kata kunci keluhan CSAT Answer/Deskripsi/Resolusi, dilengkapi tombol Auto-Tag Masalah di toolbar tabel untuk menandai seluruh tiket rating ≤ 3★ yang belum di-tag sekaligus.',
      },
      {
        id: 'upd-v32-export-scorecard-xlsx',
        category: 'Fitur Baru',
        area: 'Scorecard & Export Excel',
        title: 'Export Scorecard Agent L1 & Beban Kerja PIC (.xlsx)',
        description:
          'Menambahkan tombol Export Scorecard (.xlsx) di panel Scorecard untuk mengunduh laporan Excel 2 sheet (Scorecard Agent L1 & Leaderboard PIC) berisi total tiket, rata-rata rating, progres penyelesaian, pelanggaran SLA, FU terlewat, dan eskalasi L2.',
      },
      {
        id: 'upd-v32-browser-desktop-notif',
        category: 'Fitur Baru',
        area: 'Tiket & Respons Form',
        title: 'Notifikasi Desktop Browser untuk Jatuh Tempo FU & Respons Baru',
        description:
          'Menambahkan toggle Notif Desktop di toolbar opsi tabel tiket yang mengirim notifikasi native desktop browser ketika jadwal follow-up memasuki jatuh tempo atau ada respons Google Form baru masuk.',
      },
    ],
  },
  {
    id: '2026-12-07-v31',
    date: '07 Desember 2026',
    isoDate: '2026-12-07',
    version: 'v3.1',
    summary:
      'Peluncuran v3.1 dengan Agenda Jadwal Follow-up & Geser Jadwal Cepat, Leaderboard & Beban Kerja PIC, Aksi Massal Tag Masalah & Atur Jadwal Follow-up, QR Code Google Form & Balasan Cepat WA, serta SLA Berjenjang Rating 1 vs 2 dan Rekap Mingguan (7 Hari) WA.',
    items: [
      {
        id: 'upd-v31-followup-agenda',
        category: 'Fitur Baru',
        area: 'Tiket & Jadwal Follow-up',
        title: 'Agenda Jadwal Follow-up & Geser Jadwal Cepat',
        description:
          'Menambahkan modal Agenda FU yang mengelompokkan seluruh janji follow-up aktif ke dalam Terlewat, Hari Ini, Besok, dan Mendatang dengan filter PIC serta aksi 1-klik.',
        details: [
          'Dapat dibuka langsung dari tombol Agenda FU di toolbar maupun banner peringatan jatuh tempo di atas tabel.',
          'Mendukung aksi langsung Call, Reminder WA, geser jadwal +1 Jam atau Besok 09:00, tandai Selesai, hingga hapus jadwal dengan log riwayat otomatis.',
        ],
      },
      {
        id: 'upd-v31-pic-leaderboard',
        category: 'Fitur Baru',
        area: 'Tim & Scorecard',
        title: 'Beban Kerja & Leaderboard PIC Follow-up',
        description:
          'Panel Scorecard kini memiliki switcher ke tab Leaderboard & Beban PIC untuk memantau antrean aktif, tingkat penyelesaian (%), rating ≤ 2, pelanggaran SLA, FU terlewat, dan eskalasi L2 aktif per PIC.',
        details: [
          'Menyediakan tombol Fokus Antrean PIC 1-klik untuk menyaring tabel ke tugas Belum/Dikirim milik PIC terkait maupun antrean Belum Diklaim.',
        ],
      },
      {
        id: 'upd-v31-bulk-tag-schedule',
        category: 'Fitur Baru',
        area: 'Aksi Massal Tabel',
        title: 'Tag Masalah Massal & Atur Jadwal Follow-up Massal',
        description:
          'Memperluas toolbar seleksi massal dengan panel Tag Masalah Massal (kategori akar masalah, status perbaikan, action plan opsional) dan Jadwal FU Massal (pilih waktu kustom, Besok 09:00, +2 Hari, atau hapus jadwal).',
      },
      {
        id: 'upd-v31-qr-and-quick-snippets',
        category: 'Fitur Baru',
        area: 'Google Form & Pratinjau WA',
        title: 'QR Code Google Form (PNG) & Pustaka Balasan Cepat WA',
        description:
          'Modal Isi Form kini dapat menghasilkan QR Code siap pindai dan diunduh (.png) agar distributor lebih mudah mengisi form dari HP, serta modal Lihat/Edit & Antrean WA dibekali bar Balasan Cepat WA dengan mode Sisipkan atau Ganti Isi.',
      },
      {
        id: 'upd-v31-tiered-sla-and-weekly-digest',
        category: 'Fitur Baru',
        area: 'SLA & Rekap WA Leader',
        title: 'SLA Berjenjang Rating 1 vs 2 & Rekap Mingguan (7 Hari) WA',
        description:
          'Batas SLA kini dapat diatur terpisah untuk Rating 1★ (default 8 jam) dan Rating 2★ (default 24 jam) lengkap dengan sinkronisasi cloud & aturan Firestore, serta modal Rekap WA kini mendukung switcher Harian dan Mingguan (7 Hari).',
      },
    ],
  },
  {
    id: '2026-12-07-v30',
    date: '07 Desember 2026',
    isoDate: '2026-12-07',
    version: 'v3.0',
    summary:
      'Peluncuran v3.0 dengan sinkronisasi penuh Tim Cloud v3.0, pembagian tugas PIC otomatis (Auto-Distribute), Watchlist Kesehatan Distributor, kalender libur nasional & pengingat live jatuh tempo SLA/follow-up, Funnel Konversi Kanal CSAT, serta Tagging Kategori Masalah & Action Plan (Pareto Review).',
    items: [
      {
        id: 'upd-v30-cloud-sync-and-auto-distribute',
        category: 'Fitur Baru',
        area: 'Tim Cloud & Distribusi PIC',
        title: 'Sinkronisasi Cloud Penuh & Bagi Tugas PIC Otomatis (Auto-Distribute)',
        description:
          'Memperluas sinkronisasi real-time Tim Cloud agar PIC, jadwal follow-up, eskalasi L2, opt-out, tag masalah, master kontak DT, aturan jam kerja & hari libur SLA ikut tersinkron ke seluruh tim, dilengkapi modal pembagian tugas PIC round-robin seimbang.',
        details: [
          'Tombol Bagi PIC di toolbar tabel tiket dapat membagikan antrean Belum Diklaim atau Belum & Dikirim ke beberapa PIC secara merata dengan prioritas tiket lewat SLA dan rating rendah lebih dulu.',
          'Mendukung tambah nama PIC manual atau memilih otomatis anggota ruang kerja Tim Cloud beserta preview distribusi sebelum diterapkan.',
        ],
      },
      {
        id: 'upd-v30-distributor-watchlist',
        category: 'Fitur Baru',
        area: 'Tiket & Kesehatan DT',
        title: 'Watchlist Distributor Berisiko (Distributor Health Monitor)',
        description:
          'Menilai tingkat risiko tiap distributor (Kritis, Perhatian, Pantau) secara otomatis berdasarkan pelanggaran SLA, eskalasi L2 aktif, jumlah rating ≤ 2, tunggakan belum selesai, dan kasus berulang.',
        details: [
          'Tombol Watchlist DT di toolbar tabel tiket menampilkan peringkat distributor berisiko beserta tombol Filter Tabel 1-klik dan akses langsung ke riwayat Repeat Case.',
        ],
      },
      {
        id: 'upd-v30-due-alerts-and-holidays',
        category: 'Fitur Baru',
        area: 'SLA & Pengingat Follow-up',
        title: 'Kalender Libur Nasional SLA & Notifikasi Live Jatuh Tempo Follow-up',
        description:
          'Menghadirkan tombol Libur SLA untuk mengecualikan tanggal merah/cuti bersama Indonesia (termasuk preset 2026 dan tanggal kustom) dari perhitungan jam kerja SLA, serta pemantau jatuh tempo follow-up otomatis tiap 30 detik WIB.',
        details: [
          'Lencana jumlah tiket jatuh tempo/terlewat tampil di menu navigasi Tiket & Kirim WA, disertai banner peringatan cepat di atas tabel dan notifikasi toast saat jadwal baru tiba.',
        ],
      },
      {
        id: 'upd-v30-channel-conversion-funnel',
        category: 'Fitur Baru',
        area: 'Grafik CSAT',
        title: 'Analitik Funnel Konversi Kanal & Kecepatan Tindak Lanjut',
        description:
          'Menambahkan visualisasi 4 tahap funnel CSAT (Total Tiket → Dihubungi → Mengisi Form → Selesai) beserta tabel konversi per kanal (WA, Email, Telepon, Belum Kirim) dan rata-rata waktu respons.',
      },
      {
        id: 'upd-v30-root-cause-pareto',
        category: 'Fitur Baru',
        area: 'Tiket, Grafik & Export',
        title: 'Tagging Kategori Masalah Terstruktur & Action Plan (Pareto Review)',
        description:
          'Menambahkan tombol Tag Masalah di tiap baris tiket untuk mencatat kategori akar masalah baku, rencana perbaikan (Action Plan), dan status internal (Terbuka, Dalam Perbaikan, Selesai).',
        details: [
          'Tersedia panel Pareto Review Kategori Masalah & Action Plan di tab Grafik CSAT untuk memantau 80% sumber keluhan utama dan progres perbaikannya.',
          'Kategori Masalah dan Action Plan ikut tersimpan di Tim Cloud, Google Drive, cadangan JSON, dan kolom khusus pada export Excel Evaluasi CSAT & Log Aktivitas.',
        ],
      },
    ],
  },
  {
    id: '2026-12-07-v29',
    date: '07 Desember 2026',
    isoDate: '2026-12-07',
    version: 'v2.9',
    summary:
      'Penambahan Master Kontak per Kode Distributor, klaim & penugasan PIC dengan preset Tiket Saya, eskalasi kasus kritis ke L2/Supervisor, upload Excel mode gabung (Incremental Merge), penanda Opt-Out / Jangan Hubungi Lagi, serta export Audit Trail Log Aktivitas Tim.',
    items: [
      {
        id: 'upd-master-dt-contacts',
        category: 'Fitur Baru',
        area: 'Nama & Nomor',
        title: 'Master Kontak per Kode Distributor',
        description:
          'Menyimpan perbaikan nama dan nomor penerima berdasarkan Kode Distributor agar otomatis berlaku di seluruh tiket distributor terkait dan tetap bertahan saat unggah file Excel baru.',
        details: [
          'Tersedia opsi centang Simpan ke Master DT baik saat edit kontak satuan maupun saat Import Koreksi Excel/CSV.',
          'Dilengkapi panel kelola Master Kontak per Kode Distributor di menu Nama & Nomor untuk memantau, menghapus per kode, atau mereset seluruh master.',
          'Sheet export kontak kini menambahkan kolom Sumber Nomor (Per Tiket, Master DT, atau Data Asli) agar jejak perubahan mudah diaudit.',
        ],
      },
      {
        id: 'upd-pic-claim-assignment',
        category: 'Fitur Baru',
        area: 'Tiket & Tim',
        title: 'Klaim & Penugasan PIC serta Filter Tiket Saya',
        description:
          'Memungkinkan anggota tim mengklaim tiket yang sedang ditangani atau menugaskannya ke rekan tim lain agar tidak terjadi dobel tindak lanjut.',
        details: [
          'Tersedia pengatur identitas PIC Aktif langsung di toolbar tabel tiket (otomatis memakai nama akun Tim Cloud atau nama lokal yang dapat disunting).',
          'Setiap baris tiket memiliki tombol cepat Ambil / Lepas serta pemilih PIC, ditambah kontrol Tugaskan PIC pada toolbar Aksi Massal.',
          'Menambahkan preset filter cepat Tiket Saya dan Belum Diklaim beserta pencatatan perubahan PIC ke Riwayat Aktivitas tiket.',
        ],
      },
      {
        id: 'upd-escalation-l2',
        category: 'Fitur Baru',
        area: 'Tiket & Eskalasi',
        title: 'Eskalasi Kasus Kritis ke L2 / Supervisor',
        description:
          'Menambahkan alur eskalasi kasus bermasalah (seperti keluhan berulang atau permintaan ganti agent) dengan penyusunan ringkasan kronologi otomatis siap kirim ke L2 DMS atau Supervisor.',
        details: [
          'Tombol Eskalasi L2 di setiap baris tiket membuka modal penyusunan kronologi otomatis berisi data tiket, rating, riwayat telepon/WA, dan jawaban form terakhir.',
          'Mendukung kirim ringkasan langsung via WhatsApp, Email, atau salin teks, menandai status L2 Selesai, serta menyaring kasus lewat preset Dieskalasi L2.',
        ],
      },
      {
        id: 'upd-upload-incremental-merge',
        category: 'Fitur Baru',
        area: 'Upload & Kelola Data',
        title: 'Upload Excel Mode Gabung (Incremental Merge)',
        description:
          'Saat mengunggah file Excel/CSV baru ketika dataset aktif sudah berjalan, dashboard menampilkan dialog perbandingan tiket baru, tiket duplikat/lama, dan tiket yang sudah tidak ada di file baru.',
        details: [
          'Mode Gabungkan mempertahankan seluruh status, catatan, riwayat aktivitas, jadwal follow-up, penugasan PIC, eskalasi, opt-out, dan Master DT yang sudah dikerjakan.',
          'Menyediakan opsi perbarui detail kolom tiket lama yang terbit ulang dan menempatkan tiket baru di posisi paling atas tabel, atau tetap memilih Ganti Semua bila ingin memulai dataset bersih.',
        ],
      },
      {
        id: 'upd-optout-and-audit-export',
        category: 'Fitur Baru',
        area: 'Tiket & Export Laporan',
        title: 'Penanda Opt-Out (Jangan Hubungi Lagi) & Export Audit Log Tim',
        description:
          'Melindungi distributor yang menolak dihubungi kembali sekaligus menyediakan laporan audit lengkap seluruh aktivitas operasional tim dalam format Excel.',
        details: [
          'Penanda Opt-Out (satuan maupun massal) langsung menonaktifkan tombol Call, WA, Reminder WA, Email, serta mengecualikan tiket dari antrean Kirim berurutan, hitungan perlu follow-up, SLA, dan daftar urgent Rekap Harian WA.',
          'Preset Opt-Out tersedia untuk meninjau daftar tiket yang dikecualikan atau membatalkan status opt-out bila diperlukan.',
          'Export Excel kini menyertakan sheet ke-3 Log Aktivitas Tim serta kolom PIC Penanggung Jawab, Eskalasi L2, dan Opt-Out; tersedia juga tombol Export Audit Log terpisah di tabel tiket dan menu Data.',
        ],
      },
    ],
  },
  {
    id: '2026-12-05-v28',
    date: '05 Desember 2026',
    isoDate: '2026-12-05',
    version: 'v2.8',
    summary:
      'Penambahan perhitungan SLA khusus jam kerja L1 (Senin–Sabtu 08:00–20:00 WIB), jadwal pengingat follow-up/telepon ulang, Scorecard & Fokus Tugas per Agent L1, Snapshot perbandingan bulanan, serta Import/Export massal koreksi kontak.',
    items: [
      {
        id: 'upd-sla-working-hours',
        category: 'Peningkatan',
        area: 'Tiket & SLA',
        title: 'Perhitungan SLA Khusus Jam Kerja L1 (Senin–Sabtu 08:00–20:00 WIB)',
        description:
          'Menambahkan opsi hitung SLA berdasarkan jam operasional tim L1 agar hari Minggu dan jam istirahat malam (20:00–08:00 WIB) tidak dihitung sebagai keterlambatan SLA.',
        details: [
          'Tersedia toggle Jam kerja L1 (Sen–Sab 08–20 WIB) di toolbar tabel tiket (aktif secara bawaan) yang dapat dimatikan kapan saja untuk kembali ke mode 24 jam penuh.',
          'Otomatis diterapkan seragam pada KPI tabel, lencana SLA baris, filter Lewat SLA, Scorecard Agent L1, Grafik CSAT, Modal Kasus Berulang, Modal Riwayat, dan Rekap Harian WA.',
        ],
      },
      {
        id: 'upd-followup-schedule',
        category: 'Fitur Baru',
        area: 'Tiket & Telepon',
        title: 'Jadwal Pengingat Follow-up / Telepon Ulang per Tiket',
        description:
          'Memungkinkan tim menjadwalkan tanggal & jam tindak lanjut (seperti janji telepon ulang) langsung dari kolom Status & Catatan maupun dari modal Quick Log Hasil Panggilan.',
        details: [
          'Tersedia tombol cepat Besok 09:00, +2 Hari, Hapus, dan pemilih tanggal/jam lengkap.',
          'Tiket dengan jadwal hari ini atau terlewat ditandai lencana visual khusus, masuk KPI Jatuh tempo FU, serta dapat disaring instan lewat preset Jatuh Tempo Hari Ini.',
          'Perubahan jadwal ikut tercatat di Riwayat Aktivitas tiket agar rekan Tim Cloud mengetahui progres terbaru.',
        ],
      },
      {
        id: 'upd-agent-scorecard',
        category: 'Fitur Baru',
        area: 'Tiket & Tim',
        title: 'Scorecard & Fokus Tugas per Agent L1',
        description:
          'Menambahkan panel Scorecard Agent L1 yang dapat dibuka-tutup untuk merangkum beban tiket belum selesai dan lewat SLA tiap agent.',
        details: [
          'Menampilkan peringkat agent berdasarkan jumlah tiket pending & pelanggaran SLA beserta progres penyelesaiannya.',
          'Dilengkapi tombol Fokus Tugas 1-klik untuk langsung menyaring tabel ke tiket Belum & Dikirim milik agent tertentu.',
        ],
      },
      {
        id: 'upd-monthly-snapshots',
        category: 'Fitur Baru',
        area: 'Grafik CSAT',
        title: 'Snapshot & Perbandingan Bulanan (Month-over-Month)',
        description:
          'Menambahkan fitur simpan snapshot metrik periode di tab Grafik CSAT agar tim dapat membandingkan performa antar bulan atau pekan kapan saja.',
        details: [
          'Menghitung selisih (delta) skor CSAT rata-rata, total tiket, tingkat penyelesaian, tiket rating ≤ 2, tiket lewat SLA, serta 3 topik keluhan teratas antara dua periode.',
          'Dapat membandingkan dua snapshot tersimpan maupun membandingkan snapshot lama langsung dengan Periode Aktif Saat Ini.',
        ],
      },
      {
        id: 'upd-bulk-contacts-xlsx',
        category: 'Fitur Baru',
        area: 'Nama & Nomor',
        title: 'Export & Import Massal Koreksi Kontak (Excel/CSV)',
        description:
          'Menambahkan tombol Export Kontak (.xlsx), Export Bermasalah, dan Import Koreksi (Excel/CSV) pada tab Nama & Nomor.',
        details: [
          'Ekspor hanya daftar kontak bermasalah atau seluruh kontak terfilter ke file Excel siap edit.',
          'Unggah kembali hasil perbaikan berdasarkan Ticket No untuk memperbarui banyak nama dan nomor sekaligus dalam satu kali sinkronisasi Tim Cloud.',
        ],
      },
    ],
  },
  {
    id: '2026-12-05-v27',
    date: '05 Desember 2026',
    isoDate: '2026-12-05',
    version: 'v2.7',
    summary:
      'Penambahan pengaturan ubah Link Google Form ({link_form}) di menu Template WA & Email yang terhubung ke seluruh pesan WhatsApp, Email, tombol Isi Form, serta Tim Cloud.',
    items: [
      {
        id: 'upd-custom-form-url',
        category: 'Fitur Baru',
        area: 'Template WA & Email',
        title: 'Pengaturan Ganti Link Google Form yang Dikirim ke User',
        description:
          'Menambahkan kartu khusus Link Google Form yang Dikirim ke User di menu Template WA & Email agar tim dapat mengganti URL form kapan saja tanpa mengedit kode atau tiap template satu per satu.',
        details: [
          'Tautan baru otomatis menggantikan variabel {link_form} pada pesan WA Umum, Rating 1–2, Rating 3, Pengingat Follow-up, Reminder WA, Email Follow-up, serta modal Isi Form.',
          'Tersedia tombol Tes Buka Form dan Kembalikan link bawaan, serta tersimpan di browser, cadangan JSON/Google Drive, dan sinkronisasi Tim Cloud.',
        ],
      },
    ],
  },
  {
    id: '2026-12-05-v26',
    date: '05 Desember 2026',
    isoDate: '2026-12-05',
    version: 'v2.6',
    summary:
      'Penambahan pencatatan hasil panggilan cepat setelah Call, auto-update status ke Dibalas saat form terisi, embed Google Form pre-fill, deteksi Repeat Case distributor, serta Rekap Harian siap kirim ke grup WA Leader.',
    items: [
      {
        id: 'upd-call-outcome-logger',
        category: 'Fitur Baru',
        area: 'Tiket & Telepon',
        title: 'Quick Log Hasil Panggilan Setelah Klik Call',
        description:
          'Menampilkan popup pencatatan cepat setelah tombol Call ditekan agar tim langsung memilih hasil panggilan (Janji Isi Form, Dibantu Isi Form, Selesai Dijelaskan, Tidak Diangkat, atau Nomor Tidak Aktif) beserta catatan tambahan.',
        details: [
          'Dapat langsung memperbarui status tiket dan menambahkan catatan tanpa menimpa catatan sebelumnya.',
          'Tersedia tombol Simpan & Buka Form apabila ingin memandu pengisian Google Form langsung saat menelepon.',
          'Seluruh hasil panggilan tercatat pada Riwayat Aktivitas tiket dan ikut tersinkron ke Tim Cloud.',
        ],
      },
      {
        id: 'upd-auto-mark-responded',
        category: 'Fitur Baru',
        area: 'Respons Form',
        title: 'Auto-Update Status ke Dibalas Saat Form Terisi',
        description:
          'Tiket berstatus Belum atau Dikirim yang terdeteksi cocok dengan respons Google Form otomatis berubah menjadi Dibalas tanpa menimpa tiket yang sudah Selesai.',
        details: [
          'Tersedia pengaturan on/off di tab Respons Form maupun di popup notifikasi respons baru.',
          'Setiap perubahan otomatis tetap dicatat ke riwayat aktivitas tiket dan disinkronkan ke Tim Cloud dalam satu batch hemat kuota.',
        ],
      },
      {
        id: 'upd-embed-prefill-form',
        category: 'Fitur Baru',
        area: 'Tiket & Google Form',
        title: 'Buka & Pre-fill Google Form Langsung di Dashboard',
        description:
          'Menambahkan tombol Isi Form di kolom aksi setiap tiket untuk menampilkan Google Form evaluasi langsung di dalam modal dashboard.',
        details: [
          'Kode Distributor dan Nama Distributor terisi otomatis (pre-filled) ke formulir berdasarkan data tiket terkait.',
          'Dilengkapi tombol Muat Ulang Respons dan Buka di Tab Baru sebagai alternatif bila browser memblokir embed.',
        ],
      },
      {
        id: 'upd-repeat-case-badge',
        category: 'Fitur Baru',
        area: 'Tiket & Analitik',
        title: 'Penanda Kasus Berulang per Distributor (Repeat Case)',
        description:
          'Menandai otomatis distributor yang muncul pada lebih dari satu tiket di dataset aktif dengan lencana Repeat Case · Nx.',
        details: [
          'Klik lencana Repeat Case untuk melihat ringkasan seluruh tiket distributor terkait, sebaran rating, catatan tim, hingga status respons form.',
          'Tersedia tombol filter cepat untuk menampilkan seluruh tiket distributor tersebut di tabel utama.',
        ],
      },
      {
        id: 'upd-daily-wa-digest',
        category: 'Fitur Baru',
        area: 'Pelaporan & WA',
        title: 'Ringkasan Rekap Harian Siap Kirim ke Grup WA Leader',
        description:
          'Menambahkan tombol Rekap Harian WA di toolbar tabel untuk menyusun laporan harian terformat rapi untuk WhatsApp.',
        details: [
          'Merangkum skor rata-rata CSAT, jumlah rating rendah, komposisi status, jumlah perlu follow-up, lewat SLA, topik keluhan teratas, dan daftar tiket prioritas.',
          'Teks dapat disunting langsung sebelum disalin ke clipboard atau dibuka langsung di WhatsApp.',
        ],
      },
    ],
  },
  {
    id: '2026-12-05',
    date: '05 Desember 2026',
    isoDate: '2026-12-05',
    version: 'v2.5',
    summary:
      'Integrasi sumber Google Sheet terbaru untuk menu Respons Form dengan dukungan pencocokan langsung berdasarkan Nomor Tiket dan kolom evaluasi terbaru.',
    items: [
      {
        id: 'upd-new-resp-sheet',
        category: 'Peningkatan',
        area: 'Respons Form',
        title: 'Sumber Google Sheet Respons Form Baru & Pencocokan Nomor Tiket',
        description:
          'Memperbarui sumber Google Sheet bawaan pada menu Respons Form serta mendukung pemetaan kolom format terbaru (Ticket No, Client Code, Alasan Ketidakpuasan, Harapan terhadap Agen, Pengalaman dengan Agen, dan Tahap yang Perlu Diperbaiki).',
        details: [
          'Jika baris respons memiliki kolom Ticket No, dashboard otomatis mencocokkannya langsung 1-on-1 ke nomor tiket terkait dan menampilkannya pada kolom Tiket.',
          'Menambahkan tombol cepat Sheet bawaan apabila URL Google Sheet diubah secara manual.',
          'Penyempurnaan deteksi permintaan ganti/berganti agen pada Grafik CSAT dari kolom Pengalaman dengan Agen.',
        ],
      },
    ],
  },
  {
    id: '2026-12-03',
    date: '03 Desember 2026',
    isoDate: '2026-12-03',
    version: 'v2.4',
    summary:
      'Penambahan menu Log Update, pembaruan Panduan menyeluruh, tombol Call langsung ke nomor distributor, serta penguatan stabilitas sinkronisasi Cloud.',
    items: [
      {
        id: 'upd-log-and-guide',
        category: 'Fitur Baru',
        area: 'Log Update & Panduan',
        title: 'Menu Log Update & Pembaruan Panduan',
        description:
          'Menambahkan menu khusus Log Update yang merangkum tanggal serta rincian fitur yang diperbarui, sekaligus memperbarui seluruh isi Panduan dashboard.',
        details: [
          'Tersedia pencarian kata kunci dan filter kategori (Fitur Baru, Peningkatan, Perbaikan) pada Log Update.',
          'Panduan kini mencakup seluruh fitur terbaru termasuk tombol Call, Reminder WA, Tim Cloud, notifikasi popup respons, aksi massal, dan pelacakan SLA.',
          'Menata ulang baris navigasi Top Nav dengan memindahkan penunjuk waktu ke baris atas sehingga seluruh 7 tab menu termasuk Log Update tetap sejajar satu baris rapi.',
        ],
      },
      {
        id: 'upd-call-button',
        category: 'Fitur Baru',
        area: 'Tiket & Kirim WA',
        title: 'Tombol Call ke Nomor Distributor',
        description:
          'Menambahkan tombol Call tepat di atas tombol Kirim WA / Follow-up WA untuk menghubungi nomor telepon distributor secara langsung.',
        details: [
          'Membuka dialer panggilan (tel:) memakai nomor penerima aktif termasuk nomor hasil koreksi di tab Nama & Nomor.',
          'Setiap klik Call otomatis tercatat ke riwayat aktivitas tiket tanpa mengubah status kirim WA.',
        ],
      },
      {
        id: 'upd-cloud-quota-stability',
        category: 'Perbaikan',
        area: 'Kolaborasi Tim Cloud',
        title: 'Stabilitas Sinkronisasi Cloud & Penanganan Kuota Harian',
        description:
          'Mengatasi error retry berulang saat kuota tulis harian database cloud tercapai agar aplikasi tetap lancar digunakan.',
        details: [
          'Memindahkan penulisan data tim ke jalur REST langsung untuk menghindari loop backoff di latar belakang.',
          'Menandai jeda tulis kuota secara persisten hingga reset harian pukul 15.00 WIB serta menyediakan tombol Coba Aktifkan Lagi di modal Tim Cloud.',
          'Menghapus heartbeat kehadiran otomatis saat muat halaman agar pemakaian kuota tim jauh lebih hemat.',
        ],
      },
    ],
  },
  {
    id: '2026-12-02',
    date: '02 Desember 2026',
    isoDate: '2026-12-02',
    version: 'v2.3',
    summary:
      'Penambahan Template & tombol Reminder WA, perapian layout Top Nav, peningkatan pencocokan respons form tiket internal, serta kolaborasi Tim Cloud real-time.',
    items: [
      {
        id: 'upd-reminder-wa',
        category: 'Fitur Baru',
        area: 'Template WA & Tiket',
        title: 'Template & Tombol Reminder Follow-up WA',
        description:
          'Menambahkan template khusus Reminder Follow-up WA beserta tombol Reminder WA langsung di bawah tombol Kirim WA pada tabel tiket.',
        details: [
          'Mendukung penegasan *Reminder* berformat tebal WhatsApp serta seluruh variabel data tiket dan rating CSAT.',
          'Aktivitas pengiriman reminder ikut tercatat pada log riwayat masing-masing tiket.',
        ],
      },
      {
        id: 'upd-topnav-cleanup',
        category: 'Perbaikan',
        area: 'Tampilan & Layout',
        title: 'Perapian Layout Top Nav Tanpa Scrollbar Horizontal',
        description:
          'Menata ulang header mode Top Nav menjadi dua baris terstruktur agar seluruh tombol navigasi dan kontrol cepat terlihat penuh.',
        details: [
          'Menghilangkan scrollbar horizontal pada bilah tab desktop dan merapikan tampilan konteks halaman di perangkat mobile.',
        ],
      },
      {
        id: 'upd-form-match-internal',
        category: 'Perbaikan',
        area: 'Respons Form',
        title: 'Pencocokan Respons Form untuk Tiket Kode Internal',
        description:
          'Memperbaiki pencocokan respons Google Form pada tiket yang memakai kode internal (seperti DMS/2026/11/01613) agar status form langsung terbaca Sudah Isi.',
        details: [
          'Mendeteksi kode distributor yang tercantum di dalam kolom Deskripsi, Root Cause, maupun Resolusi tiket.',
          'Menambahkan pencocokan cadangan berdasarkan alamat email requestor saat kode distributor di kolom utama berbeda.',
        ],
      },
      {
        id: 'upd-cloud-collab-and-popup',
        category: 'Fitur Baru',
        area: 'Tim Cloud & Respons Form',
        title: 'Kolaborasi Tim Multi-User Real-time & Popup Notifikasi Respons',
        description:
          'Menghadirkan sinkronisasi cloud real-time antar PIC & Leader serta popup pemberitahuan otomatis ketika ada respons Google Form baru.',
        details: [
          'Masuk memakai akun Google lalu buat atau gabung tim dengan ID Tim dan Kode Gabung tanpa perlu kirim file manual.',
          'Status tindak lanjut, catatan, riwayat aktivitas, template, dan dataset otomatis tersinkron ke seluruh anggota tim.',
          'Popup notifikasi menampilkan ringkasan respons baru beserta tombol cepat untuk membuka daftar Respons Form.',
        ],
      },
    ],
  },
  {
    id: '2026-12-01',
    date: '01 Desember 2026',
    isoDate: '2026-12-01',
    version: 'v2.2',
    summary:
      'Peluncuran aksi massal tiket, preset filter cepat, riwayat aktivitas + SLA, analisis topik keluhan di grafik, template follow-up & email terpisah, serta opsi layout.',
    items: [
      {
        id: 'upd-bulk-preset-sla',
        category: 'Fitur Baru',
        area: 'Tiket & Kirim WA',
        title: 'Aksi Massal, Preset Filter Cepat & Pelacakan SLA',
        description:
          'Mempercepat tindak lanjut banyak tiket sekaligus dan memantau ketepatan waktu penanganan tiket rating rendah.',
        details: [
          'Checkbox multi-pilih tiket untuk ubah status massal, tambah/timpa catatan massal, atau jalankan Kirim berurutan.',
          'Preset filter cepat: Prioritas Rating <= 2, Siap Follow-up, Perlu Cek Nomor, dan Lewat SLA, plus filter Agent L1 serta rentang tanggal.',
          'Modal Riwayat Aktivitas tiket mencatat setiap perubahan status, catatan, WA, Email, dan evaluasi batas jam SLA.',
        ],
      },
      {
        id: 'upd-chart-complaints',
        category: 'Fitur Baru',
        area: 'Grafik CSAT',
        title: 'Analisis Topik Keluhan & Progres Penyelesaian Agent L1',
        description:
          'Menambahkan panel analitik penyebab rating rendah, grafik tahap bermasalah dari form respons, serta tabel progres tindak lanjut per Agent L1.',
        details: [
          'Merangkum topik keluhan terbanyak dan sorotan permintaan ganti agent agar evaluasi lebih terarah.',
          'Menampilkan persentase penyelesaian dan jumlah tiket lewat SLA per masing-masing Agent L1.',
        ],
      },
      {
        id: 'upd-tpl-followup-email',
        category: 'Fitur Baru',
        area: 'Template WA & Email',
        title: 'Template Pengingat Follow-up WA & Email Terpisah',
        description:
          'Memisahkan format pesan pengingat follow-up WA dan menyediakan editor subjek serta isi email khusus untuk tiket tanpa nomor WA valid.',
      },
      {
        id: 'upd-layout-drive',
        category: 'Peningkatan',
        area: 'Tampilan & Kelola Data',
        title: 'Pilihan 3 Mode Layout Dashboard & Sync Google Drive',
        description:
          'Menambahkan opsi layout Sidebar Klasik, Top Nav, dan Mode Fokus beserta integrasi simpan/muat snapshot Google Drive.',
      },
    ],
  },
];

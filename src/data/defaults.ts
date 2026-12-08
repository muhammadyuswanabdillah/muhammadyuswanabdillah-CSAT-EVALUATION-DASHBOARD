import type {
  AccentKey,
  LayoutMode,
  QuickWaSnippet,
  RootCauseCategory,
  RootCauseInternalStatus,
  TicketRow,
  TicketStatus,
} from '../types/csat';

export const DEFAULT_DATA: TicketRow[] = [
  {
    No: '1',
    Date: '26 Nov 2026 17:23',
    'Ticket No': 'DMS/2026/11/02244',
    'Client Code': '18070907',
    'Client Name': 'PT PUTERA PUTERI GEMILANG',
    'Client Employee Email': 'claim.ccbuli@gmail.com',
    'Client Employee Phone Number': '6285718243293',
    'Request For Name': 'Della Della',
    Description:
      '18070907\nHPC\n6285717831608\n*Detail Keluhan/Permintaan : data BSHC. saat ini, terdapat perbedaan antara data stok yang ditarik melalui psycallstock dengan data yang ditarik melalui UID Distributor.\n\nmohon bantuannya untuk dilakukan pengecekan dan penyesuaian agar data stok di Psycallstock dapat sesuai dengan data yang terdapat di UID Distributor, baik untuk barang yang jumlah stoknya kurang, lebih, maupun barang yang tidak tersedia (tidak muncul dalam data).\n\nsebelumnya, kami juga sudah mencoba melakukan san entry untuk mengurangi stok barang yang berlebih dan menambahkan stok barang yang kurang. namun, proses tersebut tidak dapat dilakukan karena muncul keterangan bahwa stok tidak tersedia.\n\nmohon bantuannya untuk pengecekan lebih lanjut terkait kendala tersebut dan bagaimana solusi agar data stok di kedua sistem dapat sesuai.. mohon dibantu ????',
    'Root Cause': ': data BSHC. saat ini, terdapat perbedaan antara data stok yang ditarik melalui psycallstock',
    Resolution: 'Konfirmasi user sudah berhasil melakukan physical stock',
    Submitter: 'Rahma Nurul Zahra',
    Resolver: 'Dea Syafira',
    'CSAT Rating': '1',
    'CSAT Answer':
      'cukup kecewa akan responnya, dan juga pengetahuan terkait hal yg diminta tidak bisa memberikan solusinya. mohon diperbaiki lagi',
    'L2 Ticket': '',
    'Latest Status': '',
    'Latest Activity Date': '28 Nov 2026 13:04',
    'Closed By': 'Closed By Customer',
  },
  {
    No: '2',
    Date: '25 Nov 2026 14:29',
    'Ticket No': 'DMS/2026/11/02142',
    'Client Code': '15241211',
    'Client Name': 'PT. MIDISINDO CITRA SARI',
    'Client Employee Email': 'mcsadm342@gmail.com',
    'Client Employee Phone Number': '6281296341814',
    'Request For Name': 'Zaki Zaki',
    Description:
      'SETELAH PERUBAHAN VOUCHER VALUE MASIH BELUM BISA MEMOTONG INVOICE\n*Nama Lengkap : Zaki Arif Rahman\n*Alamat Email : mcsadm342@gmail.com\n*Nomor WA/Telepon : 081229604236\n*Nama Distributor (PT/CV) : PT. MIDISINDO CITRA SARI\n*Kode Distributor/Kode Customer : 15241211\n\n*Kategori (GT/IC/UFS/MT/LMT) : UFS\n*Lokasi : CENTRAL\n*Detail Keluhan/Permintaan :  Setelah perubahan voucher value, lalu dicoba untuk cetak invoice namun tetap saja e-voucher tidak memotong pada invoice, berikut saya lampirkan bukti invoice terbaru yang tidak memotong e-vouchernya dan mohon dibantu untuk solusinya dalam masalah ini',
    'Root Cause':
      'SETELAH PERUBAHAN VOUCHER VALUE MASIH BELUM BISA MEMOTONG INVOICE\n*Nama Lengkap : Zaki Arif Rahman\n*Alamat Email : mcsadm342@gmail.com\n*Nomor WA/Telepon : 081229604236\n*Nama Distributor (PT/CV) : PT. MIDISINDO CITRA SARI\n*Kode Distributor/Kode Customer : 15241211\n\n*Kategori (GT/IC/UFS/MT/LMT) : UFS\n*Lokasi : CENTRAL\n*Detail Keluhan/Permintaan :  Setelah perubahan voucher value, lalu dicoba untuk cetak invoice namun tetap saja e-voucher tidak memotong pada invoice, berikut saya lampirkan bukti invoice terbaru yang tidak memotong e-vouchernya dan mohon dibantu untuk solusinya dalam masalah ini',
    Resolution: 'User Clarificatiion untuk melakukan order ulang',
    Submitter: 'Intan Any',
    Resolver: 'Benyamin Napitupulu',
    'CSAT Rating': '2',
    'CSAT Answer': 'permasalahan masih belum selesai, dan solusi yang diberikan abu abu ',
    'L2 Ticket': '',
    'Latest Status': '',
    'Latest Activity Date': '26 Nov 2026 17:00',
    'Closed By': 'Closed By System',
  },
  {
    No: '3',
    Date: '24 Nov 2026 17:08',
    'Ticket No': 'DMS/2026/11/02099',
    'Client Code': '18060779',
    'Client Name': 'PT ALAMUIMAS DISTRIBUSI INDONESIA - CIBADAK',
    'Client Employee Email': 'cibadak.edp@alamuimas.co.id',
    'Client Employee Phone Number': '6283818480925',
    'Request For Name': 'Ido Widadi',
    Description: '18060779\n MOHON DI BANTU PERHITUNGAN PERSENTASE SENT TO LOCUS DT 18060779 DARI TANGGAL 01-23 NOPEMBER 2026',
    'Root Cause': ' MOHON DI BANTU PERHITUNGAN PERSENTASE SENT TO LOCUS DT 18060779 DARI TANGGAL 01-23 NOPEMBER 2026',
    Resolution:
      '1. MOHON DI BANTU PERHITUNGAN PERSENTASE SENT TO LOCUS DT 18060779 DARI TANGGAL 01-23 NOPEMBER 2026\n2.Perihal Request Perhitungan Presentase Sent to Locus dari tanggal 01 - 23 November 2026, karena hal ini berkaitan dengan KPI silahkan AASM kordinasikan dengan Team Project Locus dan Bisnis Locus\nterlampir email Project Locus dan Bisnis Locus\n\nrizky.yuwansyah@unilever.com\nanton.karunia@unilever.com\n3. Resolved',
    Submitter: 'Ika Pujiastuti',
    Resolver: 'Wisnu Rachman',
    'CSAT Rating': '2',
    'CSAT Answer': 'saya belum mendapatkan jawaban datanya, ',
    'L2 Ticket': '',
    'Latest Status': '',
    'Latest Activity Date': '25 Nov 2026 19:00',
    'Closed By': 'Closed By System',
  },
  {
    No: '4',
    Date: '18 Nov 2026 09:43',
    'Ticket No': 'DMS/2026/11/01613',
    'Client Code': '15000432',
    'Client Name': 'PT UNILEVER INDONESIA, TBK',
    'Client Employee Email': 'martinus-koster.damanik@unilever.com',
    'Client Employee Phone Number': '628115841752',
    'Request For Name': 'martinus koster damanik',
    Description:
      'UCube masih belum solve\nMohon dibantu, agar tidak berlarut-larut, karena sudah 2 minggu.\n\nTerima kasih supportnya ya\n\nMohon dibantu yang untuk CV. Adi Lanang ini juga ya, untuk Case:\n\nAdi Lanang à Merupakan salesman Split jadi digabung à Di distributor yang lain meskipun split tetap jualannya tampil split à jadi apa yang harus dilakukan? Mbak Ria @CV Adi Lanang setelah guidance dari DMS dijalankan ya.',
    'Root Cause':
      'UCube masih belum solve\nMohon dibantu, agar tidak berlarut-larut, karena sudah 2 minggu.\n\nTerima kasih supportnya ya\n\nMohon dibantu yang untuk CV. Adi Lanang ini juga ya, untuk Case:\n\nAdi Lanang à Merupakan salesman Split jadi digabung à Di distributor yang lain meskipun split tetap jualannya tampil split à jadi apa yang harus dilakukan? Mbak Ria @CV Adi Lanang setelah guidance dari DMS dijalankan ya.',
    Resolution:
      'Distributor K33 Sukoharjo (18082967-PT K33 DISTRIBUSI SKH) ? Tidak muncul UCube nya.\n\n    Berikut Update di UCube untuk saat ini\n\n    \n\n    \n\n    \n\n3. Distributor Adi Lanang Klaten Timur (18068109-CV ADI LANANG) ? DSR tidak muncul di UCube: Muh. Anwar (14), dan Indra Saputra (12)\n\n    Berikut Update di UCube, untuk DSR 12 dan 14 sudah tersedia di Ucube',
    Submitter: 'Ika Pujiastuti',
    Resolver: 'Muh Fadli Haeqal',
    'CSAT Rating': '2',
    'CSAT Answer': 'Sudah masuk 4 minggu masalah tidak selesai',
    'L2 Ticket': '',
    'Latest Status': '',
    'Latest Activity Date': '20 Nov 2026 09:00',
    'Closed By': 'Closed By System',
  },
  {
    No: '5',
    Date: '17 Nov 2026 13:58',
    'Ticket No': 'DMS/2026/11/01553',
    'Client Code': '93517001',
    'Client Name': 'PT PINTU TIGA RAHARJA',
    'Client Employee Email': 'novianti.p3r@gmail.com',
    'Client Employee Phone Number': '08986813860',
    'Request For Name': 'Moch Indra Wijaya',
    Description:
      'HPC 93517001\n TIDAK BISA MASUK MENU SALESMAN ALLOCATION VIA EXCEL UNTUK MENONAKTIFKAN FREE GOOD ( BARANG TIDAK CUKUP )\nError Code:OLEDB_0 Amount Limit Exceed',
    'Root Cause':
      'HPC 93517001\n TIDAK BISA MASUK MENU SALESMAN ALLOCATION VIA EXCEL UNTUK MENONAKTIFKAN FREE GOOD ( BARANG TIDAK CUKUP )\nError Code:OLEDB_0 Amount Limit Exceed',
    Resolution:
      '1. Short Description : HPC 93517001\n TIDAK BISA MASUK MENU SALESMAN ALLOCATION VIA EXCEL UNTUK MENONAKTIFKAN FREE GOOD ( BARANG TIDAK CUKUP )\nError Code:OLEDB_0 Amount Limit Exceed\n2. Action Takes : \n-edukasi user\n-informasikan ke DT ,solved konfirmasi user \n3. Status : Solved (Permantly)',
    Submitter: 'Ika Pujiastuti',
    Resolver: 'Sera Eviana',
    'CSAT Rating': '1',
    'CSAT Answer': 'hadeuh',
    'L2 Ticket': '-',
    'Latest Status': '',
    'Latest Activity Date': '17 Nov 2026 15:05',
    'Closed By': 'Closed By Customer',
  },
  {
    No: '6',
    Date: '16 Nov 2026 09:46',
    'Ticket No': 'DMS/2026/11/01340',
    'Client Code': '15628916',
    'Client Name': 'PT SINARMAS DISTRIBUSI NUSANTARA GT',
    'Client Employee Email': 'adminsales.ulipulogadung@sdn.id',
    'Client Employee Phone Number': '6289520312664',
    'Request For Name': 'Henry Hermawan',
    Description:
      'HPC 15628916\nada 3  Shipment belum bisa di GR , shipment  4520463787 , nomor DO 2055510376 , shipment 4520479447, 4520477159\nMohon bantuan nya stock barang GR di perlukan untuk memenuhi kebutuhan omset cabang ,',
    'Root Cause': 'ada attribute Bank ID di SAPnya yg incorrect, jadi sending dari SAPnya gagal sejak tgl 13 Nov\n',
    Resolution: '\ndilakukan meeting lead team ke bridge call ke tim fulcrum SAP, BTP, dan Fulcrum\n',
    Submitter: 'Ika Pujiastuti',
    Resolver: 'Izzuddin Khaidirnegoro',
    'CSAT Rating': '1',
    'CSAT Answer':
      'dari hari jumat tidak bisa input inbound sampai senin malam baru bisa, banyak orderan yang tercancel dikarenakan stocknya kosong, padahal inbound sudah dibongkar, dan barang nya sudah masuk dt, tapi tidak bisa dijual, dikarenakan di system snd tidak ada, mohon agar kedepannya jika ada case seperti ini lagi tolong direspon di emailnya, jangan didiemin, karena admin juga diteriakin orang banyak, disangka adminnya tidak followup, terima kasih\nThnks & regards',
    'L2 Ticket': '',
    'Latest Status': '',
    'Latest Activity Date': '18 Nov 2026 09:00',
    'Closed By': 'Closed By System',
  },
  {
    No: '7',
    Date: '02 Nov 2026 08:53',
    'Ticket No': 'DMS/2026/11/00021',
    'Client Code': '18011149',
    'Client Name': 'PT SINARMAS DISTRIBUSI NUSANTARA BKL',
    'Client Employee Email': 'shafira.amanda@sdn.id',
    'Client Employee Phone Number': '6281216602823',
    'Request For Name': 'Shafira Amanda',
    Description:
      '[External] - URGENT\n18011149\n*Nama Driver : Nadi\n* ID : NQ4\n*Password : (lupa)\nHPC\n*Detail Keluhan/Permintaan :  : Tidak muncul tasks di device driver padahal sudah despatch di locus web dan lupa password dan id.',
    'Root Cause':
      '[External] - URGENT\n18011149\n*Nama Driver : Nadi\n* ID : NQ4\n*Password : (lupa)\nHPC\n*Detail Keluhan/Permintaan :  : Tidak muncul tasks di device driver padahal sudah despatch di locus web dan lupa password dan id.',
    Resolution: 'Confirm User issue has been solved',
    Submitter: 'Rahma Nurul Zahra',
    Resolver: 'Benyamin Napitupulu',
    'CSAT Rating': '1',
    'CSAT Answer': 'tidak tanggap',
    'L2 Ticket': '',
    'Latest Status': '',
    'Latest Activity Date': '03 Nov 2026 10:00',
    'Closed By': 'Closed By System',
  },
];

export const DEFAULT_SOURCE = 'CSAT_RATING_NOVEMBER-30112026.xls';
export const FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSf9zKoDr8Z3SnoHGF--KDrEdZg8_cL99uipSMck5TAGmdqA8g/viewform';

export function normalizeFormUrl(url?: string | null): string {
  const trimmed = String(url || '').trim();
  if (!trimmed) return FORM_URL;
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function isValidFormUrl(url: string): boolean {
  const normalized = normalizeFormUrl(url);
  try {
    const parsed = new URL(normalized);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export const RESP_DEFAULT_URL =
  'https://docs.google.com/spreadsheets/d/1qQW3notyQHU5wVOIHISgI0ulyg9fE_hs41WXTBw0kIA/edit?gid=1843850537#gid=1843850537';
export const LEGACY_RESP_SHEET_ID = '1K-IG8MONZP36t9UYakQQFBc2Nz8T8DjqydSgThem89g';

export function normalizeRespSheetUrl(url?: string | null): string {
  const trimmed = String(url || '').trim();
  if (!trimmed || trimmed.includes(LEGACY_RESP_SHEET_ID)) {
    return RESP_DEFAULT_URL;
  }
  return trimmed;
}

export const DEFAULT_BANNER_SRC = '/assets/default-banner.jpg';
export const MAX_BANNER = 5;

export const STATUSES: TicketStatus[] = ['Belum', 'Dikirim', 'Dibalas', 'Selesai'];

export const STORAGE_KEYS = {
  SENT: 'csat_wa_sent_v1',
  STATUS: 'csat_wa_status_v1',
  NOTE: 'csat_wa_note_v1',
  DATA: 'csat_wa_data_v1',
  TPL: 'csat_wa_template_v1',
  TPL_R: 'csat_wa_template_rating_v1',
  TPL_FU: 'csat_wa_template_followup_v1',
  TPL_REMINDER: 'csat_wa_template_reminder_v1',
  TPL_EMAIL_SUBJ: 'csat_wa_template_email_subject_v1',
  TPL_EMAIL_BODY: 'csat_wa_template_email_body_v1',
  VIA: 'csat_wa_via_v1',
  PHONE: 'csat_wa_phone_v1',
  NAME: 'csat_wa_name_v1',
  THEME: 'csat_wa_theme_v1',
  FORM_URL: 'csat_wa_form_url_v1',
  RESP_URL: 'csat_wa_resp_url_v1',
  TARGET: 'csat_wa_target_v1',
  BANNER: 'csat_wa_banner_v1',
  GITHUB_BANNERS: 'csat_wa_github_banners_v1',
  FU_DAYS: 'csat_fu_days',
  SLA_HOURS: 'csat_sla_hours',
  SLA_R1_HOURS: 'csat_sla_rating1_hours_v1',
  SLA_WORK_HOURS: 'csat_sla_work_hours_v1',
  SLA_HOLIDAYS: 'csat_sla_holidays_v1',
  FU_SCHEDULE: 'csat_fu_schedule_v1',
  SNAPSHOTS: 'csat_period_snapshots_v1',
  CLIENT_CONTACTS: 'csat_client_contacts_v1',
  ASSIGNEE: 'csat_ticket_assignee_v1',
  PIC_NAME: 'csat_local_pic_name_v1',
  ESCALATIONS: 'csat_escalations_v1',
  OPTOUTS: 'csat_optouts_v1',
  ROOT_CAUSES: 'csat_root_causes_v1',
  HISTORY: 'csat_wa_history_v1',
  SEEN_RESP: 'csat_wa_seen_resp_v1',
  AUTO_MARK_RESP: 'csat_auto_mark_responded_v1',
  QUICK_SNIPPETS: 'csat_quick_wa_snippets_v1',
  BROWSER_NOTIF: 'csat_browser_notif_v1',
  RESP_POLL_INTERVAL: 'csat_resp_poll_sec_v1',
  SAVED_FILTER_VIEWS: 'csat_saved_filter_views_v1',
  PAGE_SIZE: 'csat_page_size',
} as const;

export const STORE_LABELS: Record<string, string> = {
  csat_wa_data_v1: 'Data tiket (upload)',
  csat_wa_banner_v1: 'Banner tambahan',
  csat_wa_github_banners_v1: 'Banner GitHub slideshow',
  csat_wa_status_v1: 'Status tiket',
  csat_wa_note_v1: 'Catatan',
  csat_wa_sent_v1: 'Waktu kirim',
  csat_wa_template_v1: 'Template WA',
  csat_wa_template_rating_v1: 'Template per rating',
  csat_wa_template_followup_v1: 'Template pengingat follow-up',
  csat_wa_template_reminder_v1: 'Template reminder follow-up WA',
  csat_wa_template_email_subject_v1: 'Subjek template email',
  csat_wa_template_email_body_v1: 'Isi template email',
  csat_wa_phone_v1: 'Nomor diubah',
  csat_wa_name_v1: 'Nama diubah',
  csat_client_contacts_v1: 'Master kontak per Kode Distributor',
  csat_ticket_assignee_v1: 'Penugasan PIC tiket',
  csat_local_pic_name_v1: 'Nama PIC aktif lokal',
  csat_escalations_v1: 'Eskalasi kasus ke L2 / Supervisor',
  csat_optouts_v1: 'Penanda Opt-Out / Jangan Hubungi',
  csat_root_causes_v1: 'Tagging Root Cause & Action Plan',
  csat_wa_theme_v1: 'Tema',
  csat_wa_form_url_v1: 'Link Google Form CSAT',
  csat_wa_resp_url_v1: 'Link respons form',
  csat_wa_target_v1: 'Target CSAT',
  csat_fu_days: 'Batas follow-up',
  csat_sla_hours: 'Batas SLA (jam)',
  csat_sla_rating1_hours_v1: 'Batas SLA khusus Rating 1 (jam)',
  csat_sla_work_hours_v1: 'SLA hanya hitung jam kerja L1',
  csat_sla_holidays_v1: 'Daftar tanggal libur nasional SLA',
  csat_fu_schedule_v1: 'Jadwal follow-up & telepon ulang',
  csat_period_snapshots_v1: 'Snapshot perbandingan bulanan',
  csat_wa_history_v1: 'Riwayat aktivitas tiket',
  csat_wa_seen_resp_v1: 'Notifikasi respons form terbaca',
  csat_auto_mark_responded_v1: 'Auto-ubah status saat form terisi',
  csat_quick_wa_snippets_v1: 'Pustaka balasan cepat WA kustom',
  csat_browser_notif_v1: 'Notifikasi desktop browser',
  csat_resp_poll_sec_v1: 'Interval auto-sync Google Sheet respons',
  csat_saved_filter_views_v1: 'Tampilan filter tersimpan',
  csat_page_size: 'Jumlah per halaman',
};

export const ROOT_CAUSE_CATEGORIES: RootCauseCategory[] = [
  'Respon Lambat',
  'Solusi Kurang Tepat',
  'Bug / Error DMS',
  'Komunikasi Agen',
  'Salah Paham Prosedur',
  'Masalah Data / Sinkronisasi',
  'Lainnya',
];

export const ROOT_CAUSE_INTERNAL_STATUSES: RootCauseInternalStatus[] = [
  'Terbuka',
  'Dalam Perbaikan',
  'Selesai',
];

export const DEFAULT_SLA_HOLIDAY_PRESETS_2026: Array<{ date: string; label: string }> = [
  { date: '2026-01-01', label: 'Tahun Baru Masehi' },
  { date: '2026-01-16', label: 'Isra Mikraj Nabi Muhammad SAW' },
  { date: '2026-02-17', label: 'Tahun Baru Imlek 2577' },
  { date: '2026-03-19', label: 'Hari Suci Nyepi' },
  { date: '2026-03-20', label: 'Idul Fitri 1447 H (Hari 1)' },
  { date: '2026-03-21', label: 'Idul Fitri 1447 H (Hari 2)' },
  { date: '2026-04-03', label: 'Wafat Yesus Kristus' },
  { date: '2026-05-01', label: 'Hari Buruh Internasional' },
  { date: '2026-05-14', label: 'Kenaikan Yesus Kristus' },
  { date: '2026-05-27', label: 'Idul Adha 1447 H' },
  { date: '2026-05-31', label: 'Hari Raya Waisak 2570 BE' },
  { date: '2026-06-01', label: 'Hari Lahir Pancasila' },
  { date: '2026-06-16', label: 'Tahun Baru Islam 1448 H' },
  { date: '2026-08-17', label: 'Hari Kemerdekaan RI' },
  { date: '2026-08-25', label: 'Maulid Nabi Muhammad SAW' },
  { date: '2026-12-25', label: 'Hari Raya Natal' },
];

export const GROUP_LABELS = {
  all: 'Umum',
  low: 'Rating 1–2',
  mid: 'Rating 3',
  followup: 'Pengingat Follow-up',
  reminder: 'Reminder Follow-up WA',
  email: 'Email Follow-up',
} as const;

export const TEMPLATE_VARS = [
  'salam',
  'nama',
  'tiket',
  'dt_code',
  'dt_name',
  'tanggal',
  'case',
  'agent',
  'email',
  'hp',
  'rating',
  'jawaban',
  'link_form',
  'kirim_terakhir',
  'umur_hari',
] as const;

export const DEFAULT_TEMPLATE = `Selamat {salam}, Ka {nama}.

Mohon izin mengganggu waktunya. Perkenalkan, saya Yuswan dari L1 DMS Unilever.

Kami bermaksud melakukan konfirmasi dan evaluasi terkait pelayanan Agent L1 DMS dalam proses penanganan case pada ticket {tiket} dengan detail berikut :

DT CODE - DT NAME : {dt_code}-{dt_name}
Nomor Ticket : {tiket}
Tanggal Ticket : {tanggal}
Case : {case}
Agent L1 : {agent}

Data Requestor :
Nama : {nama}
Email : {email}
No. HP : {hp}

CSAT Rating : {rating}
CSAT Answer : {jawaban}

Sehubungan dengan hal tersebut, kami mohon kesediaan Ka {nama} untuk meluangkan waktu sejenak mengisi form berikut sebagai bagian dari proses evaluasi dan peningkatan kualitas pelayanan L1 DMS:

{link_form}

Mohon kiranya form tersebut dapat diisi berdasarkan pengalaman Ka {nama} selama proses penanganan ticket.

Masukan yang diberikan sangat berarti bagi kami sebagai bahan evaluasi untuk meningkatkan kualitas pelayanan dan dukungan L1 DMS ke depannya.

Atas waktu, perhatian, dan kesediaan Ka {nama} untuk memberikan feedback, kami ucapkan terima kasih.

Best Regards,
Muhammad Yuswan Abdillah
L1 DMS Support
WA Business : +62 8111 997 2833 (Chat Only)
Email : dms-servicedesk.indonesia@Unilever.com
Working Days : Senin - Sabtu | 08:00 - 20:00 WIB`;

export const DEFAULT_FOLLOWUP_TEMPLATE = `Selamat {salam}, Ka {nama}.

Mohon izin mengingatkan kembali terkait konfirmasi evaluasi pelayanan L1 DMS untuk ticket {tiket} ({dt_code}-{dt_name}) yang sebelumnya kami kirimkan pada {kirim_terakhir}.

Apabila Ka {nama} berkenan dan memiliki waktu luang, mohon bantuannya untuk melengkapi form evaluasi singkat melalui tautan berikut:

{link_form}

Feedback dari Ka {nama} sangat membantu kami meningkatkan kualitas penanganan dan layanan tim L1 DMS ke depannya.

Terima kasih atas perhatian dan kerja samanya, Ka {nama}.

Best Regards,
Muhammad Yuswan Abdillah
L1 DMS Support`;

export const DEFAULT_REMINDER_TEMPLATE = `Selamat {salam}, Ka {nama}.

Mohon izin mengganggu waktunya.
Mohon izin *Reminder* ka {nama}

Kami bermaksud melakukan konfirmasi dan evaluasi terkait pelayanan Agent L1 DMS dalam proses penanganan case pada ticket {tiket} dengan detail berikut :

DT CODE - DT NAME : {dt_code}-{dt_name}
Nomor Ticket : {tiket}
Tanggal Ticket : {tanggal}
Case : {case}
Agent L1 : {agent}

Data Requestor :
Nama : {nama}
Email : {email}
No. HP : {hp}

CSAT Rating : {rating}
CSAT Answer : {jawaban}

Sehubungan dengan hal tersebut, kami mohon kesediaan Ka {nama} untuk meluangkan waktu sejenak mengisi form berikut sebagai bagian dari proses evaluasi dan peningkatan kualitas pelayanan L1 DMS:

{link_form}

Mohon kiranya form tersebut dapat diisi berdasarkan pengalaman Ka {nama} selama proses penanganan ticket.

Masukan yang diberikan sangat berarti bagi kami sebagai bahan evaluasi untuk meningkatkan kualitas pelayanan dan dukungan L1 DMS ke depannya.

Atas waktu, perhatian, dan kesediaan Ka {nama} untuk memberikan feedback, kami ucapkan terima kasih.

Best Regards,
Muhammad Yuswan Abdillah
L1 DMS Support
WA Business : +62 8111 997 2833 (Chat Only)
Email : dms-servicedesk.indonesia@Unilever.com
Working Days : Senin - Sabtu | 08:00 - 20:00 WIB`;

export const DEFAULT_EMAIL_SUBJECT = `Follow-up Evaluasi CSAT Ticket {tiket} ({dt_code} - {dt_name})`;

export const DEFAULT_EMAIL_BODY = `Selamat {salam}, Bapak/Ibu {nama}.

Perkenalkan, saya Yuswan dari tim L1 DMS Support Unilever.

Kami bermaksud melakukan konfirmasi dan evaluasi terkait pelayanan penanganan ticket berikut:

- Nomor Ticket : {tiket}
- Tanggal Ticket : {tanggal}
- DT Code / Name : {dt_code} - {dt_name}
- Agent L1 : {agent}
- Case : {case}
- CSAT Rating : {rating} ({jawaban})

Mohon kesediaan Bapak/Ibu {nama} untuk meluangkan waktu sejenak mengisi form evaluasi singkat melalui tautan berikut:

{link_form}

Masukan Bapak/Ibu sangat berarti bagi kami sebagai bahan evaluasi dan peningkatan kualitas layanan L1 DMS Support.

Terima kasih atas perhatian dan kerja samanya.

Best Regards,
Muhammad Yuswan Abdillah
L1 DMS Support
WA Business : +62 8111 997 2833 (Chat Only)
Email : dms-servicedesk.indonesia@Unilever.com
Working Days : Senin - Sabtu | 08:00 - 20:00 WIB`;

export const ACCENT_OPTIONS: { key: AccentKey; label: string; color: string }[] = [
  { key: 'wa', label: 'Hijau WA', color: '#0f766e' },
  { key: 'biru', label: 'Biru Korporat', color: '#1d6fd6' },
  { key: 'ungu', label: 'Ungu', color: '#7c3aed' },
  { key: 'oranye', label: 'Oranye', color: '#d9680f' },
  { key: 'merah', label: 'Merah Crimson', color: '#c9304f' },
];

export const LAYOUT_OPTIONS: { key: LayoutMode; label: string; desc: string }[] = [
  { key: 'sidebar', label: 'Klasik', desc: 'Sidebar kiri penuh seperti tampilan awal' },
  { key: 'topnav', label: 'Top Nav', desc: 'Menu atas horizontal & tabel lebih lebar' },
  { key: 'compact', label: 'Fokus', desc: 'Rail ikon ramping & baris lebih ringkas' },
];

export const DEFAULT_SLA_RATING1_HOURS = 8;

export const QUICK_WA_SNIPPETS: QuickWaSnippet[] = [
  {
    id: 'apology',
    label: 'Maaf Gangguan Sistem',
    text: 'Mohon maaf atas ketidaknyamanan terkait kendala pada tiket {tiket} ({dt_name}). Masukan dari Ka {nama} sudah kami teruskan untuk perbaikan agar respons ke depannya jauh lebih cepat.',
  },
  {
    id: 'confirm',
    label: 'Konfirmasi Tindak Lanjut',
    text: 'Halo Ka {nama}, kami ingin memastikan kembali apakah kendala pada tiket {tiket} saat ini sudah teratasi dengan baik atau masih ada hal yang perlu kami bantu?',
  },
  {
    id: 'guide_form',
    label: 'Panduan Isi Form',
    text: 'Untuk melengkapi evaluasi layanan L1 DMS (< 1 menit), Ka {nama} dapat mengisi formulir resmi melalui tautan berikut:\n{link_form}',
  },
  {
    id: 'praise',
    label: 'Apresiasi Rating Positif',
    text: 'Terima kasih banyak Ka {nama} atas kepercayaan dan apresiasi positif terhadap pelayanan tim L1 DMS pada tiket {tiket}.',
  },
  {
    id: 'closing',
    label: 'Penutup Kasus Selesai',
    text: 'Baik Ka {nama}, terima kasih atas waktu dan masukannya. Evaluasi tiket {tiket} kami catat selesai ditindaklanjuti. Jangan ragu menghubungi kami kembali bila ada kendala baru.',
  },
];


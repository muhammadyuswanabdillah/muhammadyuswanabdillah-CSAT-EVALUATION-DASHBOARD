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
  Image as ImageIcon,
} from 'lucide-react';

const GUIDE_SECTIONS = [
  {
    num: '01',
    title: 'Alur kerja singkat',
    icon: BookOpen,
    items: [
      <>
        Upload file CSAT (Excel/CSV) lewat <strong>Upload Excel</strong>. Kolom{' '}
        <strong>Ticket No</strong> wajib ada.
      </>,
      <>Cek nama dan nomor penerima pada menu Nama &amp; Nomor Penerima.</>,
      <>
        Klik <strong>Kirim WA</strong>, lalu tekan kirim di WhatsApp.
      </>,
      <>Ubah status dan isi catatan sesuai perkembangan tindak lanjut.</>,
      <>
        Muat respons form dari Google Sheet atau file lokal, lalu <strong>Export Excel</strong> untuk
        laporan.
      </>,
    ],
  },
  {
    num: '02',
    title: 'Tiket & Kirim WA',
    icon: MessageSquare,
    items: [
      <>
        Gunakan pencarian serta filter rating dan status berbasis daftar centang: pilih satu atau
        beberapa rating sekaligus. Tombol <strong>Rating ≤ 2</strong> memilih rating 1 dan 2,{' '}
        <strong>Hapus pilihan</strong> kembali ke semua rating. Filter status menyediakan opsi
        tambahan <strong>Perlu follow-up</strong> dan <strong>Nomor bermasalah</strong>. Tombol
        Kirim WA dinonaktifkan untuk nomor tidak valid, dan nomor yang dipakai banyak tiket diberi
        keterangan.
      </>,
      <>
        <strong>Kirim berurutan</strong> membuka pratinjau tiket berstatus Belum satu per satu
        sesuai filter dan urutan tabel. Pakai <strong>Lewati</strong> untuk melompati.
      </>,
      <>
        <strong>Mode Presentasi</strong> menampilkan ringkasan layar penuh tanpa nama dan nomor
        requestor. Tekan <kbd className="rounded border border-[var(--border)] px-1 text-[11px]">Esc</kbd> untuk keluar. Bila periode dipilih di tab Grafik, ringkasan mengikuti periode itu.
      </>,
      <>
        <strong>Lihat/Edit</strong> memungkinkan perubahan teks satu pesan atau nomornya sebelum
        dikirim.
      </>,
      <>
        Status: <strong>Belum</strong>, <strong>Dikirim</strong>, <strong>Dibalas</strong>,{' '}
        <strong>Selesai</strong>. Status otomatis menjadi Dikirim saat WhatsApp atau Email dibuka,
        jadi kembalikan ke Belum bila pesan batal dikirim.
      </>,
      <>Catatan tersimpan otomatis secara langsung saat diketik.</>,
      <>
        <strong>Follow-up Email</strong> aktif hanya bila nomor WA bermasalah (kosong atau tidak
        valid) dan kolom email requestor terisi. Status otomatis menjadi Dikirim dan tercatat{' '}
        <em>via Email</em>. Pesan panjang dipotong untuk URL mailto dan versi lengkapnya disalin ke
        clipboard.
      </>,
      <>
        <strong>Urutkan</strong>: klik judul kolom Ticket, DT, Requestor, Agent, CSAT, atau Status
        untuk mengurutkan (naik, turun, kembali ke urutan file). Tiket tanpa rating selalu di
        bawah.
      </>,
      <>
        <strong>Halaman</strong>: pilih jumlah baris per halaman (10, 20, 30, 40, 50, atau 100);
        pilihan tersimpan di browser.
      </>,
      <>
        <strong>Follow-up</strong>: tiket berstatus Dikirim yang belum dibalas lebih dari batas hari
        diberi penanda peringatan, dihitung di kartu <strong>Perlu follow-up</strong>, dan dapat
        difilter.
      </>,
      <>
        <strong>Reset status</strong> mengembalikan semua status ke Belum sementara catatan tetap
        dipertahankan.
      </>,
    ],
  },
  {
    num: '03',
    title: 'Grafik CSAT',
    icon: BarChart3,
    items: [
      <>Menampilkan sebaran rating, perbandingan agent L1, tren mingguan, tiket per agent, dan per tanggal.</>,
      <>
        Pilih <strong>periode</strong> (cepat atau rentang kustom) untuk memfilter semua grafik;
        perbandingan otomatis dihitung terhadap periode sebelumnya yang durasinya sama. Preset
        dihitung dari tanggal tiket terbaru di file.
      </>,
      <>
        <strong>Laporan cetak / PDF</strong> membuka laporan terstruktur (ringkasan, sebaran, dan
        daftar tiket rating ≤ 2) untuk disimpan sebagai PDF. <strong>Salin ringkasan</strong>{' '}
        menyalin teks laporan siap tempel ke WA atau email.
      </>,
    ],
  },
  {
    num: '04',
    title: 'Respons Form',
    icon: FileSpreadsheet,
    items: [
      <>
        Klik <strong>Muat dari Google Sheet</strong>, atau upload file CSV/Excel respons secara
        langsung.
      </>,
      <>
        Respons dicocokkan ke tiket berdasarkan kode distributor dan waktu pengisian form. Periksa
        kembali apabila satu distributor memiliki beberapa tiket berdekatan.
      </>,
      <>
        <strong>Filter tanggal</strong>: pilih periode cepat atau rentang Dari/Sampai. Tabel, kartu
        ringkasan, dan grafik tahap mengikuti rentang aktif.
      </>,
      <>
        <strong>Export respons</strong> mengunduh respons yang sedang tampil ke Excel lengkap dengan
        kolom tiket yang cocok.
      </>,
    ],
  },
  {
    num: '05',
    title: 'Template WA',
    icon: FileEdit,
    items: [
      <>
        Edit teks dan klik variabel seperti <strong>{'{nama}'}</strong> atau{' '}
        <strong>{'{tiket}'}</strong> untuk menyisipkan data secara dinamis pada posisi kursor.
      </>,
      <>
        Klik <strong>Simpan template</strong>. Gunakan <strong>Kembalikan bawaan</strong> lalu
        Simpan untuk kembali ke teks standar.
      </>,
      <>
        Pilih kelompok template <strong>Rating 1–2</strong> atau <strong>Rating 3</strong> bila ingin
        pesan berbeda per tingkat kepuasan. Bagian yang dikosongkan otomatis memakai template
        umum.
      </>,
    ],
  },
  {
    num: '06',
    title: 'Nama & Nomor Penerima',
    icon: Phone,
    items: [
      <>
        Ubah nama atau nomor telepon penerima (mendukung awalan 0, 62, maupun +62), lalu tekan Enter
        atau <strong>Simpan</strong> per baris.
      </>,
      <>
        Tombol <strong>Data asli</strong> mengembalikan nama dan nomor sesuai isi file sumber. File
        Excel asli tidak ikut berubah.
      </>,
    ],
  },
  {
    num: '07',
    title: 'Export Laporan',
    icon: Download,
    items: [
      <>
        <strong>Export Excel</strong> menghasilkan workbook dengan sheet <strong>Ringkasan</strong>{' '}
        (mengikuti periode grafik aktif) serta sheet <strong>Evaluasi CSAT</strong> berisi semua
        tiket, status, catatan, nomor penerima, kanal kirim, dan jawaban form yang sedang dimuat.
      </>,
    ],
  },
  {
    num: '08',
    title: 'Penyimpanan & Keamanan Data',
    icon: ShieldCheck,
    items: [
      <>
        Data upload, status, catatan, template, nama, dan nomor tersimpan secara lokal{' '}
        <strong>di browser ini saja</strong>. Menghapus data situs akan menghilangkannya, jadi
        lakukan export dan cadangkan secara berkala.
      </>,
      <>
        <strong>Data bawaan</strong> menghapus data upload dari penyimpanan browser dan kembali ke
        dataset contoh.
      </>,
      <>
        <strong>Penyimpanan</strong> menampilkan perkiraan pemakaian browser serta tombol pembersihan
        banner tambahan bila kapasitas mulai penuh.
      </>,
      <>
        File kerja dan hasil export berisi data pribadi pelanggan. Bagikan hanya kepada pihak yang
        berwenang dan hindari penggunaan di komputer publik.
      </>,
      <>
        <strong>Cadangkan</strong> mengunduh seluruh konfigurasi, status, catatan, data upload,
        template, dan banner ke satu file JSON. <strong>Pulihkan</strong> mengganti isi browser
        dengan file cadangan tersebut.
      </>,
    ],
  },
  {
    num: '09',
    title: 'Banner Slide Show',
    icon: ImageIcon,
    items: [
      <>
        <strong>Tambah banner</strong> menambahkan gambar (maksimal 5 banner tambahan) dengan rasio
        terbaik 8:3 (misalnya 1600 × 600 px).
      </>,
      <>
        Banner berganti otomatis setiap 5 detik dan berhenti saat disorot kursor atau tombol Jeda
        ditekan. Gambar otomatis dikompresi agar hemat penyimpanan.
      </>,
      <>
        Tombol <strong>Hapus</strong> menghapus banner tambahan yang sedang tampil, sedangkan banner
        utama tetap dipertahankan.
      </>,
    ],
  },
];

export const GuideTab: React.FC = () => {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-base font-bold text-[var(--text)]">Panduan Penggunaan Dashboard</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Dokumentasi ringkas alur kerja operasional evaluasi CSAT L1 DMS, pengelolaan tindak lanjut
          pelanggan, serta keamanan data lokal browser.
        </p>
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

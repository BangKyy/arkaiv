// Indonesian interface strings (primary language, PRD section 10).
// Keep every user-facing string here so English can be added in V2 as en.js.
export default {
  siteName: 'Arkaiv',
  siteTagline: 'Direktori Studio Desain Surabaya',
  siteDescription:
    'Peta direktori studio desain dan agensi kreatif di Surabaya. Temukan studio berdasarkan lokasi dan spesialisasi.',

  nav: {
    home: 'Beranda',
    explore: 'Jelajahi peta',
    submit: 'Daftarkan studio kamu',
    submitShort: 'Daftarkan studio',
    main: 'Navigasi utama',
    openMenu: 'Buka menu',
    closeMenu: 'Tutup menu',
  },

  // Site footer: contact, links to the info pages, and the closing line with the
  // designer's credit.
  footer: {
    line: '© Direktori Studio Desain Surabaya 2027',
    about:
      'Arsip hidup studio desain dan agensi kreatif di Surabaya, pendamping buku Direktori Studio Desain ADGI Surabaya.',
    contact: 'Kontak',
    email: 'Email',
    submit: 'Pengajuan',
    register: 'Daftarkan studio',
    correct: 'Ajukan koreksi data',
    remove: 'Minta listing dihapus',
    info: 'Informasi',
    subscribeTitle: 'Kabar arkaiv',
    subscribeBody:
      'Dapatkan email mingguan tentang studio yang baru masuk arsip dan perubahan label verifikasinya.',
    subscribeLabel: 'Email kamu',
    subscribeButton: 'Berlangganan',
    subscribeSending: 'Mengirim…',
    subscribeDone: 'Terima kasih, kamu sudah berlangganan. Kabar pertama datang di email mingguan berikutnya.',
    subscribeBadEmail: 'Masukkan email yang valid.',
    subscribeFailed: 'Belum berhasil. Periksa koneksi lalu coba lagi.',
    subscribeNote: 'Bisa berhenti kapan saja lewat tautan di setiap email.',
    subscribePrivacy: 'Kebijakan Privasi',
    subscribeSoon: 'Segera hadir. Pendaftaran langganan dibuka setelah email kabar arkaiv siap dikirim.',
    credit: 'Desain & pengembangan web',
    creditName: 'kyyspace',
    newTab: '(membuka tab baru)',
  },

  // FAQ and the legal texts, each on a page of its own (pages/InfoPage.jsx), linked from
  // the footer. scripts/prerender.js writes their static copies from this list too.
  info: {
    eyebrow: 'Informasi',
    updated: 'Terakhir diperbarui 5 Desember 2026.',
    more: 'Informasi lainnya',
    ask: 'Ada pertanyaan lain? Hubungi',
    pages: [
      {
        id: 'faq',
        path: '/faq',
        title: 'FAQ',
        heading: 'Pertanyaan yang sering diajukan',
        description: 'Jawaban atas pertanyaan umum tentang arkaiv, direktori studio desain Surabaya.',
        items: [
          {
            title: 'Apa itu arkaiv?',
            body: 'Direktori digital studio desain dan agensi kreatif di Surabaya, dipetakan berdasarkan lokasi dan spesialisasi. Situs ini mendampingi buku Direktori Studio Desain ADGI Surabaya; setiap studio di buku punya kode QR menuju profilnya di sini.',
          },
          {
            title: 'Apakah ada biaya?',
            body: 'Tidak. Menjelajahi direktori dan mendaftarkan studio sama-sama gratis.',
          },
          {
            title: 'Bagaimana cara mendaftarkan studio?',
            body: 'Isi formulir di halaman Daftarkan studio. Setiap pengajuan ditinjau admin arkaiv dulu sebelum tampil di peta.',
          },
          {
            title: 'Bagaimana cara mengoreksi atau menghapus data studio?',
            body: 'Ajukan koreksi atau minta listing dihapus lewat halaman Daftarkan studio, atau dari tombol di profil studio. Permintaan ditanggapi dalam 7 hari.',
          },
          {
            title: 'Kenapa studio saya belum muncul di peta?',
            body: 'Hanya studio yang sudah diterbitkan admin yang tampil. Untuk terbit, studio perlu wilayah, titik lokasi, dan kategori utama. Pengajuan yang masih ditinjau belum tampil.',
          },
          {
            title: 'Apa arti label di logo studio?',
            body: [
              'Terverifikasi ADGI: studio terindeks ADGI. Terverifikasi Admin: datanya sudah diperiksa admin arkaiv. Belum Tervalidasi: datanya belum diperiksa. Bermasalah: ada laporan yang perlu kamu perhatikan sebelum bekerja sama.',
              'Label menandai pemeriksaan data, bukan penilaian kualitas karya.',
            ],
          },
          {
            // Shown only while SUBSCRIBE (lib/features) is on.
            feature: 'subscribe',
            title: 'Bagaimana cara mendapat kabar studio baru?',
            body: 'Tulis emailmu di bagian Kabar arkaiv di bawah setiap halaman. Seminggu sekali kamu akan menerima daftar studio yang baru masuk arsip dan studio yang label verifikasinya berubah. Minggu tanpa kabar baru tidak mengirim email. Berhenti berlangganan cukup lewat tautan di setiap email.',
          },
          {
            title: 'Bagaimana kunjungan profil dihitung?',
            body: 'Satu kunjungan per peramban untuk setiap studio dalam sehari, jadi membuka ulang halaman tidak menambah hitungan.',
          },
        ],
      },
      {
        id: 'privasi',
        path: '/kebijakan-privasi',
        title: 'Kebijakan Privasi',
        heading: 'Kebijakan Privasi',
        description: 'Data apa yang dikumpulkan arkaiv, untuk apa, dan bagaimana kamu bisa memintanya dihapus.',
        items: [
          {
            title: 'Data studio',
            body: 'Profil studio disusun dari sumber publik (website, Instagram, peta) dan dari studio sendiri. Kontak langsung seperti email, telepon, dan WhatsApp hanya ditampilkan dengan persetujuan studio.',
          },
          {
            title: 'Data yang kamu kirim',
            body: 'Formulir pendaftaran, koreksi, penghapusan, dan laporan menyimpan isian yang kamu kirim, termasuk nama dan email. Data ini hanya dipakai admin arkaiv untuk meninjau pengajuan dan menghubungimu; email pengirim tidak ditampilkan. Data studio yang disetujui akan tampil di profilnya. Gambar yang kamu unggah disimpan di penyimpanan berkas yang dapat dibuka siapa pun yang memiliki tautannya.',
          },
          {
            title: 'Langganan kabar',
            body: 'Kalau kamu berlangganan Kabar arkaiv, kami menyimpan alamat emailmu hanya untuk mengirim kabar mingguan tentang studio baru dan perubahan label. Email dikirim lewat Resend. Alamatmu tidak dibagikan atau dijual. Setiap email memuat tautan untuk berhenti berlangganan, dan setelah itu kami tidak mengirim email lagi.',
          },
          {
            title: 'Di peramban kamu',
            body: 'arkaiv menyimpan satu kode acak di penyimpanan lokal peramban untuk menghitung kunjungan profil sekali sehari. Kode ini tidak terhubung dengan nama atau akunmu. arkaiv tidak memakai cookie pelacak ataupun iklan.',
          },
          {
            title: 'Penyedia layanan',
            body: 'Situs ini berjalan di Vercel, datanya disimpan di Supabase, dan petanya dimuat dari OpenFreeMap. Seperti layanan web pada umumnya, mereka dapat mencatat data teknis seperti alamat IP dan jenis peramban.',
          },
          {
            title: 'Hak kamu',
            body: 'Kamu bisa meminta salinan, perbaikan, atau penghapusan data yang pernah kamu kirim dengan menghubungi email arkaiv.',
          },
        ],
      },
      {
        id: 'ketentuan',
        path: '/syarat-ketentuan',
        title: 'Syarat & Ketentuan',
        heading: 'Syarat & Ketentuan',
        description: 'Ketentuan memakai direktori arkaiv dan mengirim data studio.',
        items: [
          {
            title: 'Pemakaian direktori',
            body: 'Direktori ini untuk referensi, belajar, dan menjalin kerja sama. Jangan menyalin data secara massal, mengirim spam ke studio, atau memakai data direktori untuk tujuan yang merugikan studio.',
          },
          {
            title: 'Pengajuan data',
            body: 'Dengan mengirim formulir, kamu menyatakan datanya benar dan kamu berhak membagikannya, termasuk gambar yang diunggah. Kamu mengizinkan arkaiv menampilkan data yang disetujui di situs ini dan di buku direktori.',
          },
          {
            title: 'Peninjauan',
            body: 'Admin arkaiv berhak menolak, menyunting, atau menghapus pengajuan dan listing yang tidak memenuhi kriteria direktori, tidak akurat, atau melanggar ketentuan ini.',
          },
          {
            title: 'Laporan',
            body: 'Gunakan fitur Laporkan dengan jujur. Laporan palsu atau yang bertujuan menjatuhkan studio akan diabaikan.',
          },
          {
            title: 'Hak cipta',
            body: 'Nama, logo, foto, dan karya di setiap profil adalah milik studio masing-masing.',
          },
          {
            title: 'Perubahan',
            body: 'Ketentuan ini dapat diperbarui sewaktu-waktu. Tanggal pembaruan terakhir tercantum di bawah.',
          },
        ],
      },
      {
        id: 'disclaimer',
        path: '/disclaimer',
        title: 'Disclaimer',
        heading: 'Disclaimer',
        description: 'Batas tanggung jawab arkaiv atas data studio dan tautan pihak lain.',
        items: [
          {
            title: 'Akurasi data',
            body: 'Data disusun dan diverifikasi dengan itikad baik, tetapi alamat, kontak, dan layanan studio bisa berubah. Periksa langsung ke studio sebelum mengambil keputusan.',
          },
          {
            title: 'Bukan rekomendasi',
            body: 'Masuknya studio ke direktori bukan rekomendasi atau jaminan kualitas. Label verifikasi hanya menandai pemeriksaan data.',
          },
          {
            title: 'Kerja sama',
            body: 'Segala kesepakatan dengan studio menjadi tanggung jawab kamu dan studio tersebut; arkaiv tidak terlibat di dalamnya.',
          },
          {
            title: 'Tautan luar',
            body: 'Tautan ke website, Instagram, dan peta milik pihak lain berada di luar kendali arkaiv.',
          },
        ],
      },
    ],
  },

  // /berhenti-langganan?token=…, the link in every "Kabar arkaiv" email.
  unsubscribe: {
    title: 'Berhenti berlangganan',
    working: 'Memproses permintaanmu…',
    done: 'Kamu sudah berhenti berlangganan kabar arkaiv. Tidak akan ada email lagi dari kami.',
    again: 'Berubah pikiran? Kamu bisa berlangganan lagi dari bagian bawah halaman mana pun.',
    unknown: 'Tautan ini tidak dikenali. Mungkin sudah tidak berlaku atau terpotong saat disalin.',
    failed: 'Permintaan belum terproses. Periksa koneksi lalu muat ulang halaman ini.',
    home: 'Kembali ke beranda',
  },

  search: {
    label: 'Cari studio',
    placeholder: 'Cari nama studio, kategori…',
  },

  filter: {
    label: 'Filter studio',
    categories: 'Kategori',
    areas: 'Wilayah',
    all: 'Semua',
    allCategories: 'Semua kategori',
    allAreas: 'Semua wilayah',
    clear: 'Hapus filter',
  },

  list: {
    heading: 'Daftar studio',
    shown: 'Studio ditampilkan',
    sortAz: 'A-Z',
    sortZa: 'Z-A',
    sortLabel: 'Urutan nama, tekan untuk membalik:',
    empty: 'Tidak ada studio yang cocok dengan filter ini.',
    none: 'Belum ada studio yang terbit di peta.',
    show: 'Tampilkan Panel',
    hide: 'Sembunyikan Panel',
    shortProfile: 'Lihat profil singkat',
    back: 'Kembali ke daftar',
    more: 'Lihat selengkapnya',
    cta: 'Yuk daftarkan studiomu',
    panelToggle: 'Panel daftar studio',
  },

  map: {
    label: 'Peta studio desain Surabaya',
    type: 'Tipe peta',
    typeMap: 'Peta',
    typeDiagram: 'Diagram',
    zoomIn: 'Perbesar',
    zoomOut: 'Perkecil',
    reset: 'Tampilkan seluruh Surabaya',
    attribution: '© OpenStreetMap · OpenFreeMap',
    legend: 'Keterangan',
    legendPin:
      'Ikon pin menunjukkan kategori utama studio. Pilih wilayah di filter untuk menampilkan label wilayahnya di peta.',
    cluster: (n) => `${n} studio di sekitar sini, perbesar`,
    pin: (name, category) => `${name}, ${category}`,
    errorTitle: 'Peta tidak dapat dimuat.',
    errorBody: 'Daftar studio tetap bisa dipakai di bawah ini.',
    retry: 'Coba lagi',
  },

  card: {
    viewProfile: 'Lihat profil',
    close: 'Tutup',
  },

  profile: {
    direct: 'Direct',
    directLabel: (name) => `Buka halaman ${name}`,
    sectionEyebrow: (n) => `Bagian ${String(n).padStart(2, '0')}`,
    sections: {
      about: 'Tentang',
      people: 'Tim',
      specialty: 'Spesialisasi',
      approach: 'Pendekatan & Proses',
      projects: 'Portofolio & Dokumentasi',
      contact: 'Kontak',
    },
    stats: 'Analisis',
    statViews: 'Kunjungan profil',
    statViewsNote: 'Total pengunjung profil',
    statPortfolio: 'Portofolio',
    statPortfolioNote: 'Total portofolio dan dokumentasi',
    statLikes: 'Peminat',
    statLikesNote: 'Total like',
    statUnknown: 'Belum tersedia',
    likes: 'suka',
    dislikes: 'tidak suka',
    waypoint: 'Lompat ke bagian',
    archive: 'Arsip',
    archiveYears: '2026 - 2027',
    showContact: 'Tampilkan Informasi Kontak',
    hideContact: 'Sembunyikan Informasi Kontak',
    copyLink: 'Salin tautan',
    copied: 'Tautan disalin',
    founded: 'Berdiri',
    type: 'Jenis',
    step: (n) => `Langkah ${n}`,
    specialtyNote: 'Kategori utama ditandai warna penuh. Tag yang tidak memiliki warna adalah spesialisasi bebas dari studio.',
    internship: 'Internship',
    all: 'Semua',
    seeMore: 'Lihat lebih lanjut',
    team: 'Tim',
    portfolio: 'Portofolio',
    address: 'Alamat',
    area: 'Wilayah',
    website: 'Website',
    instagram: 'Instagram',
    email: 'Email',
    phone: 'Telepon',
    whatsapp: 'WhatsApp',
    hours: 'Jam operasional',
    googleMaps: 'Google Maps',
    openMaps: 'Buka di Google Maps',
    newTab: '(membuka tab baru)',
    lastVerified: (date) => `Terakhir diverifikasi pada tanggal ${date}`,
    dangerNote:
      'Studio ini ditandai bermasalah oleh admin arkaiv berdasarkan laporan. Periksa kembali sebelum bekerja sama.',
    // Like, dislike and report, under the hero's links.
    feedbackLabel: 'Pendapat tentang studio ini',
    like: 'Suka',
    dislike: 'Tidak suka',
    reactionFailed: 'Belum tersimpan. Coba lagi.',
    report: 'Laporkan',
    reportTitle: 'Laporkan studio',
    reportIntro: (name) => `Ceritakan masalah pada ${name}. Laporan ditinjau admin arkaiv dan tidak ditampilkan publik.`,
    reportReason: 'Alasan*',
    reportReasons: {
      wrong: 'Data tidak sesuai',
      closed: 'Studio sudah tutup atau pindah',
      fraud: 'Penipuan atau berbahaya',
      content: 'Konten tidak pantas',
      other: 'Lainnya',
    },
    reportFixData: 'Kalau kamu dari studio ini, ajukan koreksi data saja.',
    reportDetails: 'Keterangan',
    reportDetailsRequired: 'Keterangan*',
    reportDetailsHint: 'Maksimal 500 karakter.',
    reportEmail: 'Email',
    reportEmailHint: 'Hanya untuk mengabari tindak lanjut.',
    reportSend: 'Kirim laporan',
    reportCancel: 'Batal',
    reportClose: 'Tutup',
    reportSent: 'Terima kasih. Laporanmu sudah masuk dan akan ditinjau admin arkaiv.',
    reportFailed: 'Laporan belum terkirim. Periksa koneksi lalu coba lagi.',
    reportPickReason: 'Pilih alasan laporan.',
    reportNeedDetails: 'Tulis keterangannya.',
    reportBadEmail: 'Masukkan email yang valid, atau kosongkan.',
  },

  // Figma "Profiles" categories: the label on a studio's logo, set by admins.
  verification: {
    adgi: 'Terverifikasi ADGI',
    admin: 'Terverifikasi Admin',
    unverified: 'Belum Tervalidasi',
    danger: 'Bermasalah',
  },

  notFound: {
    title: 'Halaman tidak ditemukan',
    report: 'Laporkan jika halaman bermasalah',
    reportSubject: 'Laporan halaman bermasalah',
    reportBody: (url) => `Halo arkaiv,\n\nHalaman ini tidak ditemukan atau bermasalah:\n${url}\n\nKeterangan tambahan:\n`,
    home: 'Kembali ke beranda',
  },
}

import {
  Article,
  CategorySlug,
  ClinicQuestion,
  EBulletinEdition,
  GalleryItem,
  HeroSlide,
  RegulationDoc,
} from '../types/bulletin';

export const CATEGORY_META: Record<
  CategorySlug,
  {
    label: string;
    shortDesc: string;
    colorFrom: string;
    colorTo: string;
    textAccent: string;
    bgSoft: string;
    texture?: string;
    subcategories: string[];
  }
> = {
  'kabar-pendidikan': {
    label: 'Kabar Pendidikan',
    shortDesc: 'Berita & Informasi Pendidikan',
    colorFrom: '#0A5BB5',
    colorTo: '#1685E8',
    textAccent: '#0A5BB5',
    bgSoft: '#EBF4FF',
    texture: '/assets/lentera/tex_kabar.png',
    subcategories: ['Semua', 'Berita Dinas', 'Prestasi Sekolah', 'Agenda Pengawas', 'Program Daerah'],
  },
  'suara-pengawas': {
    label: 'Suara Pengawas',
    shortDesc: 'Gagasan & Refleksi Pengawas',
    colorFrom: '#0E7138',
    colorTo: '#249E52',
    textAccent: '#0E7138',
    bgSoft: '#EAF8EF',
    texture: '/assets/lentera/tex_suara.png',
    subcategories: ['Semua', 'Opini & Esai', 'Refleksi Supervisi', 'Kepemimpinan', 'Tajuk Redaksi'],
  },
  'regulasi-pendidikan': {
    label: 'Regulasi Pendidikan',
    shortDesc: 'Kebijakan & Regulasi Pendidikan',
    colorFrom: '#3B2F8A',
    colorTo: '#5F4FB8',
    textAccent: '#3B2F8A',
    bgSoft: '#F1EFFD',
    texture: '/assets/lentera/tex_regulasi.png',
    subcategories: ['Semua', 'Kebijakan Pusat', 'Edaran Daerah', 'Standar Nasional', 'Tata Kelola'],
  },
  'praktik-baik': {
    label: 'Praktik Baik',
    shortDesc: 'Inovasi & Inspirasi Dari Sekolah',
    colorFrom: '#C96A00',
    colorTo: '#F59E0B',
    textAccent: '#B45309',
    bgSoft: '#FEF5E7',
    texture: '/assets/lentera/tex_praktik.png',
    subcategories: ['Semua', 'Manajemen Sekolah', 'Pembelajaran Mendalam', 'Digitalisasi', 'Budaya Literasi'],
  },
  'inspirasi-guru': {
    label: 'Inspirasi Guru',
    shortDesc: 'Berbagi Pengalaman dan Inspirasi',
    colorFrom: '#0B6E6E',
    colorTo: '#16A394',
    textAccent: '#0B6E6E',
    bgSoft: '#E8F8F6',
    texture: '/assets/lentera/tex_inspirasi.png',
    subcategories: ['Semua', 'Cerita Kelas', 'Komunitas Belajar', 'Media Kreatif', 'Profil Pendidik'],
  },
  'klinik-pendidikan': {
    label: 'Klinik Pendidikan',
    shortDesc: 'Solusi Praktis Pendampingan',
    colorFrom: '#0A4086',
    colorTo: '#1A60B5',
    textAccent: '#0A4086',
    bgSoft: '#ECF3FC',
    subcategories: ['Semua', 'Kurikulum', 'Asesmen', 'Rapor Pendidikan', 'Coaching & Mentoring'],
  },
  'perangkat-pembelajaran': {
    label: 'Perangkat Pembelajaran',
    shortDesc: 'Modul Ajar, ATP, & Perangkat per Mapel',
    colorFrom: '#0E5A7A',
    colorTo: '#1788AD',
    textAccent: '#0E5A7A',
    bgSoft: '#E9F6FA',
    subcategories: [
      'Semua',
      'Pendidikan Agama & Budi Pekerti',
      'Pendidikan Pancasila',
      'Bahasa Indonesia',
      'Matematika',
      'IPA (Ilmu Pengetahuan Alam)',
      'IPS (Ilmu Pengetahuan Sosial)',
      'IPAS (SD/MI)',
      'Bahasa Inggris',
      'PJOK',
      'Seni Budaya & Prakarya',
      'Informatika',
      'Muatan Lokal / Bahasa Sasak',
      'Bimbingan & Konseling (BK)',
      'Kokurikuler',
      'Umum / Semua Mapel',
    ],
  },
};

export const PERANGKAT_SUBJECTS: string[] = CATEGORY_META['perangkat-pembelajaran'].subcategories.filter(
  (s) => s !== 'Semua'
);

export const TEACHING_RESOURCE_TYPES = [
  'Modul Ajar',
  'ATP',
  'CP',
  'Prota / Promes',
  'LKPD',
  'Asesmen / Soal',
  'Silabus / RPP',
  'Bahan Ajar / PPT',
  'Lainnya',
] as const;

export const TEACHING_RESOURCE_LEVELS = [
  'PAUD / TK',
  'SD / MI',
  'SMP / MTs',
  'Semua Jenjang',
] as const;

export const TEACHING_RESOURCE_SEMESTERS = ['Ganjil', 'Genap', 'Tahunan'] as const;

export const TEACHING_RESOURCE_FORMATS = [
  'PDF',
  'DOCX',
  'PPTX',
  'XLSX',
  'ZIP',
  'Google Docs',
  'Google Slides',
  'Google Sheets',
  'Lainnya',
] as const;

export const TEACHING_RESOURCE_GRADES_BY_LEVEL: Record<string, string[]> = {
  'PAUD / TK': ['PAUD / TK (Fase Fondasi)', 'Semua Kelas'],
  'SD / MI': [
    'Kelas 1 / Fase A',
    'Kelas 2 / Fase A',
    'Kelas 3 / Fase B',
    'Kelas 4 / Fase B',
    'Kelas 5 / Fase C',
    'Kelas 6 / Fase C',
    'Semua Kelas',
  ],
  'SMP / MTs': [
    'Kelas 7 / Fase D',
    'Kelas 8 / Fase D',
    'Kelas 9 / Fase D',
    'Semua Kelas',
  ],
  'Semua Jenjang': [
    'Semua Kelas',
    'PAUD / TK (Fase Fondasi)',
    'Kelas 1 / Fase A',
    'Kelas 2 / Fase A',
    'Kelas 3 / Fase B',
    'Kelas 4 / Fase B',
    'Kelas 5 / Fase C',
    'Kelas 6 / Fase C',
    'Kelas 7 / Fase D',
    'Kelas 8 / Fase D',
    'Kelas 9 / Fase D',
  ],
};

export const ALL_TEACHING_RESOURCE_GRADES = [
  'PAUD / TK (Fase Fondasi)',
  'Kelas 1 / Fase A',
  'Kelas 2 / Fase A',
  'Kelas 3 / Fase B',
  'Kelas 4 / Fase B',
  'Kelas 5 / Fase C',
  'Kelas 6 / Fase C',
  'Kelas 7 / Fase D',
  'Kelas 8 / Fase D',
  'Kelas 9 / Fase D',
  'Semua Kelas',
] as const;

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-1',
    titlePrefix: 'Bersama Mewujudkan',
    titleHighlight: 'Pendidikan Bermutu',
    titleSuffix: 'di Lombok Timur',
    subtitle: 'Kolaborasi, Inovasi, dan Dedikasi untuk Pendidikan yang Lebih Baik',
    ctaLabel: 'Tentang Buletin',
    articleId: '',
    image: '/assets/lentera/hero_educator.png',
    accentLabel: 'Beranda Utama',
  },
  {
    id: 'slide-2',
    titlePrefix: 'Ruang Berbagi',
    titleHighlight: 'Pengawas Sekolah',
    titleSuffix: 'Kabupaten Lombok Timur',
    subtitle: 'Wadah resmi publikasi gagasan, informasi pendidikan, dan pendampingan satuan pendidikan.',
    ctaLabel: 'Tentang Buletin',
    articleId: '',
    image: '/assets/lentera/hero_educator.png',
    accentLabel: 'Suara Pengawas',
  },
  {
    id: 'slide-3',
    titlePrefix: 'Inspirasi dan',
    titleHighlight: 'Praktik Baik',
    titleSuffix: 'dari Satuan Pendidikan',
    subtitle: 'Dokumentasi inovasi pembelajaran dan kepemimpinan sekolah di Lombok Timur.',
    ctaLabel: 'Tentang Buletin',
    articleId: '',
    image: '/assets/lentera/hero_educator.png',
    accentLabel: 'Praktik Baik',
  },
];

// Seluruh konten bawaan dikosongkan agar buletin hanya menampilkan data resmi yang diunggah pengelola.
export const INITIAL_ARTICLES: Article[] = [];

export const EBULLETIN_EDITIONS: EBulletinEdition[] = [];

export const GALLERY_ITEMS: GalleryItem[] = [];

export const REGULATIONS: RegulationDoc[] = [];

export const INITIAL_CLINIC_QUESTIONS: ClinicQuestion[] = [];

export const EDITORIAL_TEAM: { name: string; role: string; region: string }[] = [
  {
    role: 'Pengarah & Pembina',
    name: 'Kepala Dinas Pendidikan dan Kebudayaan Kabupaten Lombok Timur',
    region: 'Dinas DIKBUD Lombok Timur',
  },
  {
    role: 'Penanggung Jawab',
    name: 'Zulkipli, M.Pd.',
    region: 'Koordinator Pengawas',
  },
];

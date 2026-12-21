export type CategorySlug =
  | 'kabar-pendidikan'
  | 'suara-pengawas'
  | 'regulasi-pendidikan'
  | 'praktik-baik'
  | 'inspirasi-guru'
  | 'klinik-pendidikan'
  | 'perangkat-pembelajaran';

export type NavView =
  | 'beranda'
  | CategorySlug
  | 'ebulletin'
  | 'galeri'
  | 'referensi'
  | 'tentang'
  | 'pencarian'
  | 'tersimpan'
  | 'admin';

export interface AuthorProfile {
  name: string;
  role: string;
  region: string;
  nip?: string;
}

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  category: CategorySlug;
  subcategory: string;
  date: string;
  isoDate: string;
  readTime: string;
  image: string;
  author: AuthorProfile;
  featured?: boolean;
  isLatest?: boolean;
  views: number;
  pullQuote?: string;
  paragraphs: string[];
  keyTakeaways?: string[];
  userSubmitted?: boolean;
}

export interface HeroSlide {
  id: string;
  titlePrefix: string;
  titleHighlight: string;
  titleSuffix: string;
  subtitle: string;
  ctaLabel: string;
  articleId: string;
  image: string;
  accentLabel: string;
}

export interface MagazinePage {
  pageNumber: number;
  sectionLabel: string;
  heading: string;
  subheading?: string;
  body: string[];
  quote?: string;
  highlightBox?: {
    title: string;
    items: string[];
  };
  image?: string;
  caption?: string;
  type: 'cover' | 'toc' | 'editorial' | 'article' | 'gallery' | 'back';
}

export interface EBulletinEdition {
  id: string;
  editionLabel: string;
  title: string;
  themeQuote: string;
  releaseDate: string;
  totalPages: number;
  coverImage: string;
  summary: string;
  editorsNote: string;
  highlights: string[];
  pages: MagazinePage[];
}

export interface GalleryItem {
  id: string;
  title: string;
  location: string;
  date: string;
  category: string;
  image: string;
  caption: string;
}

export interface RegulationDoc {
  id: string;
  code: string;
  title: string;
  category: 'Permendikdasmen' | 'Perbup & Surat Edaran' | 'Panduan Supervisi' | 'Kurikulum & Asesmen';
  year: string;
  size: string;
  summary: string;
  highlights: string[];
}

export interface ClinicQuestion {
  id: string;
  question: string;
  asker: string;
  school: string;
  topic: string;
  date: string;
  status: 'Terjawab' | 'Menunggu Tanggapan';
  answer?: string;
  responder?: string;
}

export type TeachingResourceType =
  | 'Modul Ajar'
  | 'ATP'
  | 'CP'
  | 'Prota / Promes'
  | 'LKPD'
  | 'Asesmen / Soal'
  | 'Silabus / RPP'
  | 'Bahan Ajar / PPT'
  | 'Lainnya';

export type TeachingResourceLevel =
  | 'PAUD / TK'
  | 'SD / MI'
  | 'SMP / MTs'
  | 'Semua Jenjang';

export type TeachingResourceSemester = 'Ganjil' | 'Genap' | 'Tahunan';

export type TeachingResourceFormat =
  | 'PDF'
  | 'DOCX'
  | 'PPTX'
  | 'XLSX'
  | 'ZIP'
  | 'Google Docs'
  | 'Google Slides'
  | 'Google Sheets'
  | 'Lainnya';

export interface TeachingResource {
  id: string;
  title: string;
  subject: string;
  resourceType: TeachingResourceType;
  level: TeachingResourceLevel;
  grade: string;
  semester?: TeachingResourceSemester;
  fileFormat: TeachingResourceFormat;
  fileSize: string;
  storageType?: 'link' | 'firestore';
  fileName?: string;
  mimeType?: string;
  totalChunks?: number;
  downloadUrl?: string;
  previewUrl?: string;
  driveFileId?: string;
  description?: string;
  contributor?: string;
  date?: string;
  isoDate: string;
}

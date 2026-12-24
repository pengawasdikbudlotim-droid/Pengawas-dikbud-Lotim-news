import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  Download,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers,
  Mail,
  MapPin,
  PenSquare,
  Search,
  Send,
  Users,
} from 'lucide-react';
import {
  Article,
  CategorySlug,
  ClinicQuestion,
  EBulletinEdition,
  GalleryItem,
  NavView,
  RegulationDoc,
} from '../types/bulletin';
import { CATEGORY_META, EDITORIAL_TEAM, PERANGKAT_SUBJECTS } from '../data/bulletinData';
import { LenteraLogo, LotimEmblem } from './BrandMark';

interface CategoryDirectoryViewProps {
  view: NavView;
  initialSubcategory: string;
  searchQuery: string;
  articles: Article[];
  editions: EBulletinEdition[];
  galleryItems: GalleryItem[];
  regulations: RegulationDoc[];
  clinicQuestions: ClinicQuestion[];
  bookmarkedIds: string[];
  onBackHome: () => void;
  onOpenArticle: (article: Article) => void;
  onOpenEdition: (edition: EBulletinEdition) => void;
  onOpenGallery: (index: number) => void;
  onOpenSubmitModal: () => void;
  onToggleBookmark: (id: string) => void;
  onAddClinicQuestion: (q: ClinicQuestion) => void;
  onShowToast: (message: string) => void;
}

export function CategoryDirectoryView({
  view,
  initialSubcategory,
  searchQuery,
  articles,
  editions,
  galleryItems,
  regulations,
  clinicQuestions,
  bookmarkedIds,
  onBackHome,
  onOpenArticle,
  onOpenEdition,
  onOpenGallery,
  onOpenSubmitModal,
  onToggleBookmark,
  onAddClinicQuestion,
  onShowToast,
}: CategoryDirectoryViewProps) {
  const [selectedSub, setSelectedSub] = useState(initialSubcategory || 'Semua');
  const [sortBy, setSortBy] = useState<'terbaru' | 'populer'>('terbaru');
  const [regFilter, setRegFilter] = useState<string>('Semua');

  // Clinic question form
  const [qText, setQText] = useState('');
  const [qAsker, setQAsker] = useState('');
  const [qSchool, setQSchool] = useState('');
  const [qTopic, setQTopic] = useState('Kurikulum');

  const isCategory = view in CATEGORY_META;
  const categorySlug = isCategory ? (view as CategorySlug) : null;

  const handleQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim() || !qAsker.trim()) {
      onShowToast('Mohon isi nama penanya dan pertanyaan Anda.');
      return;
    }
    const now = new Date();
    onAddClinicQuestion({
      id: `cq-${Date.now()}`,
      question: qText.trim(),
      asker: qAsker.trim(),
      school: qSchool.trim() || 'Satuan Pendidikan Lotim',
      topic: qTopic,
      date: now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      status: 'Menunggu Tanggapan',
    });
    setQText('');
    setQAsker('');
    setQSchool('');
    onShowToast('Pertanyaan Anda telah dikirim ke tim Klinik Pendidikan Pengawas.');
  };

  const renderBackBar = (title: string, subtitle: string) => (
    <div className="bg-white rounded-xl border border-[#DCE6F3] shadow-xs p-5 sm:p-6 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A4086] hover:text-[#06326E] mb-2 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </button>
        <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#062958] tracking-tight">
          {title}
        </h1>
        <p className="text-sm text-[#4B617D] mt-1">{subtitle}</p>
      </div>

      <button
        type="button"
        onClick={onOpenSubmitModal}
        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-xs sm:text-sm font-bold shrink-0 cursor-pointer whitespace-nowrap"
      >
        <PenSquare className="w-4 h-4 text-[#F8C924]" />
        <span>Kirim Naskah</span>
      </button>
    </div>
  );

  // 1. E-Buletin Archive Shelf
  if (view === 'ebulletin') {
    return (
      <div>
        {renderBackBar(
          'Arsip E-Buletin Lentera Edu Lotim',
          'Baca majalah digital Pengawas DIKBUD Kabupaten Lombok Timur dalam format bentangan halaman interaktif.'
        )}
        {editions.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {editions.map((ed) => (
              <article
                key={ed.id}
                className="bg-white rounded-xl border border-[#DCE6F3] shadow-xs overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="bg-gradient-to-br from-[#073A7A] to-[#0E62C7] p-5 flex items-center gap-4 text-white">
                    <img
                      src={ed.coverImage}
                      alt={ed.title}
                      referrerPolicy="no-referrer"
                      className="w-24 h-32 rounded-lg object-cover shadow-md border-2 border-white/80 shrink-0 bg-white"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#F8C924]">{ed.editionLabel}</p>
                      <h2 className="mt-1 text-base font-extrabold leading-snug">
                        “{ed.title}”
                      </h2>
                      <p className="mt-2 text-xs text-white/80">
                        {ed.releaseDate} · {ed.totalPages} halaman
                      </p>
                    </div>
                  </div>
                  <div className="p-5">
                    <p className="text-sm text-[#355070] leading-relaxed">{ed.summary}</p>
                    <ul className="mt-4 space-y-1.5 text-xs text-[#1E3A5F]">
                      {ed.highlights.slice(0, 3).map((hl, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-bold text-[#0A4086]">•</span>
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onOpenEdition(ed)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F8C924] hover:bg-[#FFD94A] text-[#06326E] text-sm font-extrabold transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Baca Majalah Digital</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-[#DCE6F3] p-10 text-center space-y-2">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-base font-bold text-[#062958]">
              Belum ada edisi E-Buletin yang diterbitkan.
            </p>
            <p className="text-sm text-[#4B617D]">
              Edisi resmi majalah digital Pengawas DIKBUD Lotim akan tampil di sini setelah diterbitkan.
            </p>
          </div>
        )}
      </div>
    );
  }

  // 2. Gallery Archive
  if (view === 'galeri') {
    return (
      <div>
        {renderBackBar(
          'Galeri Kegiatan Pengawasan & Sekolah',
          'Dokumentasi visual pendampingan satuan pendidikan, koordinasi pengawas, dan prestasi literasi Lombok Timur.'
        )}
        {galleryItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {galleryItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenGallery(idx)}
                className="group bg-white rounded-xl border border-[#DCE6F3] overflow-hidden text-left shadow-xs hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-4">
                  <p className="text-[11px] font-semibold text-[#0A4086]">
                    {item.category} · {item.date}
                  </p>
                  <h2 className="mt-1 text-base font-bold text-[#0F2442] group-hover:text-[#0A4086] leading-snug">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-xs text-[#4B617D] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#D99B00]" />
                    <span>{item.location}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-[#DCE6F3] p-10 text-center space-y-2">
            <p className="text-base font-bold text-[#062958]">
              Galeri kegiatan masih kosong.
            </p>
            <p className="text-sm text-[#4B617D]">
              Dokumentasi foto kegiatan terbaru dapat diunggah pengelola melalui Panel Admin tab Galeri.
            </p>
          </div>
        )}
      </div>
    );
  }

  // 3. References / Regulation Repository
  if (view === 'referensi') {
    const categories = ['Semua', 'Permendikdasmen', 'Perbup & Surat Edaran', 'Panduan Supervisi', 'Kurikulum & Asesmen'];
    const filteredDocs =
      regFilter === 'Semua'
        ? regulations
        : regulations.filter((doc) => doc.category === regFilter);

    return (
      <div>
        {renderBackBar(
          'Pusat Referensi & Regulasi Pendidikan',
          'Kumpulan panduan supervisi, surat edaran daerah, serta instrumen pendampingan sekolah Kabupaten Lombok Timur.'
        )}

        <div className="flex flex-wrap gap-2 mb-5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setRegFilter(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                regFilter === cat
                  ? 'bg-[#0A4086] text-white'
                  : 'bg-white border border-[#DCE6F3] text-[#1E3A5F] hover:bg-[#EBF4FF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filteredDocs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-xl border border-[#DCE6F3] p-5 flex flex-col justify-between shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#4B617D]">
                    <span className="text-[#3B2F8A]">{doc.code}</span>
                    <span className="tabular-nums">{doc.year} · PDF {doc.size}</span>
                  </div>
                  <h2 className="mt-2 text-base font-extrabold text-[#062958] leading-snug flex items-start gap-2">
                    <FileText className="w-5 h-5 text-[#0A4086] shrink-0 mt-0.5" />
                    <span>{doc.title}</span>
                  </h2>
                  <p className="mt-2 text-sm text-[#355070] leading-relaxed">{doc.summary}</p>
                  <ul className="mt-3 space-y-1 text-xs text-[#4B617D]">
                    {doc.highlights.map((h, i) => (
                      <li key={i}>• {h}</li>
                    ))}
                  </ul>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      onShowToast(`Ringkasan dokumen “${doc.title}” siap diunduh dari arsip redaksi.`)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EBF4FF] hover:bg-[#0A4086] text-[#0A4086] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Ringkasan</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-[#DCE6F3] p-10 text-center space-y-2">
            <FileText className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-base font-bold text-[#062958]">
              Belum ada dokumen regulasi yang ditambahkan.
            </p>
            <p className="text-sm text-[#4B617D]">
              Pengelola dapat menambahkan referensi dan surat edaran melalui Panel Admin tab Regulasi.
            </p>
          </div>
        )}
      </div>
    );
  }

  // 4. Tentang Kami & Dewan Redaksi
  if (view === 'tentang') {
    return (
      <div>
        {renderBackBar(
          'Tentang Lentera Edu Lotim',
          'Ruang literasi, informasi, dan transformasi pendidikan yang dikelola oleh Pengawas DIKBUD Kabupaten Lombok Timur.'
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-xl border border-[#DCE6F3] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center gap-4 pb-5 border-b border-slate-200">
              <LenteraLogo size="lg" />
              <LotimEmblem />
              <div>
                <h2 className="text-xl font-extrabold text-[#062958]">Visi Penerbitan Buletin</h2>
                <p className="text-sm text-[#4B617D]">
                  Menjadi rujukan inspiratif bagi pengawas, kepala sekolah, dan guru di Lombok Timur.
                </p>
              </div>
            </div>

            <p className="text-[15px] leading-relaxed text-[#243B53]">
              <strong>LENTERA EDU LOTIM</strong> hadir sebagai majalah dan buletin online resmi
              yang diinisiasi oleh jajaran Pengawas Pendidikan dan Kebudayaan Kabupaten Lombok
              Timur, Nusa Tenggara Barat. Melalui platform digital ini, setiap praktik baik dari
              sekolah, refleksi kepengawasan, serta rangkuman regulasi terbaru dapat diakses secara
              terbuka oleh seluruh insan pendidikan.
            </p>
            <p className="text-[15px] leading-relaxed text-[#243B53]">
              Kami meyakini bahwa pendidikan bermutu tumbuh dari kolaborasi yang hangat. Oleh sebab
              itu, redaksi membuka pintu selebar-lebarnya bagi kepala sekolah, guru, dan pengawas
              untuk berbagi cerita keberhasilan maupun mengajukan pertanyaan melalui Klinik
              Pendidikan.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#F4F8FD] border border-[#DCE6F3]">
                <h3 className="text-sm font-extrabold text-[#06326E]">Sekretariat Redaksi</h3>
                <p className="mt-1.5 text-xs text-[#355070] leading-relaxed">
                  Dinas DIKBUD Kabupaten Lombok Timur<br />
                  Jl. Prof. M. Yamin, Selong, Nusa Tenggara Barat
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F4F8FD] border border-[#DCE6F3]">
                <h3 className="text-sm font-extrabold text-[#06326E] flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-[#0A4086]" />
                  <span>Surel Redaksi</span>
                </h3>
                <p className="mt-1.5 text-xs text-[#355070] font-semibold">
                  pengawasdikbud.lotim@gmail.com
                </p>
                <p className="text-[11px] text-[#5B708A] mt-1">
                  Penerimaan naskah terbuka setiap bulan untuk edisi berjalan.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#DCE6F3] p-6">
            <h2 className="text-base font-extrabold text-[#062958] flex items-center gap-2 pb-3 border-b border-slate-200">
              <Users className="w-5 h-5 text-[#0A4086]" />
              <span>Susunan Dewan Redaksi</span>
            </h2>
            {EDITORIAL_TEAM.length > 0 ? (
              <ul className="mt-4 divide-y divide-slate-100">
                {EDITORIAL_TEAM.map((member) => (
                  <li key={member.name} className="py-3">
                    <p className="text-sm font-bold text-[#0F2442]">{member.name}</p>
                    <p className="text-xs font-semibold text-[#0A4086]">{member.role}</p>
                    <p className="text-[11px] text-[#5B708A]">{member.region}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-xs text-[#4B617D] leading-relaxed">
                Susunan Dewan Redaksi resmi akan segera diperbarui oleh Pengelola Pengawas DIKBUD
                Kabupaten Lombok Timur.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 5. Article Listings (Category, Klinik Pendidikan, Search, Bookmarks)
  let filteredArticles = [...articles];
  let pageTitle = 'Daftar Artikel Buletin';
  let pageSubtitle = 'Kumpulan artikel pilihan Pengawas DIKBUD Kabupaten Lombok Timur.';

  if (categorySlug) {
    const meta = CATEGORY_META[categorySlug];
    pageTitle = meta.label;
    pageSubtitle = meta.shortDesc;
    filteredArticles = filteredArticles.filter((a) => a.category === categorySlug);
    if (selectedSub !== 'Semua') {
      filteredArticles = filteredArticles.filter((a) => a.subcategory === selectedSub);
    }
  } else if (view === 'pencarian') {
    pageTitle = `Hasil Pencarian: “${searchQuery}”`;
    pageSubtitle = 'Menampilkan artikel yang cocok dengan kata kunci pencarian Anda.';
    const q = searchQuery.toLowerCase();
    filteredArticles = filteredArticles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.author.name.toLowerCase().includes(q) ||
        CATEGORY_META[a.category].label.toLowerCase().includes(q)
    );
  } else if (view === 'tersimpan') {
    pageTitle = 'Artikel Tersimpan';
    pageSubtitle = 'Daftar bacaan yang telah Anda tandai untuk dibaca kembali.';
    filteredArticles = filteredArticles.filter((a) => bookmarkedIds.includes(a.id));
  }

  filteredArticles.sort((a, b) =>
    sortBy === 'populer' ? b.views - a.views : b.isoDate.localeCompare(a.isoDate)
  );

  return (
    <div>
      {renderBackBar(pageTitle, pageSubtitle)}

      {/* Dedicated 14-Subject Directory Grid for Perangkat Pembelajaran */}
      {categorySlug === 'perangkat-pembelajaran' && (() => {
        const allPerangkat = articles.filter((a) => a.category === 'perangkat-pembelajaran');
        const countBySubject = new Map<string, number>();
        for (const item of allPerangkat) {
          countBySubject.set(item.subcategory, (countBySubject.get(item.subcategory) || 0) + 1);
        }

        return (
          <section
            aria-label="Pilih Mata Pelajaran"
            className="bg-white rounded-xl border border-[#DCE6F3] shadow-xs p-4 sm:p-5 mb-5 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#0E5A7A]" />
                <h2 className="text-sm sm:text-base font-extrabold text-[#062958]">
                  Pilih Mata Pelajaran ({PERANGKAT_SUBJECTS.length} Sub-Rubrik)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSub('Semua')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedSub === 'Semua'
                    ? 'bg-[#0E5A7A] text-white'
                    : 'bg-[#E9F6FA] text-[#0E5A7A] hover:bg-[#D4EEF6]'
                }`}
              >
                Semua Mata Pelajaran ({allPerangkat.length})
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 gap-2.5">
              {PERANGKAT_SUBJECTS.map((subj) => {
                const count = countBySubject.get(subj) || 0;
                const active = selectedSub === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSelectedSub(subj)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[78px] ${
                      active
                        ? 'bg-[#0E5A7A] border-[#0E5A7A] text-white shadow-sm'
                        : 'bg-[#F8FBFD] border-[#DCE6F3] text-[#062958] hover:border-[#0E5A7A] hover:bg-[#E9F6FA]'
                    }`}
                  >
                    <span className="text-xs font-extrabold leading-snug line-clamp-2">
                      {subj}
                    </span>
                    <span
                      className={`text-[11px] font-semibold mt-1.5 tabular-nums ${
                        active ? 'text-[#F8C924]' : 'text-[#4B617D]'
                      }`}
                    >
                      {count} perangkat
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* Interactive Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        {categorySlug && categorySlug !== 'perangkat-pembelajaran' ? (
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_META[categorySlug].subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSub(sub)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedSub === sub
                    ? 'bg-[#0A4086] text-white'
                    : 'bg-white border border-[#DCE6F3] text-[#1E3A5F] hover:bg-[#EBF4FF]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4B617D]">
            <Search className="w-4 h-4 text-[#0A4086]" />
            <span className="tabular-nums">
              {filteredArticles.length}{' '}
              {categorySlug === 'perangkat-pembelajaran'
                ? selectedSub === 'Semua'
                  ? 'perangkat pembelajaran ditemukan'
                  : `perangkat untuk ${selectedSub}`
                : 'artikel ditemukan'}
            </span>
          </div>
        )}

        <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#DCE6F3] rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSortBy('terbaru')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              sortBy === 'terbaru' ? 'bg-[#0A4086] text-white' : 'text-[#4B617D] hover:bg-slate-100'
            }`}
          >
            Terbaru
          </button>
          <button
            type="button"
            onClick={() => setSortBy('populer')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              sortBy === 'populer' ? 'bg-[#0A4086] text-white' : 'text-[#4B617D] hover:bg-slate-100'
            }`}
          >
            Terpopuler
          </button>
        </div>
      </div>

      {/* Article Cards Grid */}
      {filteredArticles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredArticles.map((article) => {
            const meta = CATEGORY_META[article.category];
            const saved = bookmarkedIds.includes(article.id);
            return (
              <article
                key={article.id}
                className="bg-white rounded-xl border border-[#DCE6F3] shadow-xs overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {article.image && (
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article)}
                      className="block w-full aspect-[16/10] overflow-hidden bg-slate-100 cursor-pointer"
                    >
                      <img
                        src={article.image}
                        alt={article.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                  )}
                  <div className="p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#4B617D]">
                      <span className="truncate" style={{ color: meta.textAccent }}>
                        {article.category === 'perangkat-pembelajaran' && article.subcategory
                          ? article.subcategory
                          : meta.label}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Calendar className="w-3 h-3" />
                        {article.date}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-extrabold text-[#062958] leading-snug group-hover:text-[#0A4086]">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(article)}
                        className="text-left cursor-pointer"
                      >
                        {article.title}
                      </button>
                    </h2>
                    <p className="mt-2 text-xs sm:text-[13px] text-[#355070] leading-relaxed line-clamp-3">
                      {article.excerpt}
                    </p>
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(article)}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0A4086] hover:text-[#06326E] cursor-pointer"
                  >
                    <span>Baca Artikel</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(article.id)}
                    aria-label="Simpan artikel"
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      saved
                        ? 'bg-[#FFF5CC] text-[#B45309]'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-[#0A4086]'
                    }`}
                  >
                    <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#DCE6F3] p-10 text-center space-y-2">
          {categorySlug === 'perangkat-pembelajaran' ? (
            <>
              <Layers className="w-9 h-9 text-[#0E5A7A]/40 mx-auto" />
              <p className="text-base font-bold text-[#062958]">
                {selectedSub === 'Semua'
                  ? 'Belum ada perangkat pembelajaran yang diterbitkan.'
                  : `Belum ada perangkat pembelajaran untuk ${selectedSub}.`}
              </p>
              <p className="text-sm text-[#4B617D]">
                Unggah modul ajar, ATP, atau perangkat ajar melalui tombol <strong>Kirim Naskah</strong> atau <strong>Panel Admin</strong> dengan memilih rubrik <strong>Perangkat Pembelajaran</strong> dan mata pelajaran terkait (bisa impor file lokal atau Google Drive).
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-bold text-[#062958]">Belum ada artikel yang cocok.</p>
              <p className="text-sm text-[#4B617D] mt-1">
                Coba kata kunci atau sub-rubrik lain, atau kirimkan naskah baru ke buletin ini.
              </p>
            </>
          )}
        </div>
      )}

      {/* Special Interactive Q&A Panel inside Klinik Pendidikan */}
      {view === 'klinik-pendidikan' && (
        <section className="mt-8 grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-lg font-extrabold text-[#062958] flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#0A4086]" />
              <span>Tanya Jawab Konsultasi Sekolah</span>
            </h2>
            {clinicQuestions.length > 0 ? (
              clinicQuestions.map((cq) => (
                <div
                  key={cq.id}
                  className="bg-white rounded-xl border border-[#DCE6F3] p-5 shadow-xs space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#4B617D]">
                    <span className="text-[#0A4086]">
                      {cq.topic} · {cq.date}
                    </span>
                    <span
                      className={
                        cq.status === 'Terjawab'
                          ? 'text-emerald-700 font-bold'
                          : 'text-amber-700 font-bold'
                      }
                    >
                      {cq.status}
                    </span>
                  </div>
                  <p className="text-[15px] font-bold text-[#062958] leading-snug">
                    “{cq.question}”
                  </p>
                  <p className="text-xs text-[#5B708A]">
                    Ditanyakan oleh: {cq.asker} · {cq.school}
                  </p>
                  {cq.answer && (
                    <div className="mt-3 p-3.5 rounded-lg bg-[#F0F6FD] border border-[#CFE0F5] text-sm text-[#1E3A5F] leading-relaxed">
                      <p className="text-xs font-bold text-[#06326E] mb-1">
                        Tanggapan {cq.responder}:
                      </p>
                      <p>{cq.answer}</p>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="bg-white rounded-xl border border-[#DCE6F3] p-8 text-center space-y-1.5">
                <p className="text-sm font-bold text-[#062958]">
                  Belum ada pertanyaan konsultasi yang ditampilkan.
                </p>
                <p className="text-xs text-[#4B617D]">
                  Ajukan pertanyaan pertama Anda melalui formulir di samping.
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <form
              onSubmit={handleQuestionSubmit}
              className="bg-white rounded-xl border border-[#DCE6F3] p-5 sm:p-6 shadow-xs space-y-3.5 sticky top-4"
            >
              <h3 className="text-base font-extrabold text-[#062958] flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-[#D99B00]" />
                <span>Ajukan Pertanyaan ke Pengawas</span>
              </h3>
              <p className="text-xs text-[#4B617D]">
                Tim Klinik Pendidikan akan menanggapi pertanyaan terkait kurikulum, asesmen, maupun
                manajemen sekolah.
              </p>
              <div>
                <label className="block text-xs font-bold text-[#0F2442] mb-1">Nama Anda *</label>
                <input
                  type="text"
                  value={qAsker}
                  onChange={(e) => setQAsker(e.target.value)}
                  placeholder="Contoh: Ibu Rina, S.Pd."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F2442] mb-1">Asal Sekolah</label>
                <input
                  type="text"
                  value={qSchool}
                  onChange={(e) => setQSchool(e.target.value)}
                  placeholder="Contoh: SDN 1 Selong"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F2442] mb-1">Topik</label>
                <select
                  value={qTopic}
                  onChange={(e) => setQTopic(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
                >
                  <option>Kurikulum</option>
                  <option>Asesmen</option>
                  <option>Rapor Pendidikan</option>
                  <option>Komunitas Belajar</option>
                  <option>Literasi & Numerasi</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F2442] mb-1">
                  Pertanyaan Anda *
                </label>
                <textarea
                  rows={4}
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Tuliskan kendala atau pertanyaan Anda secara ringkas..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-sm font-bold cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Kirim Pertanyaan</span>
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}

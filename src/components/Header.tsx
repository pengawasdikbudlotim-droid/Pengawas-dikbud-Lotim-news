import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  FileText,
  Globe,
  GraduationCap,
  Home,
  Image as ImageIcon,
  Info,
  Layers,
  Lightbulb,
  MapPin,
  Menu,
  Newspaper,
  Search,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { LenteraLogo, LotimEmblem } from './BrandMark';
import { Article, NavView } from '../types/bulletin';
import { CATEGORY_META, PERANGKAT_SUBJECTS } from '../data/bulletinData';

interface HeaderProps {
  activeView: NavView;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onNavigate: (view: NavView, subcategory?: string) => void;
  onOpenArticle: (article: Article) => void;
  articles: Article[];
  bookmarkCount: number;
  isAdmin: boolean;
  isSignedIn: boolean;
}

interface NavItemConfig {
  id: NavView;
  label: string;
  icon: typeof Home;
  wideDropdown?: boolean;
  dropdown?: { label: string; target: NavView; subcategory?: string }[];
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  {
    id: 'kabar-pendidikan',
    label: 'Kabar Pendidikan',
    icon: Newspaper,
    dropdown: [
      { label: 'Semua Kabar', target: 'kabar-pendidikan', subcategory: 'Semua' },
      { label: 'Berita Dinas', target: 'kabar-pendidikan', subcategory: 'Berita Dinas' },
      { label: 'Prestasi Sekolah', target: 'kabar-pendidikan', subcategory: 'Prestasi Sekolah' },
      { label: 'Agenda Pengawas', target: 'kabar-pendidikan', subcategory: 'Agenda Pengawas' },
    ],
  },
  {
    id: 'suara-pengawas',
    label: 'Suara Pengawas',
    icon: ShieldCheck,
    dropdown: [
      { label: 'Semua Gagasan', target: 'suara-pengawas', subcategory: 'Semua' },
      { label: 'Opini & Esai', target: 'suara-pengawas', subcategory: 'Opini & Esai' },
      { label: 'Refleksi Supervisi', target: 'suara-pengawas', subcategory: 'Refleksi Supervisi' },
      { label: 'Kepemimpinan', target: 'suara-pengawas', subcategory: 'Kepemimpinan' },
    ],
  },
  {
    id: 'regulasi-pendidikan',
    label: 'Ragam Berita',
    icon: Globe,
    dropdown: [
      { label: 'Semua Ragam Berita', target: 'regulasi-pendidikan', subcategory: 'Semua' },
      { label: 'Fenomena Sosial', target: 'regulasi-pendidikan', subcategory: 'Fenomena Sosial' },
      { label: 'Budaya & Kearifan Lokal', target: 'regulasi-pendidikan', subcategory: 'Budaya & Kearifan Lokal' },
      { label: 'Isu Umum', target: 'regulasi-pendidikan', subcategory: 'Isu Umum' },
    ],
  },
  {
    id: 'praktik-baik',
    label: 'Praktik Baik',
    icon: Trophy,
    dropdown: [
      { label: 'Semua Praktik Baik', target: 'praktik-baik', subcategory: 'Semua' },
      { label: 'Manajemen Sekolah', target: 'praktik-baik', subcategory: 'Manajemen Sekolah' },
      { label: 'Digitalisasi', target: 'praktik-baik', subcategory: 'Digitalisasi' },
      { label: 'Budaya Literasi', target: 'praktik-baik', subcategory: 'Budaya Literasi' },
    ],
  },
  {
    id: 'inspirasi-guru',
    label: 'Inspirasi Guru',
    icon: Lightbulb,
    dropdown: [
      { label: 'Semua Inspirasi', target: 'inspirasi-guru', subcategory: 'Semua' },
      { label: 'Komunitas Belajar', target: 'inspirasi-guru', subcategory: 'Komunitas Belajar' },
      { label: 'Cerita Kelas', target: 'inspirasi-guru', subcategory: 'Cerita Kelas' },
    ],
  },
  {
    id: 'perangkat-pembelajaran',
    label: 'Perangkat',
    icon: Layers,
    wideDropdown: true,
    dropdown: [
      { label: `Semua Perangkat (${PERANGKAT_SUBJECTS.length} Kategori)`, target: 'perangkat-pembelajaran', subcategory: 'Semua' },
      ...PERANGKAT_SUBJECTS.map((subj) => ({
        label: subj,
        target: 'perangkat-pembelajaran' as NavView,
        subcategory: subj,
      })),
    ],
  },
  {
    id: 'klinik-pendidikan',
    label: 'Klinik Pendidikan',
    icon: GraduationCap,
  },
  {
    id: 'ebulletin',
    label: 'E-Buletin',
    icon: BookOpen,
  },
  {
    id: 'galeri',
    label: 'Galeri',
    icon: ImageIcon,
  },
  {
    id: 'referensi',
    label: 'Referensi',
    icon: FileText,
  },
  {
    id: 'tentang',
    label: 'Tentang Kami',
    icon: Info,
  },
];

export function Header({
  activeView,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  onOpenArticle,
  articles,
  bookmarkCount,
  isAdmin,
  isSignedIn,
}: HeaderProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const quickMatches = searchQuery.trim()
    ? articles
        .filter((a) => {
          const q = searchQuery.toLowerCase();
          return (
            a.title.toLowerCase().includes(q) ||
            a.excerpt.toLowerCase().includes(q) ||
            a.author.name.toLowerCase().includes(q) ||
            CATEGORY_META[a.category].label.toLowerCase().includes(q)
          );
        })
        .slice(0, 4)
    : [];

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearchFocused(false);
      onSearchSubmit(searchQuery.trim());
    }
  };

  return (
    <header className="w-full no-print">
      {/* 1. Top Navy Utility Strip */}
      <div className="bg-[#06326E] text-white">
        <div className="max-w-[1360px] mx-auto px-4 md:px-6 h-11 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs md:text-[13px] font-medium min-w-0">
            <MapPin className="w-4 h-4 text-[#F8C924] shrink-0" />
            <span className="truncate">Kabupaten Lombok Timur, Nusa Tenggara Barat</span>
          </div>

          <div className="flex items-center gap-3 md:gap-4 shrink-0">
            <div className="hidden lg:flex items-center gap-2 text-[13px] text-white/95 whitespace-nowrap">
              <Calendar className="w-4 h-4 text-white/85" />
              <span>
                {new Date().toLocaleDateString('id-ID', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>

            <span className="hidden lg:block h-4 w-px bg-white/30" aria-hidden="true" />

            <div ref={searchRef} className="relative">
              <form onSubmit={handleFormSubmit} className="flex items-center">
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Cari artikel..."
                  aria-label="Cari artikel di Lentera Edu Lotim"
                  className="w-36 sm:w-52 md:w-64 h-8 bg-white text-[#0F2442] placeholder:text-slate-500 text-xs md:text-[13px] px-3 rounded-l-md focus:outline-none focus:ring-2 focus:ring-[#F8C924]"
                />
                <button
                  type="submit"
                  aria-label="Cari"
                  className="h-8 px-3 bg-[#0A4D9B] hover:bg-[#0E62C7] text-white rounded-r-md flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              {/* Live Search Suggestions Dropdown */}
              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white text-[#0F2442] rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50">
                  {quickMatches.length > 0 ? (
                    <>
                      <div className="px-3.5 py-2 bg-[#F4F8FD] border-b border-slate-200 text-xs font-semibold text-[#06326E]">
                        Hasil Pencarian Cepat
                      </div>
                      <ul className="divide-y divide-slate-100">
                        {quickMatches.map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSearchFocused(false);
                                onOpenArticle(item);
                              }}
                              className="w-full text-left px-3.5 py-2.5 hover:bg-[#EEF5FD] flex items-start gap-2.5 transition-colors cursor-pointer"
                            >
                              {item.image && (
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-9 rounded object-cover shrink-0 mt-0.5 bg-slate-100"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#0F2442] line-clamp-2 leading-snug">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-[#4B617D] mt-0.5">
                                  {CATEGORY_META[item.category].label} · {item.date}
                                </p>
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchFocused(false);
                          onSearchSubmit(searchQuery.trim());
                        }}
                        className="w-full py-2 text-center text-xs font-semibold text-[#0A4086] bg-[#F4F8FD] hover:bg-[#E4EFFC] transition-colors cursor-pointer"
                      >
                        Lihat semua hasil untuk “{searchQuery.trim()}”
                      </button>
                    </>
                  ) : (
                    <div className="p-4 text-xs text-slate-600 text-center">
                      Tidak ditemukan artikel untuk “{searchQuery.trim()}”.
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`h-8 px-2.5 sm:px-3 rounded-md text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'admin' || isAdmin
                  ? 'bg-[#F8C924] text-[#06326E]'
                  : 'bg-white/12 hover:bg-white/22 text-white border border-white/20'
              }`}
              title="Masuk ke Panel Pengelola Buletin"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {isAdmin ? 'Panel Admin' : isSignedIn ? 'Akun' : 'Admin'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Masthead Watercolor Banner with Rinjani Silhouettes */}
      <div className="relative overflow-hidden lentera-masthead-bg border-b border-[#CFE0F5]">
        {/* Decorative subtle Mount Rinjani SVG silhouette on right */}
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
          aria-hidden="true"
        >
          <path
            d="M780 160 L920 96 L985 118 L1110 42 L1195 92 L1275 56 L1380 108 L1440 84 L1440 160 Z"
            fill="#8BB8E8"
          />
          <path
            d="M960 160 L1085 78 L1165 112 L1255 68 L1340 118 L1440 96 L1440 160 Z"
            fill="#6DA3DE"
            fillOpacity="0.45"
          />
          <path
            d="M0 160 L110 120 L240 145 L390 126 L560 160 Z"
            fill="#C7E0FA"
            fillOpacity="0.55"
          />
        </svg>

        <div className="relative max-w-[1360px] mx-auto px-4 md:px-6 pt-3.5 pb-8 md:pt-4 md:pb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-h-[126px] md:min-h-[138px]">
          {/* Top-Left Corner: Lombok Timur Emblem */}
          <div className="absolute top-2.5 left-3.5 sm:left-4 md:top-3 md:left-6 z-10">
            <LotimEmblem size="sm" />
          </div>

          {/* Left: Brand Lockup */}
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            className="flex items-center gap-2.5 sm:gap-3.5 md:gap-4 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0A4086] rounded-lg pl-10 sm:pl-12 md:pl-14 pt-0.5 lg:pt-0"
          >
            <LenteraLogo size="lg" />
            <div>
              <div className="text-[26px] sm:text-[36px] md:text-[42px] font-extrabold tracking-tight leading-none">
                <span className="text-[#083473]">LENTERA</span>{' '}
                <span className="text-[#EAB308]">EDU LOTIM</span>
              </div>
              <p className="text-[11px] sm:text-sm md:text-[15px] italic font-semibold text-[#0B3B78] mt-1 tracking-tight">
                Literasi, Informasi, dan Transformasi Pendidikan
              </p>
            </div>
          </button>

          {/* Right: Editorial Script Motto + Golden Brush Swoosh */}
          <div className="hidden xl:flex flex-col items-end shrink-0 relative pb-4 pr-0">
            <p className="font-editorial italic font-bold text-[21px] leading-[1.18] text-[#093A7A] text-right">
              Inspirasi, Informasi,
              <br />
              dan Transformasi Pendidikan.
            </p>
            <svg viewBox="0 0 260 22" className="w-56 h-4 mt-0.5" aria-hidden="true">
              <path
                d="M12 19 Q120 2 248 6 Q130 13 12 19 Z"
                fill="#F8C924"
              />
            </svg>
          </div>

          {/* Bottom-Right Corner: Artistic Credit */}
          <p className="absolute right-4 bottom-2 md:right-6 md:bottom-2.5 text-right font-artistic italic text-[11px] sm:text-[12px] md:text-[13px] tracking-[0.02em] leading-none z-10">
            <span className="text-[#0B3B78]/85 font-medium">Organized by: </span>
            <span className="text-[#083473] font-semibold">
              Pengawas DIKBUD Kab. Lombok Timur
            </span>
          </p>
        </div>
      </div>

      {/* 3. Primary Navigation Bar */}
      <div className="bg-[#EEF3F9] pt-2 pb-1">
        <div className="max-w-[1360px] mx-auto px-4 md:px-6">
          <nav
            ref={navRef}
            aria-label="Navigasi utama buletin"
            className="bg-[#0A4086] rounded-lg shadow-sm text-white relative z-40"
          >
            {/* Mobile bar toggle */}
            <div className="flex lg:hidden items-center justify-between px-3 py-2">
              <button
                type="button"
                onClick={() => onNavigate('beranda')}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#F8C924] text-[#06326E] text-sm font-bold cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Beranda</span>
              </button>
              <div className="flex items-center gap-2">
                {bookmarkCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate('tersimpan')}
                    className="px-2.5 py-1.5 rounded-md bg-white/10 text-xs font-semibold cursor-pointer"
                  >
                    Tersimpan ({bookmarkCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileOpen((prev) => !prev)}
                  aria-label="Buka menu navigasi"
                  className="p-2 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Desktop single-row menu matching reference */}
            <ul className="hidden lg:flex items-center justify-between px-1.5 min-h-[46px] gap-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                const isOpen = openMenuId === item.id;

                return (
                  <li
                    key={item.id}
                    className="relative"
                    onMouseEnter={() => item.dropdown && setOpenMenuId(item.id)}
                    onMouseLeave={() => item.dropdown && setOpenMenuId(null)}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        onNavigate(item.id);
                      }}
                      className={`flex items-center gap-1 px-2 xl:px-2.5 py-2.5 text-[11.5px] xl:text-[12.5px] font-semibold whitespace-nowrap shrink-0 rounded-md transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#F8C924] text-[#06326E] font-bold shadow-inner'
                          : 'text-white hover:bg-white/12'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                      {item.dropdown && (
                        <ChevronDown
                          className={`w-3 h-3 opacity-80 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      )}
                    </button>

                    {item.dropdown && isOpen && (
                      <div
                        className={`absolute top-full pt-1 z-50 ${
                          item.wideDropdown ? 'left-1/2 -translate-x-1/2 w-[480px]' : 'left-0 w-52'
                        }`}
                      >
                        <ul
                          className={`bg-white text-[#0F2442] rounded-lg shadow-xl border border-slate-200 py-1.5 overflow-hidden ${
                            item.wideDropdown ? 'grid grid-cols-2 px-1.5 gap-x-1' : ''
                          }`}
                        >
                          {item.dropdown.map((sub, idx) => (
                            <li
                              key={sub.label}
                              className={item.wideDropdown && idx === 0 ? 'col-span-2 border-b border-slate-100 mb-1 pb-1' : ''}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onNavigate(sub.target, sub.subcategory);
                                }}
                                className={`w-full text-left px-3 py-2 text-[12.5px] rounded-md hover:bg-[#EBF4FF] hover:text-[#0A4086] transition-colors cursor-pointer ${
                                  item.wideDropdown && idx === 0
                                    ? 'font-bold text-[#0E5A7A]'
                                    : 'font-medium'
                                }`}
                              >
                                {sub.label}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Mobile dropdown drawer */}
            {mobileOpen && (
              <div className="lg:hidden border-t border-white/15 px-3 py-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onNavigate(item.id);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-semibold text-left cursor-pointer ${
                        isActive
                          ? 'bg-[#F8C924] text-[#06326E]'
                          : 'text-white hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}

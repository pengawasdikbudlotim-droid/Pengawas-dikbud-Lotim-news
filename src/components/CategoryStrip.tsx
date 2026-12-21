import {
  ArrowRight,
  Layers,
  Lightbulb,
  Newspaper,
  Scale,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { CATEGORY_META, PERANGKAT_SUBJECTS } from '../data/bulletinData';
import { CategorySlug } from '../types/bulletin';

interface CategoryStripProps {
  onSelectCategory: (slug: CategorySlug, subcategory?: string) => void;
}

const FEATURED_CATEGORIES: { slug: CategorySlug; icon: typeof Newspaper }[] = [
  { slug: 'kabar-pendidikan', icon: Newspaper },
  { slug: 'suara-pengawas', icon: ShieldCheck },
  { slug: 'regulasi-pendidikan', icon: Scale },
  { slug: 'praktik-baik', icon: Trophy },
  { slug: 'inspirasi-guru', icon: Lightbulb },
];

const HIGHLIGHT_SUBJECTS = [
  'Bahasa Indonesia',
  'Matematika',
  'IPA (Ilmu Pengetahuan Alam)',
  'IPS (Ilmu Pengetahuan Sosial)',
  'IPAS (SD/MI)',
  'Bahasa Inggris',
  'Informatika',
  'Muatan Lokal / Bahasa Sasak',
];

export function CategoryStrip({ onSelectCategory }: CategoryStripProps) {
  const perangkatMeta = CATEGORY_META['perangkat-pembelajaran'];

  return (
    <div className="space-y-3.5">
      <section aria-label="Kategori rubrik utama" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {FEATURED_CATEGORIES.map(({ slug, icon: Icon }) => {
          const meta = CATEGORY_META[slug];
          return (
            <button
              key={slug}
              type="button"
              onClick={() => onSelectCategory(slug)}
              style={{
                background: `linear-gradient(135deg, ${meta.colorFrom} 0%, ${meta.colorTo} 100%)`,
              }}
              className="group relative rounded-xl overflow-hidden text-left p-3.5 min-h-[138px] flex flex-col justify-between shadow-sm hover:shadow-lg transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#06326E]"
            >
              {/* Right-side blended photo graphic from cropped assets */}
              {meta.texture && (
                <img
                  src={meta.texture}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute right-0 bottom-0 h-[72%] w-[52%] object-cover object-center opacity-90 lentera-tex-mask group-hover:scale-105 transition-transform duration-300"
                />
              )}
              {/* Subtle top gloss */}
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/12 via-transparent to-black/15"
                aria-hidden="true"
              />

              <div className="relative z-10 flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-white/18 backdrop-blur-xs flex items-center justify-center shrink-0 text-white border border-white/20">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-[15px] md:text-[16px] font-extrabold text-white leading-tight drop-shadow-xs">
                  {meta.label}
                </h2>
              </div>

              <p className="relative z-10 text-[12px] font-medium text-white/95 leading-snug max-w-[140px] pr-2 drop-shadow-xs">
                {meta.shortDesc}
              </p>
            </button>
          );
        })}
      </section>

      {/* Dedicated Perangkat Pembelajaran quick-jump hub bar */}
      <section
        aria-label="Rubrik Perangkat Pembelajaran per Mata Pelajaran"
        className="bg-white rounded-xl border border-[#CFE0F5] shadow-xs overflow-hidden"
      >
        <div
          style={{
            background: `linear-gradient(90deg, ${perangkatMeta.colorFrom} 0%, ${perangkatMeta.colorTo} 100%)`,
          }}
          className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-white"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-white/18 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4 text-[#F8C924]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[14px] sm:text-[15px] font-extrabold leading-tight truncate">
                Gudang File Perangkat Pembelajaran
              </h2>
              <p className="text-[11px] text-white/90 truncate">
                {PERANGKAT_SUBJECTS.length} mata pelajaran: unduh Modul Ajar, ATP, CP, LKPD &amp; perangkat siap pakai
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectCategory('perangkat-pembelajaran', 'Semua')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F8C924] hover:bg-[#FFD94A] text-[#06326E] text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer shrink-0"
          >
            <span>Lihat {PERANGKAT_SUBJECTS.length} Mapel</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="px-3.5 py-2.5 flex flex-wrap items-center gap-1.5 bg-[#F7FBFD]">
          {HIGHLIGHT_SUBJECTS.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => onSelectCategory('perangkat-pembelajaran', subj)}
              className="px-2.5 py-1 rounded-md bg-white hover:bg-[#0E5A7A] border border-[#CFE0F5] hover:border-[#0E5A7A] text-[11.5px] font-semibold text-[#0E5A7A] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {subj.replace(' (Ilmu Pengetahuan Alam)', '').replace(' (Ilmu Pengetahuan Sosial)', '').replace(' (SD/MI)', '').replace('Muatan Lokal / ', '')}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

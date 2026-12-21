import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  List,
  Maximize2,
  Minimize2,
  Printer,
  X,
} from 'lucide-react';
import { EBulletinEdition, MagazinePage } from '../types/bulletin';
import { LenteraLogo, LotimEmblem } from './BrandMark';

interface EBulletinReaderModalProps {
  edition: EBulletinEdition | null;
  onClose: () => void;
}

function MagazinePageSheet({
  page,
  edition,
  onJumpPage,
}: {
  page: MagazinePage;
  edition: EBulletinEdition;
  onJumpPage: (index: number) => void;
}) {
  if (page.type === 'cover') {
    return (
      <div className="h-full flex flex-col justify-between bg-gradient-to-br from-[#F7FBFF] via-white to-[#DCEAFB] p-6 sm:p-8 text-[#06326E]">
        <div className="flex items-center justify-between border-b border-[#06326E]/15 pb-3">
          <div className="flex items-center gap-2">
            <LenteraLogo size="sm" />
            <div>
              <div className="text-lg font-extrabold leading-none">
                LENTERA <span className="text-[#D99B00]">EDU LOTIM</span>
              </div>
              <p className="text-[10px] font-semibold italic text-[#0A4086]">
                Pengawas DIKBUD Kabupaten Lombok Timur
              </p>
            </div>
          </div>
          <LotimEmblem />
        </div>

        <div className="my-5 text-center space-y-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0A4086]">
            {edition.editionLabel} · {edition.releaseDate}
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#062958] leading-tight text-balance">
            “{edition.title}”
          </h2>
          {page.image && (
            <div className="mx-auto max-w-[230px] rounded-xl overflow-hidden shadow-md border-2 border-white">
              <img
                src={page.image}
                alt={edition.title}
                referrerPolicy="no-referrer"
                className="w-full h-40 object-cover"
              />
            </div>
          )}
          <p className="text-xs sm:text-sm text-[#355070] max-w-sm mx-auto leading-relaxed">
            {edition.themeQuote}
          </p>
        </div>

        <div className="flex items-center justify-between text-[11px] font-semibold text-[#4B617D] border-t border-[#06326E]/15 pt-3">
          <span>Majalah Digital Kepengawasan</span>
          <span className="tabular-nums">Halaman 01</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col justify-between bg-white p-6 sm:p-8 text-[#0F2442]">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 text-[11px] font-bold text-[#0A4086]">
          <span>{page.sectionLabel}</span>
          <span className="text-slate-500">{edition.editionLabel}</span>
        </div>

        <h3 className="font-editorial mt-4 text-xl sm:text-2xl font-bold text-[#062958] leading-snug">
          {page.heading}
        </h3>
        {page.subheading && (
          <p className="mt-1 text-xs font-semibold text-[#4B617D]">{page.subheading}</p>
        )}

        {page.image && (
          <figure className="mt-4">
            <img
              src={page.image}
              alt={page.heading}
              referrerPolicy="no-referrer"
              className="w-full h-36 sm:h-40 object-cover rounded-lg bg-slate-100"
            />
            {page.caption && (
              <figcaption className="mt-1.5 text-[11px] italic text-slate-500 font-editorial">
                {page.caption}
              </figcaption>
            )}
          </figure>
        )}

        <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-[#243B53]">
          {page.body.map((text, idx) => (
            <p key={idx} className={idx === 0 && page.type === 'editorial' ? 'drop-cap' : undefined}>
              {text}
            </p>
          ))}
        </div>

        {page.quote && (
          <blockquote className="mt-4 py-3 border-y border-[#0A4086]/20 text-center">
            <p className="font-editorial italic text-sm sm:text-[15px] text-[#06326E]">
              {page.quote}
            </p>
          </blockquote>
        )}

        {page.highlightBox && (
          <div className="mt-4 p-4 rounded-xl bg-[#F2F7FD] border border-[#D4E3F6]">
            <p className="text-xs font-extrabold text-[#06326E] mb-2">
              {page.highlightBox.title}
            </p>
            <ul className="space-y-1.5 text-xs text-[#1E3A5F]">
              {page.highlightBox.items.map((item, idx) => (
                <li key={idx}>
                  {page.type === 'toc' && idx < edition.pages.length ? (
                    <button
                      type="button"
                      onClick={() => onJumpPage(idx + 2 < edition.pages.length ? idx + 2 : edition.pages.length - 1)}
                      className="text-left hover:text-[#0A4086] hover:underline font-medium cursor-pointer"
                    >
                      {item}
                    </button>
                  ) : (
                    <span>• {item}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-5 pt-2.5 border-t border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-500">
        <span>Lentera Edu Lotim</span>
        <span className="tabular-nums">Halaman {String(page.pageNumber).padStart(2, '0')}</span>
      </div>
    </div>
  );
}

export function EBulletinReaderModal({ edition, onClose }: EBulletinReaderModalProps) {
  const [spreadStart, setSpreadStart] = useState(0);
  const [showToc, setShowToc] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!edition) return;
    setSpreadStart(0);
    setShowToc(false);
  }, [edition]);

  useEffect(() => {
    if (!edition) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setSpreadStart((prev) => (prev + 2 < edition.pages.length ? prev + 2 : prev));
      }
      if (e.key === 'ArrowLeft') {
        setSpreadStart((prev) => (prev - 2 >= 0 ? prev - 2 : 0));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [edition, onClose]);

  if (!edition) return null;

  const leftPage = edition.pages[spreadStart];
  const rightPage = edition.pages[spreadStart + 1];
  const canPrev = spreadStart > 0;
  const canNext = spreadStart + 2 < edition.pages.length;

  const jumpToPage = (pageIndex: number) => {
    const evenIndex = pageIndex % 2 === 0 ? pageIndex : pageIndex - 1;
    setSpreadStart(Math.max(0, Math.min(evenIndex, edition.pages.length - 1)));
    setShowToc(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#041834]/90 backdrop-blur-sm flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={`Pembaca E-Buletin ${edition.editionLabel}`}
    >
      {/* Top reader toolbar */}
      <div className="bg-[#06326E] border-b border-white/15 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 text-white shrink-0 no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          <BookOpen className="w-5 h-5 text-[#F8C924] shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm sm:text-[15px] font-extrabold truncate">
              {edition.editionLabel} — “{edition.title}”
            </h2>
            <p className="text-[11px] text-white/75 tabular-nums">
              Menampilkan halaman {leftPage?.pageNumber ?? 1}
              {rightPage ? `–${rightPage.pageNumber}` : ''} dari {edition.pages.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowToc((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              showToc ? 'bg-[#F8C924] text-[#06326E]' : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            <List className="w-4 h-4" />
            <span className="hidden sm:inline">Daftar Halaman</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="hidden md:flex p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            title={expanded ? 'Ukuran normal' : 'Perbesar spread'}
            aria-label="Ubah ukuran tampilan majalah"
          >
            {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="hidden sm:flex p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            title="Cetak edisi ini"
            aria-label="Cetak e-buletin"
          >
            <Printer className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/25 transition-colors cursor-pointer"
            aria-label="Tutup pembaca E-Buletin"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Spread Viewport */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-3 sm:p-6 relative">
        {/* Floating TOC drawer */}
        {showToc && (
          <div className="absolute left-4 top-4 z-30 w-64 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden text-[#0F2442]">
            <div className="px-4 py-2.5 bg-[#0A4086] text-white text-xs font-bold">
              Navigasi Halaman Edisi
            </div>
            <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {edition.pages.map((p, idx) => (
                <li key={p.pageNumber}>
                  <button
                    type="button"
                    onClick={() => jumpToPage(idx)}
                    className={`w-full text-left px-4 py-2.5 text-xs hover:bg-[#EBF4FF] transition-colors cursor-pointer ${
                      idx === spreadStart || idx === spreadStart + 1
                        ? 'bg-[#FFF7D6] font-bold text-[#06326E]'
                        : 'text-slate-700'
                    }`}
                  >
                    <span className="tabular-nums font-bold mr-2">
                      Hal. {String(p.pageNumber).padStart(2, '0')}
                    </span>
                    <span>{p.sectionLabel}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Two-page magazine spread */}
        <div
          className={`w-full relative ${
            expanded ? 'max-w-[1280px]' : 'max-w-[1040px]'
          } transition-all duration-200`}
        >
          <div className="magazine-spread-shadow rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[540px] md:min-h-[600px] bg-white relative">
            {leftPage && (
              <div className="border-b lg:border-b-0 lg:border-r border-slate-200">
                <MagazinePageSheet
                  page={leftPage}
                  edition={edition}
                  onJumpPage={jumpToPage}
                />
              </div>
            )}
            {rightPage ? (
              <div>
                <MagazinePageSheet
                  page={rightPage}
                  edition={edition}
                  onJumpPage={jumpToPage}
                />
              </div>
            ) : (
              <div className="hidden lg:flex flex-col items-center justify-center bg-[#F4F8FD] p-10 text-center text-[#4B617D]">
                <LenteraLogo size="lg" />
                <p className="mt-4 font-editorial italic text-lg text-[#06326E]">
                  Akhir Edisi · Terima Kasih Telah Membaca
                </p>
              </div>
            )}
            {/* Subtle center binding shadow on desktop */}
            <div className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 book-gutter" />
          </div>
        </div>
      </div>

      {/* Bottom Flip Controls */}
      <div className="bg-[#062958] border-t border-white/10 px-4 py-3 flex items-center justify-center gap-4 text-white shrink-0 no-print">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => setSpreadStart((prev) => Math.max(0, prev - 2))}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/12 hover:bg-white/22 disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-bold transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Halaman Sebelumnya</span>
        </button>

        <div className="hidden sm:flex items-center gap-1.5">
          {Array.from({ length: Math.ceil(edition.pages.length / 2) }).map((_, idx) => {
            const target = idx * 2;
            const active = target === spreadStart;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSpreadStart(target)}
                aria-label={`Buka bentangan halaman ${target + 1}`}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  active ? 'w-7 bg-[#F8C924]' : 'w-2.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          disabled={!canNext}
          onClick={() => setSpreadStart((prev) => prev + 2)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F8C924] hover:bg-[#FFD94A] text-[#06326E] disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
        >
          <span>Halaman Berikutnya</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Calendar,
  Check,
  Clock,
  Eye,
  Printer,
  Share2,
  User,
  X,
} from 'lucide-react';
import { Article } from '../types/bulletin';
import { CATEGORY_META } from '../data/bulletinData';

interface ArticleReaderModalProps {
  article: Article | null;
  relatedArticles: Article[];
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onClose: () => void;
  onOpenArticle: (article: Article) => void;
}

export function ArticleReaderModal({
  article,
  relatedArticles,
  isBookmarked,
  onToggleBookmark,
  onClose,
  onOpenArticle,
}: ArticleReaderModalProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!article) return;
    setProgress(0);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [article, onClose]);

  if (!article) return null;

  const meta = CATEGORY_META[article.category];
  const proseSizeClass =
    fontScale === 'sm'
      ? 'text-[15px] leading-[1.75]'
      : fontScale === 'lg'
        ? 'text-[19px] leading-[1.85]'
        : 'text-[16.5px] leading-[1.8]';

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const total = el.scrollHeight - el.clientHeight;
    setProgress(total > 0 ? Math.min(100, (el.scrollTop / total) * 100) : 0);
  };

  const handleShare = () => {
    const text = `${article.title} — Lentera Edu Lotim (${window.location.href})`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#041D3F]/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Sticky reader toolbar */}
        <div className="relative bg-[#06326E] text-white px-4 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0 no-print">
          <div className="flex items-center gap-2 text-xs sm:text-[13px] font-semibold min-w-0">
            <span className="text-[#F8C924] shrink-0">{meta.label}</span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <span className="truncate opacity-90">{article.subcategory}</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:flex items-center bg-white/10 rounded-md p-0.5 text-xs font-bold">
              {(['sm', 'md', 'lg'] as const).map((sz, i) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontScale(sz)}
                  className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                    fontScale === sz ? 'bg-[#F8C924] text-[#06326E]' : 'text-white/90 hover:bg-white/10'
                  }`}
                  aria-label={`Ukuran huruf ${i === 0 ? 'kecil' : i === 1 ? 'sedang' : 'besar'}`}
                >
                  {i === 0 ? 'A-' : i === 1 ? 'A' : 'A+'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onToggleBookmark(article.id)}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isBookmarked ? 'bg-[#F8C924] text-[#06326E]' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title={isBookmarked ? 'Hapus dari tersimpan' : 'Simpan artikel'}
              aria-label="Simpan artikel"
            >
              <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Salin tautan artikel"
              aria-label="Bagikan artikel"
            >
              {copied ? <Check className="w-4 h-4 text-[#F8C924]" /> : <Share2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:flex p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Cetak artikel"
              aria-label="Cetak artikel"
            >
              <Printer className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors cursor-pointer"
              aria-label="Tutup pembaca artikel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Reading progress hairline */}
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/15">
            <div
              className="h-full bg-[#F8C924] transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Scrollable editorial content */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="overflow-y-auto px-5 sm:px-10 md:px-14 py-7 sm:py-9 bg-[#FCFDFE]"
        >
          <article className="max-w-2xl mx-auto">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#4B617D]">
              <span style={{ color: meta.textAccent }}>{meta.label}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {article.date}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {article.readTime}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Eye className="w-3.5 h-3.5" />
                {article.views.toLocaleString('id-ID')} pembaca
              </span>
            </div>

            <h1
              id="reader-title"
              className="font-editorial mt-3 text-2xl sm:text-3xl md:text-[36px] font-bold text-[#062958] leading-[1.18] tracking-tight text-balance"
            >
              {article.title}
            </h1>

            <p className="mt-3 text-base sm:text-[17px] text-[#355070] leading-relaxed font-medium">
              {article.excerpt}
            </p>

            {/* Author Byline */}
            <div className="mt-5 py-3.5 border-y border-slate-200 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#0A4086] text-[#F8C924] flex items-center justify-center shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0F2442]">{article.author.name}</p>
                <p className="text-xs text-[#4B617D]">
                  {article.author.role} · {article.author.region}
                </p>
              </div>
            </div>

            {/* Lead Photo */}
            <figure className="mt-6">
              <img
                src={article.image}
                alt={article.title}
                referrerPolicy="no-referrer"
                className="w-full aspect-[16/9] object-cover rounded-xl bg-slate-100"
              />
              <figcaption className="mt-2 text-xs italic text-[#5B708A] font-editorial">
                Dokumentasi Redaksi Lentera Edu Lotim — {article.author.region} ({article.date}).
              </figcaption>
            </figure>

            {/* Body Paragraphs */}
            <div className={`mt-7 space-y-5 text-[#1F334D] ${proseSizeClass}`}>
              {article.paragraphs.map((para, idx) => (
                <p key={idx} className={idx === 0 ? 'drop-cap' : undefined}>
                  {para}
                </p>
              ))}
            </div>

            {/* Editorial Pull Quote (top/bottom hairline, no thick left bar) */}
            {article.pullQuote && (
              <blockquote className="my-8 py-6 px-4 border-y border-[#0A4086]/25 text-center">
                <p className="font-editorial italic text-xl sm:text-2xl text-[#06326E] leading-snug">
                  “{article.pullQuote}”
                </p>
              </blockquote>
            )}

            {/* Key Takeaways Box */}
            {article.keyTakeaways && article.keyTakeaways.length > 0 && (
              <section className="mt-7 p-5 rounded-xl bg-[#F0F6FD] border border-[#CFE0F5]">
                <h2 className="text-sm font-extrabold text-[#06326E]">Poin Penting Redaksi</h2>
                <ul className="mt-2.5 space-y-2 text-sm text-[#1E3A5F]">
                  {article.keyTakeaways.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-extrabold text-[#0A4086] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Related Stories */}
            {relatedArticles.length > 0 && (
              <section className="mt-10 pt-7 border-t border-slate-200 no-print">
                <h2 className="text-base font-extrabold text-[#06326E] mb-4">
                  Baca Juga di Lentera Edu Lotim
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {relatedArticles.slice(0, 2).map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onOpenArticle(rel)}
                      className="text-left group flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:border-[#0A4086]/40 hover:bg-[#F5F9FF] transition-colors cursor-pointer"
                    >
                      <img
                        src={rel.image}
                        alt={rel.title}
                        referrerPolicy="no-referrer"
                        className="w-20 h-16 rounded-lg object-cover shrink-0 bg-slate-100"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#0A4086]">
                          {CATEGORY_META[rel.category].label}
                        </p>
                        <h3 className="text-[13px] font-bold text-[#0F2442] group-hover:text-[#0A4086] line-clamp-2 leading-snug mt-0.5">
                          {rel.title}
                        </h3>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}

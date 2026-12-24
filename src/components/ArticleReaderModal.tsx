import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Calendar,
  Check,
  Clock,
  Copy,
  Eye,
  Link2,
  MessageCircle,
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
  mode?: 'modal' | 'page';
}

export function ArticleReaderModal({
  article,
  relatedArticles,
  isBookmarked,
  onToggleBookmark,
  onClose,
  onOpenArticle,
  mode = 'modal',
}: ArticleReaderModalProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [shareOpen, setShareOpen] = useState(false);
  const [copiedMode, setCopiedMode] = useState<'link' | 'text' | null>(null);

  const isPage = mode === 'page';

  useEffect(() => {
    if (!article) return;
    setProgress(0);
    setShareOpen(false);
    setCopiedMode(null);
    if (isPage) {
      window.scrollTo({ top: 0 });
    } else if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    const prevTitle = document.title;
    document.title = `${article.title} — LENTERA EDU LOTIM`;
    return () => {
      document.title = prevTitle;
    };
  }, [article, isPage]);

  useEffect(() => {
    if (!article || !isPage) return;
    const onWinScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
    };
    window.addEventListener('scroll', onWinScroll, { passive: true });
    return () => window.removeEventListener('scroll', onWinScroll);
  }, [article, isPage]);

  useEffect(() => {
    if (!article) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (shareOpen) {
          setShareOpen(false);
        } else if (!isPage) {
          onClose();
        }
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setShareOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [article, onClose, shareOpen, isPage]);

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

  const buildShareUrl = () => {
    const shareUrl = new URL(window.location.origin + '/');
    shareUrl.searchParams.set('artikel', article.id);
    return shareUrl.toString();
  };

  const shareUrl = buildShareUrl();
  const isPreviewHost =
    window.location.hostname.startsWith('ais-dev-') ||
    window.location.hostname.startsWith('ais-pre-');

  const copyToClipboard = async (text: string, mode: 'link' | 'text') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore copy fallback failure
      }
      textarea.remove();
    }
    setCopiedMode(mode);
    window.setTimeout(() => {
      setCopiedMode((prev) => (prev === mode ? null : prev));
    }, 2200);
  };

  const fullShareText = [
    `*${article.title}*`,
    `${meta.label} · ${article.date}`,
    `Oleh: ${article.author.name} (${article.author.role}, ${article.author.region})`,
    '',
    ...article.paragraphs,
    '',
    `Sumber: Lentera Edu Lotim`,
    isPreviewHost ? '' : shareUrl,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n')
    .trim();

  const waShareHref = `https://wa.me/?text=${encodeURIComponent(
    `${article.title}\n${meta.label} · ${article.date}\n\n${article.excerpt}\n\n${
      isPreviewHost ? 'Lentera Edu Lotim — Pengawas DIKBUD Lombok Timur' : shareUrl
    }`
  )}`;

  const fbShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}&quote=${encodeURIComponent(`${article.title} — Lentera Edu Lotim`)}`;

  return (
    <div
      className={
        isPage
          ? 'min-h-screen bg-[#EEF3F9] flex flex-col'
          : 'fixed inset-0 z-50 bg-[#041D3F]/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6'
      }
      role={isPage ? undefined : 'dialog'}
      aria-modal={isPage ? undefined : 'true'}
      aria-labelledby="reader-title"
      onClick={
        isPage
          ? undefined
          : (e) => {
              if (e.target === e.currentTarget) onClose();
            }
      }
    >
      <div
        className={
          isPage
            ? 'w-full max-w-4xl mx-auto flex-1 flex flex-col sm:my-6 bg-white sm:rounded-2xl sm:shadow-lg sm:border sm:border-[#D4DFEE]'
            : 'bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden'
        }
      >
        {/* Sticky reader toolbar */}
        <div
          className={`bg-[#06326E] text-white px-4 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0 no-print ${
            isPage ? 'sticky top-0 z-30 sm:rounded-t-2xl' : 'relative z-20'
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-[13px] font-semibold min-w-0">
            {isPage && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/12 hover:bg-white/25 text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Beranda</span>
              </button>
            )}
            <span className="text-[#F8C924] shrink-0 truncate">{meta.label}</span>
            <span aria-hidden="true" className="opacity-45 hidden sm:inline">·</span>
            <span className="truncate opacity-90 hidden sm:inline">{article.subcategory}</span>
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

            <div ref={shareMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShareOpen((prev) => !prev)}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  shareOpen
                    ? 'bg-[#F8C924] text-[#06326E]'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
                title="Bagikan artikel"
                aria-label="Bagikan artikel"
                aria-expanded={shareOpen}
              >
                {copiedMode ? (
                  <Check className="w-4 h-4 text-[#F8C924]" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
              </button>

              {shareOpen && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white text-[#0F2442] rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-2.5 bg-[#F4F8FD] border-b border-slate-200">
                    <p className="text-xs font-extrabold text-[#06326E]">Bagikan Artikel</p>
                  </div>

                  <div className="p-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(fullShareText, 'text')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-bold text-[#062958] hover:bg-[#EBF4FF] transition-colors cursor-pointer"
                    >
                      {copiedMode === 'text' ? (
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Copy className="w-4 h-4 text-[#0A4086] shrink-0" />
                      )}
                      <div>
                        <p>
                          {copiedMode === 'text'
                            ? 'Teks lengkap berhasil disalin!'
                            : 'Salin Teks Berita Lengkap'}
                        </p>
                        <p className="text-[11px] font-medium text-[#5B708A]">
                          Siap ditempel langsung ke WA / FB
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => copyToClipboard(shareUrl, 'link')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-bold text-[#062958] hover:bg-[#EBF4FF] transition-colors cursor-pointer"
                    >
                      {copiedMode === 'link' ? (
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Link2 className="w-4 h-4 text-[#0A4086] shrink-0" />
                      )}
                      <div>
                        <p>
                          {copiedMode === 'link'
                            ? 'Tautan artikel berhasil disalin!'
                            : 'Salin Tautan Artikel'}
                        </p>
                        <p className="text-[11px] font-medium text-[#5B708A]">
                          Membuka artikel ini secara langsung
                        </p>
                      </div>
                    </button>

                    <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-100">
                      <a
                        href={waShareHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setShareOpen(false)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#25D366]/12 hover:bg-[#25D366]/22 text-[#128C4A] text-xs font-bold transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>WhatsApp</span>
                      </a>

                      <a
                        href={fbShareHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setShareOpen(false)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1877F2]/10 hover:bg-[#1877F2]/20 text-[#1877F2] text-xs font-bold transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Facebook</span>
                      </a>
                    </div>
                  </div>

                  {isPreviewHost && (
                    <div className="px-3.5 py-2.5 bg-amber-50 border-t border-amber-200 flex items-start gap-2 text-[11px] leading-snug text-amber-900">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                      <span>
                        Situs masih berada di link pratinjau AI Studio sehingga tautan mungkin
                        terbatas. Gunakan <strong>Salin Teks Berita Lengkap</strong> atau pasang
                        web di domain publik agar tautan bisa dibuka semua orang.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:flex p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Cetak artikel"
              aria-label="Cetak artikel"
            >
              <Printer className="w-4 h-4" />
            </button>

            {!isPage && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors cursor-pointer"
                aria-label="Tutup pembaca artikel"
              >
                <X className="w-5 h-5" />
              </button>
            )}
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
          onScroll={isPage ? undefined : handleScroll}
          className={`px-5 sm:px-10 md:px-14 py-7 sm:py-9 bg-[#FCFDFE] ${
            isPage ? 'flex-1 sm:rounded-b-2xl' : 'overflow-y-auto'
          }`}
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

            {/* Lead Photo (optional) */}
            {article.image && (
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
            )}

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
                      {rel.image && (
                        <img
                          src={rel.image}
                          alt={rel.title}
                          referrerPolicy="no-referrer"
                          className="w-20 h-16 rounded-lg object-cover shrink-0 bg-slate-100"
                        />
                      )}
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

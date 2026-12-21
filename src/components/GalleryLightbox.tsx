import { useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { GalleryItem } from '../types/bulletin';

interface GalleryLightboxProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onChangeIndex: (index: number | null) => void;
}

export function GalleryLightbox({ items, activeIndex, onChangeIndex }: GalleryLightboxProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChangeIndex(null);
      if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
      if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % items.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, items.length, onChangeIndex]);

  if (activeIndex === null) return null;
  const item = items[activeIndex];
  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#041834]/90 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onChangeIndex(null);
      }}
    >
      <div className="relative w-full max-w-3xl bg-white rounded-2xl overflow-hidden shadow-2xl">
        <button
          type="button"
          onClick={() => onChangeIndex(null)}
          aria-label="Tutup galeri"
          className="absolute right-3 top-3 z-20 w-9 h-9 rounded-full bg-[#06326E]/80 hover:bg-[#06326E] text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="relative bg-slate-900 aspect-[16/10]">
          <img
            src={item.image}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain"
          />

          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
            aria-label="Foto sebelumnya"
            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
            aria-label="Foto berikutnya"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#4B617D]">
            <span className="text-[#0A4086]">{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#D99B00]" />
              {item.location}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {item.date}
            </span>
          </div>
          <h3 className="mt-2 text-lg font-extrabold text-[#062958]">{item.title}</h3>
          <p className="mt-1.5 text-sm text-[#355070] leading-relaxed">{item.caption}</p>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { HeroSlide } from '../types/bulletin';

interface HeroCarouselProps {
  slides: HeroSlide[];
  onOpenSlideArticle: (articleId: string) => void;
}

export function HeroCarousel({ slides, onOpenSlideArticle }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const current = slides[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      aria-label="Sorotan utama buletin"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative rounded-xl overflow-hidden shadow-md bg-[#0A53A6] min-h-[290px] sm:min-h-[310px] md:min-h-[328px]"
    >
      {/* Right side educator photo */}
      <div className="absolute inset-0">
        <img
          src={current.image}
          alt={`${current.titlePrefix} ${current.titleHighlight} ${current.titleSuffix}`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-[72%_25%] md:w-[66%] md:ml-auto transition-opacity duration-300"
        />
        {/* Blue + yellow diagonal sweep graphic framing matching mockup */}
        <svg
          viewBox="0 0 1000 360"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="heroBlueGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#074BA0" />
              <stop offset="55%" stopColor="#0C68D1" />
              <stop offset="100%" stopColor="#0853B3" />
            </linearGradient>
          </defs>
          {/* Yellow diagonal stripe behind blue sweep */}
          <path d="M0 0 H592 L416 360 H0 Z" fill="#F8C924" />
          {/* Main vibrant cobalt-blue left panel */}
          <path d="M0 0 H576 L402 360 H0 Z" fill="url(#heroBlueGrad)" />
          {/* Subtle light highlight ribbon */}
          <path d="M0 0 H210 L40 360 H0 Z" fill="#3B93F2" fillOpacity="0.22" />
          {/* Bottom right corner blue + gold accent matching screenshot */}
          <path d="M845 360 Q935 308 1000 288 V360 Z" fill="#084089" />
          <path d="M864 360 Q940 318 1000 302 V360 Z" fill="#F8C924" />
        </svg>
        {/* Dark mobile scrim for text readability on narrow screens */}
        <div className="md:hidden absolute inset-0 bg-[#06326E]/68" />
      </div>

      {/* Text Content Overlay */}
      <div className="relative z-10 h-full min-h-[290px] sm:min-h-[310px] md:min-h-[328px] flex flex-col justify-center px-12 sm:px-14 md:px-16 py-8 max-w-xl lg:max-w-[540px]">
        <h1 className="text-2xl sm:text-[32px] md:text-[38px] font-extrabold text-white leading-[1.15] tracking-tight text-balance">
          {current.titlePrefix}{' '}
          <span className="text-[#FFD428]">{current.titleHighlight}</span>{' '}
          {current.titleSuffix}
        </h1>
        <p className="mt-3 text-sm sm:text-base md:text-[18px] italic font-medium text-white/95 leading-snug max-w-md">
          {current.subtitle}
        </p>

        <div className="mt-6">
          <button
            type="button"
            onClick={() => onOpenSlideArticle(current.articleId)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F8C924] hover:bg-[#FFD94A] text-[#06326E] text-sm font-extrabold shadow-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{current.ctaLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Left / Right Circular Carousel Controls */}
      <button
        type="button"
        onClick={handlePrev}
        aria-label="Slide sebelumnya"
        className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#062958]/70 hover:bg-[#062958] border border-white/50 text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={handleNext}
        aria-label="Slide berikutnya"
        className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#062958]/70 hover:bg-[#062958] border border-white/50 text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Bottom Pagination Dots */}
      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        {slides.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => setActiveIndex(idx)}
            aria-label={`Tampilkan slide ${idx + 1}: ${slide.accentLabel}`}
            className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
              idx === activeIndex
                ? 'bg-[#F8C924] scale-110 ring-2 ring-white/80'
                : 'bg-white/90 hover:bg-white'
            }`}
          />
        ))}
      </div>
    </section>
  );
}

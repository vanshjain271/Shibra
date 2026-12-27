'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useBanners } from '@/hooks/useApi';

// Fallback official Shibra Accessories banners shown if DB has no active hero banners
const FALLBACK_BANNERS = [
  {
    _id: 'shibra-default-hero',
    title: 'Shibra Accessories',
    image: '/banners/shibra-hero-desktop.png',
    mobileImage: '/banners/shibra-hero-mobile.png',
    linkType: 'NONE',
    linkTarget: '',
  },
];

export default function HeroCarousel() {
  const { banners, isLoading } = useBanners();
  const [current, setCurrent] = useState(0);
  const router = useRouter();

  const heroBanners = (banners || []).filter(
    (b: any) => !b.placement || b.placement === 'HOME_TOP'
  );
  const displayBanners = heroBanners.length > 0 ? heroBanners : FALLBACK_BANNERS;

  useEffect(() => {
    if (displayBanners.length <= 1) {
      setCurrent(0);
      return;
    }
    const timer = setInterval(() => {
      setCurrent((prev) => (prev >= displayBanners.length - 1 ? 0 : prev + 1));
    }, 4500);
    return () => clearInterval(timer);
  }, [displayBanners.length]);

  if (isLoading && (!banners || banners.length === 0)) {
    return (
      <div className="w-full aspect-[16/9] md:aspect-[16/5] bg-[#0B1221] flex items-center justify-center">
        <img src="/icon.png" alt="Loading" className="w-12 h-12 animate-pulse rounded-full" />
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[16/9] md:aspect-[16/5] bg-[#0B1221] overflow-hidden">
      {displayBanners.map((slide: any, index: number) => {
        const isActive = index === current;

        let link: string | null = null;
        if (slide.linkType === 'PRODUCT' && slide.linkTarget) {
          link = `/product/${slide.linkTarget}`;
        } else if (slide.linkType === 'CATEGORY' && slide.linkTarget) {
          link = `/category/${slide.linkTarget}`;
        } else if (slide.linkType === 'URL' && slide.linkTarget) {
          link = slide.linkTarget;
        }

        const desktopSrc = slide.image || '';
        const mobileSrc = slide.mobileImage || slide.image || '';

        return (
          <div
            key={slide._id || index}
            onClick={() => { if (link) router.push(link); }}
            className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            } ${link ? 'cursor-pointer' : ''}`}
          >
            {/* Desktop banner (cut-to-cut edge-to-edge) */}
            {desktopSrc && (
              <img
                src={desktopSrc}
                alt={slide.title || 'Shibra Banner'}
                className="hidden md:block w-full h-full object-cover object-center"
                loading={index === 0 ? 'eager' : 'lazy'}
              />
            )}
            {/* Mobile banner (falls back to desktop image if no separate mobile image) */}
            {mobileSrc && (
              <img
                src={mobileSrc}
                alt={slide.title || 'Shibra Banner'}
                className="block md:hidden w-full h-full object-cover object-center"
                loading={index === 0 ? 'eager' : 'lazy'}
              />
            )}
          </div>
        );
      })}

      {/* Navigation Arrows */}
      {displayBanners.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous banner"
            onClick={(e) => {
              e.stopPropagation();
              setCurrent((prev) => (prev === 0 ? displayBanners.length - 1 : prev - 1));
            }}
            className="absolute left-3 md:left-5 top-1/2 -translate-y-1/2 z-20 bg-black/35 hover:bg-black/55 text-white rounded-full w-9 h-9 md:w-10 md:h-10 backdrop-blur-sm transition-colors flex items-center justify-center shadow"
          >
            <span className="material-symbols-outlined text-[20px]">chevron_left</span>
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={(e) => {
              e.stopPropagation();
              setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
            }}
            className="absolute right-3 md:right-5 top-1/2 -translate-y-1/2 z-20 bg-black/35 hover:bg-black/55 text-white rounded-full w-9 h-9 md:w-10 md:h-10 backdrop-blur-sm transition-colors flex items-center justify-center shadow"
          >
            <span className="material-symbols-outlined text-[20px]">chevron_right</span>
          </button>
        </>
      )}

      {/* Slide Indicators */}
      {displayBanners.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {displayBanners.map((_: any, idx: number) => (
            <button
              key={idx}
              type="button"
              aria-label={`Go to banner ${idx + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                setCurrent(idx);
              }}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === current ? 'bg-white w-6' : 'bg-white/50 w-2'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

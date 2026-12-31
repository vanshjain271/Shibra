'use client';

import React, { useState, useRef, MouseEvent } from 'react';

interface ImageZoomProps {
  src: string;
  alt?: string;
  className?: string;
  imageClassName?: string;
  zoomScale?: number;
}

export default function ImageZoom({ src, alt = '', className = '', imageClassName = 'object-contain', zoomScale = 2 }: ImageZoomProps) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 50, y: 50 });
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const { left, top, width, height } = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setMousePosition({ x, y });
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden cursor-crosshair ${className}`}
      onMouseEnter={() => setIsZoomed(true)}
      onMouseLeave={() => setIsZoomed(false)}
      onMouseMove={handleMouseMove}
    >
      {/* Smart Ambient Backdrop: fills any gap smoothly with matching soft blur */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45 pointer-events-none transition-opacity duration-300 ${
          isZoomed ? 'opacity-0' : 'opacity-45'
        }`}
      />

      {/* Base Image (never cut off) */}
      <img
        src={src}
        alt={alt}
        className={`relative z-[1] w-full h-full ${imageClassName} transition-opacity duration-300 ${
          isZoomed ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Zoomed Image Overlay */}
      {isZoomed && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `url(${src})`,
            backgroundPosition: `${mousePosition.x}% ${mousePosition.y}%`,
            backgroundSize: `${zoomScale * 100}%`,
            backgroundRepeat: 'no-repeat',
          }}
        />
      )}
    </div>
  );
}

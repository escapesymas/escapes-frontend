'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Package } from 'lucide-react';
import { useT } from '../lib/i18n';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  priority?: boolean;
  srcDesktop?: string;
  srcMobile?: string;
  srcCardDesktop?: string;
  srcCardMobile?: string;
}

function normalizeImgSrc(url: string | undefined): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/')) {
    const raw = process.env.NEXT_PUBLIC_API_URL || 'https://api.escapesymas.com';
    const baseUrl = raw.startsWith('http://') ? 'https://api.escapesymas.com' : raw.replace(/\/$/, '');
    return `${baseUrl}${url}`;
  }
  return url;
}

export default function ProductImage({
  src, alt, className = '', wrapperClassName = '', priority,
  srcDesktop, srcMobile, srcCardDesktop, srcCardMobile,
}: ProductImageProps) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  // Si la imagen ya falló antes de hidratar (SSR + carga prioritaria), React no
  // recibe el onError: se comprueba tras montar.
  const imgRef = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, [src]);

  const mainSrc = normalizeImgSrc(src);
  const cardMobile = normalizeImgSrc(srcCardMobile);
  const cardDesktop = normalizeImgSrc(srcCardDesktop);
  const mobile = normalizeImgSrc(srcMobile);
  const desktop = normalizeImgSrc(srcDesktop);

  if (!mainSrc || failed) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 ${wrapperClassName || 'w-full h-full'}`}>
        <div className="w-16 h-16 rounded bg-icon-box flex items-center justify-center border border-card-border">
          <Package className="w-8 h-8 text-text-muted" />
        </div>
        <span className="text-[9px] font-mono uppercase text-text-muted">{t('Imagen no disponible')}</span>
      </div>
    );
  }

  if (cardMobile || cardDesktop || desktop || mobile) {
    return (
      <div className={wrapperClassName}>
        <picture>
          {cardMobile && <source media="(max-width: 767px)" srcSet={cardMobile} />}
          {cardDesktop && <source media="(min-width: 768px)" srcSet={cardDesktop} />}
          {mobile && <source media="(max-width: 767px)" srcSet={mobile} />}
          {desktop && <source media="(min-width: 768px)" srcSet={desktop} />}
          <img
            src={mainSrc}
            alt={alt}
            fetchPriority={priority ? 'high' : undefined}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            width={600}
            height={600}
            className={className}
            onError={() => setFailed(true)}
            ref={imgRef}
          />
        </picture>
      </div>
    );
  }

  const isExternalRemote = mainSrc.startsWith('http://') || mainSrc.startsWith('https://');

  return (
    <div className={`relative ${wrapperClassName}`}>
      {isExternalRemote ? (
        <Image
          src={mainSrc}
          alt={alt}
          priority={priority}
          sizes="(max-width: 768px) 90vw, (max-width: 1200px) 50vw, 600px"
          fill
          decoding="async"
          className={className}
          onError={() => setFailed(true)}
        />
      ) : (
        <img
          src={mainSrc}
          alt={alt}
          className={className}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
          width={600}
          height={600}
          onError={() => setFailed(true)}
          ref={imgRef}
        />
      )}
    </div>
  );
}

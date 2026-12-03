import React, { useState, useEffect, useRef } from 'react';
import { cn } from '../../lib/utils';
import { usePerformanceTier } from '../../context/PerformanceTierContext';

interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  containerClassName?: string;
  fallbackColor?: string;
  priority?: boolean;
}

export const getUnsplashUrl = (
  url: string,
  params: { w?: number; q?: number; fm?: string; blur?: number; fit?: string }
) => {
  if (!url || !url.includes('images.unsplash.com')) return url;
  try {
    const urlObj = new URL(url);
    if (params.w !== undefined) urlObj.searchParams.set('w', params.w.toString());
    if (params.q !== undefined) urlObj.searchParams.set('q', params.q.toString());
    if (params.fm !== undefined) urlObj.searchParams.set('fm', params.fm);
    else urlObj.searchParams.set('fm', 'webp');
    if (params.blur !== undefined) urlObj.searchParams.set('blur', params.blur.toString());
    if (params.fit !== undefined) urlObj.searchParams.set('fit', params.fit);
    return urlObj.toString();
  } catch {
    return url;
  }
};

export const getCloudinaryUrl = (url: string, params: { w?: number; q?: string; f?: string }) => {
  if (!url || !url.includes('res.cloudinary.com')) return url;
  try {
    const uploadIndex = url.indexOf('/upload/');
    if (uploadIndex === -1) return url;
    const prefix = url.substring(0, uploadIndex + 8);
    const suffix = url.substring(uploadIndex + 8);
    if (suffix.startsWith('f_auto') || suffix.startsWith('q_auto') || suffix.startsWith('w_')) {
      return url;
    }
    const transforms = [params.f ? `f_${params.f}` : 'f_auto', params.q ? `q_${params.q}` : 'q_auto'];
    if (params.w) transforms.push(`w_${params.w},c_limit`);
    return `${prefix}${transforms.join(',')}/${suffix}`;
  } catch {
    return url;
  }
};

export const optimizeImageUrl = (url: string, width = 600): string => {
  if (!url) return url;
  if (url.includes('images.unsplash.com')) {
    return getUnsplashUrl(url, { w: width, q: 75, fm: 'webp' });
  }
  if (url.includes('res.cloudinary.com')) {
    return getCloudinaryUrl(url, { w: width, q: 'auto', f: 'auto' });
  }
  return url;
};

export const OptimizedImage: React.FC<OptimizedImageProps> = React.memo(({
  src,
  alt,
  className,
  containerClassName,
  fallbackColor = 'bg-stone-100',
  priority = false,
  sizes,
  ...props
}) => {
  const { tier, reduceMotion } = usePerformanceTier();
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [inView, setInView] = useState(priority);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (priority) {
      setInView(true);
      return;
    }

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: '450px',
        threshold: 0.01,
      }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [priority]);

  useEffect(() => {
    setIsLoaded(false);
    setError(false);
  }, [src]);

  if (!src) {
    return (
      <div className={cn('bg-stone-100 flex items-center justify-center overflow-hidden', containerClassName)}>
        <span className="text-[9px] font-bold uppercase text-stone-400 tracking-widest">No Image</span>
      </div>
    );
  }

  const isUnsplash = src.includes('images.unsplash.com');
  const isCloudinary = src.includes('res.cloudinary.com');

  let optimizedSrc = src;
  let srcSetString: string | undefined;

  if (isUnsplash) {
    const qValue = tier === 'low' ? 45 : tier === 'balanced' ? 68 : 80;
    const wValue = tier === 'low' ? 480 : tier === 'balanced' ? 800 : 1200;
    optimizedSrc = getUnsplashUrl(src, { fm: 'webp', q: qValue, w: wValue });
    srcSetString =
      tier === 'low'
        ? `${getUnsplashUrl(src, { w: 320, q: 45 })} 320w, ${getUnsplashUrl(src, { w: 600, q: 50 })} 600w`
        : `${getUnsplashUrl(src, { w: 400, q: 75 })} 400w, ${getUnsplashUrl(src, { w: 800, q: 80 })} 800w, ${getUnsplashUrl(src, { w: 1200, q: 80 })} 1200w`;
  } else if (isCloudinary) {
    const qValue = tier === 'low' ? 'auto:low' : tier === 'balanced' ? 'auto:good' : 'auto';
    const wValue = tier === 'low' ? 480 : tier === 'balanced' ? 800 : 1200;
    optimizedSrc = getCloudinaryUrl(src, { w: wValue, q: qValue });
    srcSetString =
      tier === 'low'
        ? `${getCloudinaryUrl(src, { w: 320, q: 'auto:low' })} 320w, ${getCloudinaryUrl(src, { w: 600, q: 'auto:low' })} 600w`
        : `${getCloudinaryUrl(src, { w: 400 })} 400w, ${getCloudinaryUrl(src, { w: 800 })} 800w, ${getCloudinaryUrl(src, { w: 1200 })} 1200w`;
  }

  const defaultSizes =
    isUnsplash || isCloudinary
      ? sizes || '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
      : undefined;

  return (
    <div
      ref={containerRef}
      className={cn('relative overflow-hidden w-full h-full select-none', fallbackColor, containerClassName)}
    >
      {/* Lightweight CSS fade skeleton (no Framer Motion overhead per product card) */}
      {!isLoaded && !error && (
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-0 z-10 w-full h-full pointer-events-none bg-stone-200/70',
            !reduceMotion && 'animate-shimmer bg-[length:200%_100%]'
          )}
          style={
            !reduceMotion
              ? {
                  backgroundImage:
                    'linear-gradient(90deg, rgba(231,229,228,0.4) 0%, rgba(250,248,245,0.85) 50%, rgba(231,229,228,0.4) 100%)',
                }
              : undefined
          }
        />
      )}

      {inView && (
        <img
          src={optimizedSrc}
          srcSet={srcSetString}
          sizes={defaultSizes}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            setError(true);
          }}
          className={cn(
            'w-full h-full object-cover transition-opacity duration-200 ease-out',
            isLoaded ? 'opacity-100' : 'opacity-0',
            className
          )}
          referrerPolicy="no-referrer"
          {...props}
        />
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-stone-100 border border-stone-200 z-20">
          <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">
            Preview Unavailable
          </span>
        </div>
      )}
    </div>
  );
});

OptimizedImage.displayName = 'OptimizedImage';

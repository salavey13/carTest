/**
 * lib/image-fallback.ts
 * 
 * Utility for resolving public image URLs with a legacy Supabase fallback.
 * 
 * Strategy:
 *   1. Use canonical public Supabase Storage URLs directly.
 *   2. Preserve reverse normalization for legacy /supabase-mirror paths.
 * 
 * Usage in components:
 *   import { localImageSrc, handleImageError } from '@/lib/image-fallback';
 *   
 *   <img 
 *     src={localImageSrc(bike.image_url)} 
 *     onError={handleImageError(bike.image_url)}
 *   />
 * 
 * Or with a wrapper component:
 *   import { SmartImage } from '@/lib/image-fallback';
 *   <SmartImage src={bike.image_url} alt={bike.model} className="..." />
 */

/**
 * Return the canonical public Supabase Storage URL directly.
 * 
 * https://xxx.supabase.co/storage/v1/object/public/carpix/bike/image_1.jpg
 *   → original Supabase CDN URL (no local mirror route exists)
 * 
 * Non-Supabase URLs are returned as-is.
 */
export function localImageSrc(supabaseUrl: string | null | undefined): string {
  if (!supabaseUrl || typeof supabaseUrl !== 'string') {
    return '/placeholder-bike.svg';
  }

  // Public Supabase objects must be requested from their real CDN URL.
  // The historical /supabase-mirror path has no matching route in this app,
  // so using it caused a guaranteed 404 before the original URL could load.
  return supabaseUrl;
}

/**
 * Get the original Supabase URL from any image URL (reverse of localImageSrc).
 * If the input is already a Supabase URL, return it.
 * If it's a local mirror path, reconstruct the Supabase URL.
 */
export function supabaseUrlFromLocal(localPath: string | null | undefined): string {
  if (!localPath || typeof localPath !== 'string') {
    return '';
  }

  // Already a Supabase URL
  if (localPath.includes('supabase.co/storage/v1/object/public/')) {
    return localPath;
  }

  // Local mirror path → reconstruct Supabase URL
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://inmctohsodgdohamhzag.supabase.co';
  const match = localPath.match(/^\/supabase-mirror\/(.+)$/);
  if (match) {
    return `${supabaseUrl}/storage/v1/object/public/${match[1]}`;
  }

  return localPath;
}

/**
 * onError handler for <img> tags.
 * Falls back to Supabase URL when local image fails to load.
 * 
 * Usage:
 *   <img src={localImageSrc(url)} onError={handleImageError(url)} />
 */
export function handleImageError(originalUrl: string | null | undefined) {
  return (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const fallbackSrc = supabaseUrlFromLocal(originalUrl);
    
    // Prevent infinite loop: only fallback once
    if (img.src !== fallbackSrc && fallbackSrc) {
      img.src = fallbackSrc;
    }
  };
}

/**
 * SmartImage — drop-in replacement for <img> with local-first loading.
 * 
 * <SmartImage src={bike.image_url} alt="Falcon GT" className="rounded-xl" />
 */
import React from 'react';

/**
 * Convert a Supabase storage URL to a local mirror path for videos.
 * Same logic as localImageSrc, but with a more descriptive name for video use.
 */
export function localVideoSrc(supabaseUrl: string | null | undefined): string {
  return localImageSrc(supabaseUrl);
}

/**
 * onError handler for <video> tags.
 * Falls back to Supabase URL when local video fails to load.
 * 
 * Usage:
 *   <video src={localVideoSrc(url)} onError={handleVideoError(url)} />
 */
export function handleVideoError(originalUrl: string | null | undefined) {
  return (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const vid = e.currentTarget;
    const fallbackSrc = supabaseUrlFromLocal(originalUrl);
    
    // Prevent infinite loop: only fallback once
    if (vid.src !== fallbackSrc && fallbackSrc) {
      vid.src = fallbackSrc;
    }
  };
}

export function SmartImage({ 
  src, 
  alt = '', 
  className = '',
  ...props 
}: React.ImgHTMLAttributes<HTMLImageElement>) {
  const localSrc = localImageSrc(src);
  
  return React.createElement("img", {
    src: localSrc,
    alt,
    className,
    onError: handleImageError(src),
    loading: "lazy",
    ...props,
  });
}

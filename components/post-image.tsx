import Image from 'next/image';
import { clsx } from 'clsx';
import { LogoMark } from './logo';

const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').hostname;
  } catch {
    return null;
  }
})();

/** Only hosts listed in next.config.ts go through the image optimiser; other image URLs are shown as they are. */
function canOptimize(src: string) {
  try {
    const host = new URL(src).hostname;
    return host === 'images.unsplash.com' || host === supabaseHost;
  } catch {
    return false;
  }
}

/** Fills its (relatively positioned) parent. Shows a branded placeholder when there's no image. */
export function PostImage({ src, alt, sizes, priority, className }: { src: string | null; alt: string; sizes: string; priority?: boolean; className?: string }) {
  if (!src) {
    return (
      <div aria-hidden className="absolute inset-0 grid place-items-center bg-gradient-to-br from-accent/25 via-subtle to-subtle">
        <LogoMark className="size-12 opacity-80" />
      </div>
    );
  }
  return <Image src={src} alt={alt} fill priority={priority} sizes={sizes} unoptimized={!canOptimize(src)} className={clsx('object-cover', className)} />;
}

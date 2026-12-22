'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Post } from '@/lib/posts';
import { PostImage } from './post-image';
import { TimeAgo } from './time-ago';

const INTERVAL = 6000;

type Slide = Pick<Post, 'id' | 'slug' | 'title' | 'image' | 'imageAlt' | 'categoryName' | 'color' | 'date'>;

/**
 * The newest stories at the top of the home page. It moves on by itself every few seconds; it stops
 * while the reader points at it, touches it or presses pause, and doesn't move for readers who
 * asked their device for less motion. Swipe on phones, arrows and dots everywhere.
 */
export function NewsCarousel({ slides }: { slides: Slide[] }) {
  const t = useTranslations('feed.carousel');
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [calm, setCalm] = useState(false);
  const count = slides.length;

  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    setCalm(mq.matches);
    const onChange = () => setCalm(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const go = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el) return;
      const next = (i + count) % count;
      el.scrollTo({ left: next * el.clientWidth, behavior: calm ? 'auto' : 'smooth' });
    },
    [count, calm],
  );

  // Moves on by itself, unless paused, held or the tab is in the background.
  useEffect(() => {
    if (paused || holding || calm || count < 2) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') go(index + 1);
    }, INTERVAL);
    return () => clearInterval(id);
  }, [paused, holding, calm, count, index, go]);

  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  const auto = !paused && !calm;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('label')}
      className="group/carousel relative overflow-hidden rounded-2xl border sm:rounded-3xl border-line bg-surface shadow-card"
      onMouseEnter={() => setHolding(true)}
      onMouseLeave={() => setHolding(false)}
      onFocusCapture={() => setHolding(true)}
      onBlurCapture={() => setHolding(false)}
      onTouchStart={() => setHolding(true)}
      onTouchEnd={() => setHolding(false)}
    >
      <div ref={track} onScroll={onScroll} aria-live={auto ? 'off' : 'polite'} className="flex snap-x snap-mandatory overflow-x-auto scrollbar-none">
        {slides.map((s, i) => (
          <article key={s.id} aria-roledescription="slide" aria-label={t('slide', { n: i + 1, count })} aria-hidden={i !== index} className="w-full shrink-0 snap-start">
            <Link href={`/article/${s.slug}`} tabIndex={i === index ? 0 : -1} className="group block">
              <div className="relative aspect-[16/9] overflow-hidden bg-subtle">
                <PostImage src={s.image} alt={s.imageAlt} priority={i === 0} sizes="(min-width: 1024px) 65vw, 100vw" className="transition-transform duration-700 ease-out group-hover:scale-[1.02]" />
              </div>
              <div className="px-4 pt-3 pb-12 sm:px-6 sm:pt-4 sm:pb-14">
                <p className="flex items-center gap-2 text-xs font-semibold text-faint">
                  {s.categoryName && (
                    <>
                      <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: s.color }} />
                      <span className="text-muted">{s.categoryName}</span>
                      <span aria-hidden>·</span>
                    </>
                  )}
                  <TimeAgo date={s.date} />
                </p>
                <h2 className="headline mt-1.5 text-[1.08rem] leading-snug sm:mt-2 sm:text-lg transition-colors group-hover:text-accent sm:text-xl">{s.title}</h2>
              </div>
            </Link>
          </article>
        ))}
      </div>

      {/* Arrows over the photo (wider screens; phones swipe). */}
      {count > 1 && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 hidden aspect-[16/9] items-center justify-between px-3 sm:flex">
            {[
              { label: t('prev'), to: index - 1, Icon: ChevronLeft },
              { label: t('next'), to: index + 1, Icon: ChevronRight },
            ].map(({ label, to, Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => go(to)}
                aria-label={label}
                className="pointer-events-auto grid size-10 cursor-pointer place-items-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur transition-opacity group-hover/carousel:opacity-100 hover:bg-black/65 focus-visible:opacity-100"
              >
                <Icon className="size-5" />
              </button>
            ))}
          </div>

          {/* Dots and pause, under the title. */}
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-4 pb-3 sm:px-6 sm:pb-4">
            <div className="flex items-center gap-1.5">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={t('goTo', { n: i + 1 })}
                  aria-current={i === index}
                  className="grid h-6 cursor-pointer place-items-center"
                >
                  <span className={clsx('block h-1.5 rounded-full transition-all duration-300', i === index ? 'w-6 bg-accent' : 'w-1.5 bg-line hover:bg-faint')} />
                </button>
              ))}
            </div>
            {!calm && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? t('play') : t('pause')}
                title={paused ? t('play') : t('pause')}
                className="grid size-8 cursor-pointer place-items-center rounded-full text-faint transition-colors hover:bg-subtle hover:text-ink"
              >
                {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

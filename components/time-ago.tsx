'use client';

import { useEffect, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/**
 * "πριν από 2 ώρες" for the last week, then the date. Pages are cached, so the server prints the
 * date and the reader's browser turns it into the relative time; the full date is in the tooltip.
 */
export function TimeAgo({ date, className }: { date: string; className?: string }) {
  const t = useTranslations('time');
  const format = useFormatter();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), MINUTE);
    return () => clearInterval(id);
  }, []);

  const d = new Date(date);
  const full = format.dateTime(d, { dateStyle: 'long', timeStyle: 'short' });
  let text = format.dateTime(d, { day: 'numeric', month: 'short' });
  if (now !== null) {
    const ago = now - d.getTime();
    if (ago < MINUTE) text = t('justNow');
    else if (ago < 7 * DAY) text = format.relativeTime(d, now);
  }

  return (
    <time dateTime={date} title={full} className={className}>
      {text}
    </time>
  );
}

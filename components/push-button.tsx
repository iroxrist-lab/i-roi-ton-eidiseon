'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, BellRing, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { clsx } from 'clsx';
import { getSupabaseBrowser } from '@/lib/supabase/client';

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

type State = 'hidden' | 'off' | 'on' | 'blocked' | 'busy';

/** The public key as the browser wants it (base64url → bytes). */
function keyBytes(base64: string) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function registration() {
  return (await navigator.serviceWorker.getRegistration()) ?? navigator.serviceWorker.register('/sw.js');
}

/**
 * The bell in the header: readers turn alerts for important news on or off. Hidden where the browser
 * can't receive them (for example Safari on iPhone until the site is added to the home screen).
 */
export function PushButton() {
  const t = useTranslations('header.push');
  const [state, setState] = useState<State>('hidden');
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!PUBLIC_KEY || !getSupabaseBrowser() || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
    if (Notification.permission === 'denied') {
      setState('blocked');
      return;
    }
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => setState(sub && Notification.permission === 'granted' ? 'on' : 'off'))
      .catch(() => setState('off'));
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  function say(text: string) {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), 5000);
  }

  async function turnOn() {
    const supabase = getSupabaseBrowser();
    if (!supabase || !PUBLIC_KEY) return;
    setState('busy');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'blocked' : 'off');
        if (permission === 'denied') say(t('blockedHelp'));
        return;
      }
      const reg = await registration();
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY) }));
      const json = sub.toJSON();
      const { error } = await supabase.rpc('roi_push_subscribe', { p_endpoint: sub.endpoint, p_p256dh: json.keys?.p256dh, p_auth: json.keys?.auth });
      if (error) {
        await sub.unsubscribe();
        throw error;
      }
      setState('on');
      say(t('turnedOn'));
    } catch {
      setState('off');
      say(t('failed'));
    }
  }

  async function turnOff() {
    const supabase = getSupabaseBrowser();
    setState('busy');
    try {
      const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
      if (sub) {
        await supabase?.rpc('roi_push_unsubscribe', { p_endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setState('off');
      say(t('turnedOff'));
    } catch {
      setState('on');
      say(t('failed'));
    }
  }

  if (state === 'hidden') return null;

  const label = state === 'on' ? t('on') : state === 'blocked' ? t('blocked') : t('off');
  const Icon = state === 'busy' ? Loader2 : state === 'on' ? BellRing : state === 'blocked' ? BellOff : Bell;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => (state === 'on' ? turnOff() : state === 'off' ? turnOn() : state === 'blocked' && say(t('blockedHelp')))}
        disabled={state === 'busy'}
        aria-label={label}
        aria-pressed={state === 'on'}
        title={label}
        className={clsx('icon-btn', state === 'on' && 'text-accent hover:text-accent')}
      >
        <Icon className={clsx('size-5', state === 'busy' && 'animate-spin')} />
      </button>
      <p
        role="status"
        aria-live="polite"
        className={clsx(
          'absolute top-12 right-0 z-50 w-64 rounded-2xl border border-line bg-surface px-4 py-3 text-sm leading-relaxed shadow-card transition-opacity',
          message ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        {message}
      </p>
    </div>
  );
}

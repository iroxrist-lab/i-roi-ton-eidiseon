'use client';

// Keeps the visitor's own comments, likes and poll votes in localStorage.
// This is the demo backend: everything stays in this browser. To make conversations
// shared between visitors, replace these functions with calls to a database/API.
import { useSyncExternalStore } from 'react';
import type { Stance } from './conversations';

export type StoredComment = { id: string; parentId: string | null; author: string; text: string; createdAt: string };

type State = {
  comments: Record<string, StoredComment[]>;
  liked: Record<string, true>;
  stance: Record<string, Stance>;
  name: string;
};

const KEY = 'roi-conversations-v1';
const EMPTY: State = { comments: {}, liked: {}, stance: {}, name: '' };
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

let cache: State | null = null;
const listeners = new Set<() => void>();

function read(): State {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    cache = isObject(raw)
      ? {
          comments: isObject(raw.comments) ? (raw.comments as State['comments']) : {},
          liked: isObject(raw.liked) ? (raw.liked as State['liked']) : {},
          stance: isObject(raw.stance) ? (raw.stance as State['stance']) : {},
          name: typeof raw.name === 'string' ? raw.name : '',
        }
      : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(update: (s: State) => State) {
  cache = update(read());
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Storage full or disabled: keep the change for this page view only.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep other open tabs in sync.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useConversationStore() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export function addComment(slug: string, input: { parentId: string | null; author: string; text: string }) {
  const comment: StoredComment = { id: `u-${newId()}`, ...input, createdAt: new Date().toISOString() };
  write((s) => ({ ...s, name: input.author, comments: { ...s.comments, [slug]: [...(s.comments[slug] ?? []), comment] } }));
  return comment.id;
}

/** Removes one of the visitor's comments, and any of their replies under it. */
export function removeComment(slug: string, id: string) {
  write((s) => ({ ...s, comments: { ...s.comments, [slug]: (s.comments[slug] ?? []).filter((c) => c.id !== id && c.parentId !== id) } }));
}

export function toggleLike(id: string) {
  write((s) => {
    const liked = { ...s.liked };
    if (liked[id]) delete liked[id];
    else liked[id] = true;
    return { ...s, liked };
  });
}

export function setStance(slug: string, stance: Stance) {
  write((s) => ({ ...s, stance: { ...s.stance, [slug]: stance } }));
}

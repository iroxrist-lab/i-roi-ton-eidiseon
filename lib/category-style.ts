import type { LabelKey } from './articles';

// Full class strings so Tailwind can detect them at build time.
export const categoryDot: Record<LabelKey, string> = {
  ellada: 'bg-sky-500',
  kosmos: 'bg-teal-500',
  politiki: 'bg-rose-600',
  oikonomia: 'bg-amber-500',
  koinonia: 'bg-violet-500',
  texnologia: 'bg-indigo-500',
  athlitismos: 'bg-lime-500',
  politismos: 'bg-fuchsia-500',
  analysis: 'bg-accent',
};

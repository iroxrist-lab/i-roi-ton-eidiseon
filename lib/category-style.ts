import type { LabelKey } from './articles';

// Full class strings so Tailwind can detect them at build time.
export const categoryDot: Record<LabelKey, string> = {
  // One family of muted tones that sit well next to navy and red.
  ellada: 'bg-[#2f6db5]',
  kosmos: 'bg-[#2b8a8a]',
  politiki: 'bg-[#e0185f]',
  oikonomia: 'bg-[#c58a1e]',
  koinonia: 'bg-[#7a5ba8]',
  texnologia: 'bg-[#4b8fd6]',
  athlitismos: 'bg-[#3f9a5c]',
  politismos: 'bg-[#b8507e]',
  lifestyle: 'bg-[#d9739b]',
  astynomika: 'bg-[#3d4a63]',
  'social-media': 'bg-[#2fa3c7]',
  analysis: 'bg-accent',
};

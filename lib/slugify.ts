// Greek → Latin transliteration (ELOT 743-style, simplified) for URL slugs.
const pairs: [RegExp, string][] = [
  [/ου/g, 'ou'], [/ευ/g, 'ev'], [/αυ/g, 'av'], [/μπ/g, 'b'], [/ντ/g, 'nt'], [/γκ/g, 'gk'], [/γγ/g, 'ng'],
  [/θ/g, 'th'], [/χ/g, 'ch'], [/ψ/g, 'ps'], [/ξ/g, 'x'],
];
const single: Record<string, string> = {
  α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n',
  ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', ω: 'o',
};

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function slugify(input: string) {
  let s = input.toLocaleLowerCase('el').normalize('NFD').replace(/\p{Diacritic}/gu, '');
  for (const [re, rep] of pairs) s = s.replace(re, rep);
  s = s.replace(/[α-ω]/g, (c) => single[c] ?? '');
  return s
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

export type Tone = 'brand' | 'accent' | 'peach' | 'slate' | 'rose' | 'amber' | 'sky';

export const toneSoft: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 ring-brand-600/15',
  accent: 'bg-accent-50 text-accent-700 ring-accent-600/15',
  peach: 'bg-peach-100 text-peach-600 ring-peach-500/20',
  slate: 'bg-slate-100 text-slate-700 ring-slate-500/15',
  rose: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  sky: 'bg-sky-50 text-sky-700 ring-sky-600/15',
};

export const toneDot: Record<Tone, string> = {
  brand: 'bg-brand-500',
  accent: 'bg-accent-500',
  peach: 'bg-peach-400',
  slate: 'bg-slate-400',
  rose: 'bg-rose-500',
  amber: 'bg-amber-500',
  sky: 'bg-sky-500',
};

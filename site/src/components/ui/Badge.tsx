import type { ReactNode } from 'react';
import { cn } from '../../lib/format';
import { toneDot, toneSoft, type Tone } from './tones';

interface BadgeProps {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}

export default function Badge({ tone = 'slate', dot, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        toneSoft[tone],
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', toneDot[tone])} />}
      {children}
    </span>
  );
}

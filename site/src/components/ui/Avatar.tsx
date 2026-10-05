import { useState } from 'react';
import { cn } from '../../lib/format';
import { avatarUrl } from '../../lib/user';

type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const sizes: Record<Size, string> = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-24 w-24 text-2xl',
};

interface AvatarProps {
  path?: string | null;
  src?: string;
  name?: string;
  size?: Size;
  className?: string;
}

export default function Avatar({ path, src, name = '', size = 'md', className }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const url = src ?? (path ? avatarUrl(path) : '');
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  if (url && !failed) {
    return (
      <img
        src={url}
        alt={name || 'Avatar'}
        onError={() => setFailed(true)}
        className={cn('shrink-0 rounded-full object-cover ring-2 ring-white', sizes[size], className)}
      />
    );
  }

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700 ring-2 ring-white',
        sizes[size],
        className,
      )}
    >
      {initials || '?'}
    </span>
  );
}

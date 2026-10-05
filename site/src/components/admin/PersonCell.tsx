import { Avatar } from '../ui';

interface PersonCellProps {
  firstName?: string;
  lastName?: string;
  picture?: string | null;
  subtitle?: string;
}

export default function PersonCell({ firstName = '', lastName = '', picture, subtitle }: PersonCellProps) {
  const name = `${firstName} ${lastName}`.trim();
  return (
    <div className="flex items-center gap-3">
      <Avatar path={picture} name={name} size="sm" />
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-900">{name || 'Unknown'}</p>
        {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

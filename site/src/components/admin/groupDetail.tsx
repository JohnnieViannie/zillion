import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import GroupManager from '../groups/GroupManager';

export default function AdminGroupDetail() {
  const { groupId } = useParams<{ groupId: string }>();
  const { state } = useLocation() as { state: { name?: string } | null };

  return (
    <GroupManager
      groupId={groupId}
      title={state?.name ? `${state.name}'s group` : 'Group'}
      description="Acting on behalf of this account holder. Members added here get an email invitation."
      headerExtra={
        <Link to="/admin/groups" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> All groups
        </Link>
      }
    />
  );
}

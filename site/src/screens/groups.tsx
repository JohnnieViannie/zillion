import GroupManager from '../components/groups/GroupManager';
import { getStoredUser } from '../lib/user';

export default function Groups() {
  return <GroupManager groupId={getStoredUser().user_id} />;
}

import axios from 'axios';
import { BellOff } from 'lucide-react';
import SlideOver from './layout/SlideOver';
import EmptyState from './ui/EmptyState';
import { cn } from '../lib/format';
import { getStoredUser } from '../lib/user';
import type { UserNote } from '../types';

type NoteProps = {
  isVisible: boolean;
  onClose: () => void;
  notes: UserNote[];
};

function Note({ isVisible, onClose, notes }: NoteProps) {
  const handleNoteClick = async (noteId: number) => {
    try {
      const userId = getStoredUser().user_id;
      if (userId) {
        await axios.post('https://zillioncapital.app/server/mark_read.php', {
          note_id: noteId,
          user_id: userId,
        });
      } else {
        console.error('User ID is missing');
      }
    } catch (error) {
      console.error('Error marking note as read:', error);
    }
  };

  const unread = notes.filter((n) => n.status === 'unread').length;

  return (
    <SlideOver
      open={isVisible}
      onClose={onClose}
      title="Notifications"
      description={unread > 0 ? `You have ${unread} unread message${unread > 1 ? 's' : ''}` : 'You are all caught up'}
    >
      {notes.length > 0 ? (
        <ul className="divide-y divide-slate-100">
          {notes.map((note, index) => {
            const isUnread = note.status === 'unread';
            return (
              <li key={note.id ?? index}>
                <button
                  type="button"
                  onClick={() => handleNoteClick(note.id)}
                  className={cn(
                    'flex w-full gap-3 px-5 py-4 text-left transition hover:bg-slate-50',
                    isUnread && 'bg-brand-50/40',
                  )}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white p-1.5 ring-1 ring-slate-200">
                    <img src="/logo.png" alt="" className="h-full w-full object-contain" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">Zillion Capital</span>
                      {isUnread && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600">
                          <span className="h-2 w-2 rounded-full bg-brand-600" />
                          New
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block whitespace-pre-line break-words text-sm text-slate-600">{note.note}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={<BellOff className="h-6 w-6" />}
          title="No notifications"
          description="Announcements and account updates will show up here."
        />
      )}
    </SlideOver>
  );
}

export default Note;

import axios from 'axios';
import MyData from '../hooks/user';

// Define the Note type
interface Note {
  id: number;
  note: string;
  status: 'read' | 'unread';
}

// Define the UserData type
interface UserData {
  data: {
    note: Note[];
  };
}

type NoteProps = {
  isVisible: boolean;
  onClose: () => void;  // Updated type for the onClose prop
};

function Note({ isVisible, onClose }: NoteProps) {
  const { userData } = MyData() as {
    userData: UserData | null;
  };

  const noteData: Note[] = userData?.data?.note || [];

  const handleNoteClick = async (noteId: number) => {
    try {
      const storedUserData = localStorage.getItem('userData');

      if (storedUserData) {
        const parsedUserData = JSON.parse(storedUserData);
        const userId = parsedUserData.user?.user_id;

        if (userId) {
          const response = await axios.post('https://zillioncapital.app/server/mark_read.php', {
            note_id: noteId,
            user_id: userId,
          });

          if (response.data.success) {
            // Handle success case if needed
          }
        } else {
          console.error('User ID is missing');
        }
      } else {
        console.error('No user data found in local storage');
      }
    } catch (error) {
      console.error('Error marking note as read:', error);
    }
  };

  return (
    <div className={`messages-section ${isVisible ? "show" : ""}`}>
      <button className="messages-close" onClick={onClose}>  {/* Updated to call onClose */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="feather feather-x-circle"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      </button>
      <div className="projects-section-header">
        <p>Notifications</p>
      </div>
      <div className="messages">
        {noteData.length > 0 ? (
          noteData.map((note: Note, index: number) => (
            <div
              className={`message-box ${note.status === 'unread' ? 'unread' : ''}`}
              key={index} 
              onClick={() => handleNoteClick(note.id)}
            >
              <img
                src="https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?ixid=MXwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHw%3D&ixlib=rb-1.2.1&auto=format&fit=crop&w=900&q=60"
                alt="participant"
              />
              <div className="message-content">
                <div className="message-header">
                  <div  className="name">Admin</div>
                </div>
                <p className="message-line">{note.note}</p>
                <p className={`message-line time ${note.status === 'unread' ? 'unread' : ''}`}>
                  {note.status === 'unread' ? 'New' : ''}
                </p>
              </div>
            </div>
          ))
        ) : (
          <p>No notifications available.</p>
        )}
      </div>
    </div>
  );
}

export default Note;
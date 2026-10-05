import { useState } from 'react';
import axios from 'axios';
import { Megaphone } from 'lucide-react';
import { Alert, Button, Modal, Textarea } from '../ui';

function AddNote() {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [notificationText, setNotificationText] = useState<string>('');
  const [result, setResult] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setResult(null);
  };

  const handleSendNotification = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setResult(null);

    try {
      const response = await axios.post('https://zillioncapital.app/server/send_note.php', {
        message: notificationText,
      });
      if (response.status === 200) {
        setResult({ tone: 'success', message: 'Notification sent successfully!' });
        setNotificationText('');
      } else {
        setResult({ tone: 'error', message: 'Failed to send notification' });
      }
    } catch (error) {
      console.error('Error:', error);
      setResult({ tone: 'error', message: 'Failed to send notification' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setIsModalOpen(true)} leftIcon={<Megaphone className="h-4 w-4 text-brand-600" />}>
        Notification
      </Button>

      <Modal
        open={isModalOpen}
        onClose={handleCloseModal}
        title="Send notification"
        description="Broadcast a message to all members"
        icon={<Megaphone className="h-5 w-5" />}
      >
        <form onSubmit={handleSendNotification} className="space-y-4">
          <Textarea
            label="Message"
            rows={5}
            value={notificationText}
            onChange={(e) => setNotificationText(e.target.value)}
            placeholder="Write your announcement…"
            required
            autoFocus
          />
          {result && <Alert tone={result.tone}>{result.message}</Alert>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={handleCloseModal}>
              Close
            </Button>
            <Button type="submit" loading={isLoading}>
              {isLoading ? 'Sending...' : 'Send'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default AddNote;

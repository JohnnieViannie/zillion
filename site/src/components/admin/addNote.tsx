import {  useState } from 'react';
import axios from "axios";
function AddNote(){
  
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [notificationText, setNotificationText] = useState<string>('');
    const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => setIsModalOpen(false);

  const handleSendNotification = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await axios.post('https://zillioncapital.app/server/send_note.php', {
        message: notificationText,
      });

      if (response.status === 200) {
        alert('Notification sent successfully!');
        setIsModalOpen(false);
        setNotificationText('');
      } else {
        alert('Failed to send notification');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to send notification');
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <>                  
    <button className="btn d-inline-flex btn-sm btn-primary mx-1" onClick={handleOpenModal}>
                       <span className="pe-2">
                          <i className="bi bi-plus"></i>
                        </span>
                        <span> Notification</span>
                      </button>
                            {isModalOpen && (
        <div className="modal-overlay show" style={{ display: 'block' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Send Notification</h5>
                <button type="button" className="btn-close" onClick={handleCloseModal}></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleSendNotification}>
                  <div className="mb-3">
                    <label htmlFor="notification-text" className="form-label">Notification Message</label>
                    <textarea
                      id="notification-text"
                      className="form-control"
                      rows={4} // Corrected the type from string to number
                      value={notificationText}
                      onChange={(e) => setNotificationText(e.target.value)}
                      required
                    ></textarea>
                  </div>
                  <button type="submit" className="btn btn-primary">
                    {isLoading ? 'Sending...' : 'Send'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
                          </>
    )
  
}
export default AddNote;
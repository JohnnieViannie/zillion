import { useState, useEffect } from 'react';
interface TopbarProps {
  onNotificationClick: () => void;
  onBarClick: () => void;
  isBarVisible: boolean;
  onCloseBar: () => void;
}

function Topbar({
  onNotificationClick,
  onBarClick,
  isBarVisible,
  onCloseBar,
}: TopbarProps) {
  
  const [currentProfilePicture, setCurrentProfilePicture] = useState<string>('');
  const [fname, setFname] = useState<string>('');
  useEffect(() => {
    const storedUserData = localStorage.getItem('userData');
    if (storedUserData) {
      const parsedUserData = JSON.parse(storedUserData);
  
      setCurrentProfilePicture(parsedUserData.user.profile_picture);
      setFname(parsedUserData.user.first_name)
    }
  }, []);
  return (
    <div className="app-header">
      <div className="app-header-left">
        <span onClick={onBarClick} className={`app-icon non ${isBarVisible ? "" : "sideShow"}`}></span>
        <button className={`non messages-close ${isBarVisible ? "sideShow" : ""}`} onClick={onCloseBar}>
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
        <p className="app-name">Zillion Capital</p>
      </div>
      <div className="app-header-right">
        <button className="notification-btn" onClick={onNotificationClick}>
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
            className="feather feather-bell"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </button>
        <button className="profile-btn">
                   <img
                      alt="Profile"
                      src={currentProfilePicture ? `https://zillioncapital.app/server/${currentProfilePicture}` : '/avatar.png'} 
                      className="avatar avatar-sm rounded-circle me-2"
                    />
          <span>{fname}</span>
        </button>
      </div>
    </div>
  );
}

export default Topbar;
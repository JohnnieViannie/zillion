import { useEffect, useState } from "react";
import { useNavigate, Routes, Route } from "react-router-dom";
import axios from "axios";
import Topbar from "../components/topbar";
import LeftBar from "../components/leftbar";
import MainBody from "../components/body";
import Settings from "../screens/settings";
import Note from "../components/note";
import "../dash.css";

function Dashboard() {
  const navigate = useNavigate();
  const [isNoteVisible, setIsNoteVisible] = useState(false);
  const [isBarVisible, setIsBarVisible] = useState(true);

  useEffect(() => {
    const isAuthenticated = localStorage.getItem("token");
    if (!isAuthenticated) {
      navigate("/");
    }
  }, [navigate]);

  const toggleNoteVisibility = () => {
    setIsNoteVisible((prev) => !prev);
  };

  const hideNote = () => {
    setIsNoteVisible(false);
  };

  const hideBar = () => {
    setIsBarVisible(false);
  };

  const closeBar = () => {
    setIsBarVisible(true);
  };

  const handleNoteClose = async () => {
    try {
      const storedUserData = localStorage.getItem("userData");

      if (storedUserData) {
        const parsedUserData = JSON.parse(storedUserData);
        const userId = parsedUserData.user?.user_id;

        if (userId) {
          const response = await axios.post('https://zillioncapital.app/server/mark_read.php', {
            user_id: userId,
          });

          if (response.data.success) {
            
          } else {
            console.error('Failed to mark notes as read');
          }
        } else {
          console.error("User ID is missing");
        }
      } else {
        console.error("No user data found in local storage");
      }
    } catch (error) {
      console.error("Error making the request:", error);
    }

    // Hide the note after the request
    hideNote();
  };

  return (
    <div className="app-container">
      <Topbar 
        onNotificationClick={toggleNoteVisibility} 
        onBarClick={hideBar} 
        isBarVisible={isBarVisible} 
        onCloseBar={closeBar} 
      />
      <div className="app-content">
        <LeftBar isBarVisible={isBarVisible} />
        <div className="main-content">
          <Routes>
            <Route path="/" element={<MainBody />} />
            <Route path="settings" element={<Settings />} />
          </Routes>
        </div>
        <Note 
          isVisible={isNoteVisible} 
          onClose={handleNoteClose}  // Call handleNoteClose when the note is closed
        />
      </div>
    </div>
  );
}

export default Dashboard;
import React, { useState } from 'react';

interface Saver {
  rank: string;
  totalSavings: string;
  profilePic?: string;
  name: string;
}

interface RankProps {
  myRank: {
    currentUser: {
      rank: string;
      totalSavings: string;
    };
    topUsers: Saver[];
  };
}

const Rank: React.FC<RankProps> = ({ myRank }) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const handleSvgClick = () => {
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const myPosition = myRank.currentUser;
 // const topSaverz = myRank.topUsers;

  const getMotivationalMessage = () => {
    const rank = parseInt(myPosition.rank, 10);

    if (rank === 1) {
      return "Wow, you are the best of the best! You are our TOP SAVER, ranked number 1. But do you have what it takes to maintain that?";
    } else if (rank > 1 && rank <= 5) {
      return "You are now among the top 5 savers, can you hit the top spot?";
    } else if (rank > 5 && rank <= 10) {
      return "You are doing great with your savings! For better ranks, keep saving more.";
    } else if (rank > 10 && rank <= 20) {
      return "Your savings have improved, keep pushing up!";
    } else if (rank > 20) {
      return "Yes, your ranking isn't good yet. Make saving your culture, and it will improve!";
    } else {
      return "You can only improve by saving more!";
    }
  };

  return (
    <>
      <div className="projects-section-line">
        <div className="projects-status"></div>
        <div className="view-actions">
          <button className="view-btn grid-view active" title="Grid View" onClick={handleSvgClick}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="feather feather-grid"
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
          </button>
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Your Rank & Top Savers</h2>
            <p className="your-rank">
              Your current rank: <strong style={{color:"green"}}>{myPosition.rank}</strong>
            </p>
            <p className="your-savings">
              Your total savings: <strong>UGX {myPosition.totalSavings}</strong>
            </p>
            <br></br><br></br>
          <b>  <p style={{color:"green"}} className="motivation-message">
              {getMotivationalMessage()}
            </p></b>
               {/*** <h3>Top 5 Savers</h3>
  <ul className="saver-list">
              {topSaverz.length > 0 ? (
                topSaverz.map((saver, index) => (
                  <li key={index} className="saver-item">
                    <img
                      src={saver.profilePic || '/avatar.png'}
                      alt={`${saver.name}'s profile`}
                      className="profile-pic"
                    />
                    <div className="saver-details">
                      <span className="saver-name">
                        Position {saver.rank}
                      </span>
                      <span className="saver-savings">
                        UGX {saver.totalSavings}
                      </span>
                    </div>
                  </li>
                ))
              ) : (
                <li>No top savers available</li>
              )}
            </ul>***/}
            <button className="close-btn" onClick={closeModal}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default Rank;

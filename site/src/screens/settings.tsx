
import PasswordSection from'../components/password';
import ProfilePictureSection from '../components/profilepic';


function Settings() {


  const getCurrentDate = () => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric' };
    return now.toLocaleDateString(undefined, options);
  };

  const currentDate = getCurrentDate();

  return (
    <>
      <div className="projects-section">
        <div className="projects-section-header">
          <p>Settings</p>
          <p className="time">{currentDate}</p>
        </div>


        <div className="project-boxes jsGridView">
          <PasswordSection />
          <ProfilePictureSection/>

        </div>
      </div>
    </>
  );
}

export default Settings;
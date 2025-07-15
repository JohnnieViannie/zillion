import { useState, useEffect } from 'react';
import axios from 'axios';
import MyData from '../hooks/user'; // Import the custom hook

interface UserDetails {
  email: string;
  profile_picture: string;
}

interface UserResponse {
  data: {
    userDetails: UserDetails;
  };
}

function ProfilePictureSection() {
  const { userData, isLoading, error: hookError } = MyData() as {
    userData: UserResponse | null;
    isLoading: boolean;
    error: string | null; // Use string instead of ErrorType
  };

  const [newProfilePicture, setNewProfilePicture] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [currentProfilePicture, setCurrentProfilePicture] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const handlePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewProfilePicture(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  useEffect(() => {
    if (userData) {
      setEmail(userData.data.userDetails.email);
      setCurrentProfilePicture(userData.data.userDetails.profile_picture);
    }

    if (hookError) {
      setError(hookError);
    }
  }, [userData, hookError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfilePicture) {
      setError('Please select a new profile picture.');
      return;
    }

    setIsUploading(true);

    const formData = new FormData();
    formData.append('email', email);
    formData.append('profilePicture', newProfilePicture);

    try {
      const response = await axios.post('https://zillioncapital.app/server/upload_pic.php', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      if (response.data.status === 'success') {
        setSuccess('Profile picture successfully updated');
        setError('');
      } else {
        setError('Failed to update profile picture. Please try again.');
        setSuccess('');
      }
    } catch (err) {
      setError('An error occurred while updating the profile picture. Please try again.');
      setSuccess('');
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) return <p>Loading...</p>;

  return (
    <div className="project-box-wrapper profile-picture-section">
      <div className="project-box" style={{ backgroundColor: '#f9f9f9' }}>
        <h2>Update Profile Picture</h2>
        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}
        <div className="profile-picture-container">
          <div className="picture-wrapper">
            <label htmlFor="profilePicture" className="upload-label">
              <div className="current-picture">
                <img
                  src={preview || `https://zillioncapital.app/server/${currentProfilePicture}`}
                  alt="Profile"
                  className="profile-picture"
                />
                <div className="overlay">
                  <p>Change Picture</p>
                </div>
              </div>
            </label>
            <input
              type="file"
              id="profilePicture"
              accept="image/*"
              onChange={handlePictureChange}
              style={{ display: 'none' }}
            />
          </div>
        </div>
        <button 
          type="submit" 
          className="submit-button" 
          onClick={handleSubmit}
          disabled={isUploading}
        >
          {isUploading ? 'Uploading...' : 'Update'}
        </button>
      </div>
    </div>
  );
}

export default ProfilePictureSection;

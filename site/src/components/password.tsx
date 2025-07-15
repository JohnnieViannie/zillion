import React, { useState, useEffect } from 'react';
import axios from 'axios';

function PasswordSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [userEmail, setUserEmail] = useState<string>('');

  // Fetch user data from local storage using useEffect
  useEffect(() => {
    const storedUserData = localStorage.getItem('userData');
    if (storedUserData) {
      const parsedUserData = JSON.parse(storedUserData);
      setUserEmail(parsedUserData.user.email);
    }
  }, []);

  // Password validation criteria (adjust as needed)
  const validatePassword = (password: string): string | null => {
    
    if (!/[A-Z]/.test(password)) {
      return "Password must contain at least one uppercase letter.";
    }
    if (!/[a-z]/.test(password)) {
      return "Password must contain at least one lowercase letter.";
    }
    if (!/[0-9]/.test(password)) {
      return "Password must contain at least one digit.";
    }
    if (!/[!@#$%^&*]/.test(password)) {
      return "Password must contain at least one special character.";
    }
    return null;
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    // Clear previous messages
    setError('');
    setSuccess('');

    // Validate new password
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password don't match.");
      return;
    }
setIsUploading(true)
    try {
      // Send a single request with current and new password
      const response = await axios.post('https://zillioncapital.app/server/update_password.php', {
        email: userEmail,
        currentPassword,
        newPassword,
      });

      if (response.data.status === 'success') {
        setSuccess('Password successfully updated');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setIsUploading(false)
      } else {
        setError(response.data.message);
        setIsUploading(false);
      }
    } catch (err) {
      setError('An error occurred while updating the password. Please try again.');
      console.error(err);
    }
  };

  return (
    <div className="project-box-wrapper">
      <div className="project-box" style={{ backgroundColor: '#f9f9f9' }}>
        <h2>Reset Your Password</h2>
        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}
        <form onSubmit={handlePasswordChange}>
          <div className="form-group">
            <label htmlFor="currentPassword">Current Password:</label>
            <input
              type="password"
              id="currentPassword"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="newPassword">New Password:</label>
            <input
              type="password"
              id="newPassword"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm New Password:</label>
            <input
              type="password"
              id="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit">          {isUploading ? 'Updating...' : 'Update'}</button>
        </form>
      </div>
    </div>
  );
}

export default PasswordSection;

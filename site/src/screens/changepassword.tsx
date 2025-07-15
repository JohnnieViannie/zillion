import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLocation } from 'react-router-dom'; // Import to access the current URL

function ChangePassword() {
  const [formData, setFormData] = useState({ newPassword: '', confirmPassword: '' });
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const location = useLocation(); // Hook to get the current location (URL)

  useEffect(() => {
    // Extract email from the URL query parameters
    const params = new URLSearchParams(location.search);
    const emailFromUrl = params.get('email');
    setEmail(emailFromUrl);
  }, [location]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const validateForm = (): boolean => {
    const { newPassword, confirmPassword } = formData;
    if (!newPassword || !confirmPassword) {
      setError('Both fields are required.');
      return false;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!validateForm()) return;

    if (!email) {
      setError('Email not found in the URL.');
      return;
    }

    setIsLoading(true);

      
    try {
      const response = await axios.post('https://zillioncapital.app/server/changePassword.php', {
        ...formData,
        email, // Include the email in the request body
      });
      if (response.data.status === 'success') {
        setMessage('Your password has been successfully changed.');
      } else {
        setError(response.data.message || 'An error occurred. Please try again.');
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'An error occurred. Please try again.');
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="boi">
      <div className="container-reg">
        <div className="form-container-reg sign-in">
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "20px" }}>
              <img width="70" src="/logo.png" alt="Logo" />
            </div>
            <h1>Change Password</h1>
            <input
              type="password"
              name="newPassword"
              placeholder="New Password"
              value={formData.newPassword}
              onChange={handleInputChange}
            />
            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={handleInputChange}
            />
            <button type="submit">
              {isLoading ? 'Changing password...' : 'Change Password'}
            </button>
            {error && <p>{error}</p>}
            {message && <p>{message}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}

export default ChangePassword;

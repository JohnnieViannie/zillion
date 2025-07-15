import { useState } from 'react';
import axios from 'axios';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    
    if (!email) {
      setError('Email is required.');
      return;
    }

    setIsLoading(true); // Set loading status to true when submitting the form

    try {
      const response = await axios.post('https://zillioncapital.app/server/forgot.php', { email });

      if (response.data.status === 'success') {
        setSuccessMessage('Password reset link sent to your email.');
      } else {
        setError(response.data.message || 'Failed to send password reset link.');
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'An error occurred. Please try again.');
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false); // Set loading status back to false once the request is complete
    }
  };

  return (
    <div className="boi">
      <div className="container-reg">
        <div className="form-container-reg">
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "20px" }}>
              <img width="70" src="/logo.png" alt="Logo" />
            </div>
            <h1>Forgot Password</h1>
            <span>Enter your email to reset your password</span>
            <input
              type="email"
              name="email"
              placeholder="Email"
              value={email}
              onChange={handleInputChange}
            />
            <button type="submit">
              {isLoading ? 'Processing...' : 'Send Reset Link'}
            </button>
            {error && <p>{error}</p>}
            {successMessage && <p>{successMessage}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;

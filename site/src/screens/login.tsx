import { useState } from 'react';
import axios from 'axios';

function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // State to toggle password visibility

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const validateForm = (): boolean => {
    const { email, password } = formData;
    if (!email || !password) {
      setError('Email and password are required.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;

    setIsLoading(true);

    try {
      const url = isSignUp ? 'https://zillioncapital.app/server/signup.php' : 'https://zillioncapital.app/server/login.php';
      const response = await axios.post(url, formData);
      if (response.data.status === 'success') {
        localStorage.setItem('token', 'viannie');
        localStorage.setItem('userData', JSON.stringify(response.data));
        window.location.href = isSignUp ? '/' : '/dashboard';
      } else {
        setError("Wrong password or email");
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
        <div className={`form-container-reg ${isSignUp ? 'sign-up' : 'sign-in'}`}>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "20px" }}>
              <img width="70" src="/logo.png" alt="Logo" />
            </div>
            <h1>{isSignUp ? 'Create Account' : 'Sign In'}</h1>
            <span>{isSignUp ? 'or use your email for registration' : 'or use your email for login'}</span>
            {isSignUp && <input type="text" name="name" placeholder="Name" />}
            <input
              type="email"
              name="email"
              placeholder="Email"
              value={formData.email}
              onChange={handleInputChange}
            />
            <div style={{ position: 'relative', width:'100%' }}>
              <input 
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleInputChange}
              />
              <span
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {showPassword ? (
<img width="20px" src ="/eye.png"/>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8zm8 4.5a4.5 4.5 0 100-9 4.5 4.5 0 000 9zm0-1a3.5 3.5 0 110-7 3.5 3.5 0 010 7z"/>
                  </svg>
                )}
              </span>
            </div>
            <button type="submit">
              {isLoading ? (isSignUp ? 'Registering...' : 'Logging in...') : (isSignUp ? 'Sign Up' : 'Sign In')}
            </button>
            <a href="/forgot"><p>Forgot password?</p></a>
            {error && <p style={{color:'red'}}>{error}</p>}
          </form>
        </div>
        <div className="toggle-container-reg sm-hide">
          <div className="toggle">
            <div className="toggle-panel toggle-left">
              <h1>Welcome Back!</h1>
              <p>Enter your personal details to use all site features</p>
              <button className="hidden" id="login" onClick={() => setIsSignUp(false)}>
                Sign In
              </button>
            </div>
            <div className="toggle-panel toggle-right">
              <h1>Hello, Welcome to Zillion Capital</h1>
              <p>Register with your personal details to use all site features</p>
              <button className="hidden" id="register" onClick={() => setIsSignUp(true)}>
                Sign Up
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;

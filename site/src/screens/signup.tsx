import { useState, ChangeEvent, FormEvent } from 'react';
import axios from 'axios';
import 'react-phone-input-2/lib/style.css'; // Import the styling for the phone input
import PhoneInput from 'react-phone-input-2';

function Signup() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: '',
    secondName: '',
    email: '',
    phoneNumber: '',
    day: '',
    month: '',
    year: '',
    gender: '',
    password: '',
  });
  const [verificationCode, setVerificationCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // State to toggle password visibility

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePhoneChange = (value: string) => {
    setFormData({
      ...formData,
      phoneNumber: value,
    });
  };

  const validateForm = () => {
    const { firstName, secondName, email, phoneNumber, day, month, year, gender, password } = formData;
    if (!firstName || !secondName || !email || !phoneNumber || !day || !month || !year || !gender || !password) {
      setError('All fields are required.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) return;

    const dateOfBirth = `${formData.year}-${formData.month}-${formData.day}`;
    const dataToSubmit = { ...formData, dateOfBirth };

    setIsLoading(true);

    try {
      const response = await axios.post('https://zillioncapital.app/server/signup.php', dataToSubmit);
      
      if (response.data.status === 'success') {
        const generatedCode = Math.floor(100000 + Math.random() * 900000).toString();
        localStorage.setItem('verificationCode', generatedCode);
        
        await axios.post('https://zillioncapital.app/server/verify.php', {
          email: formData.email,
          code: generatedCode,
          name: formData.firstName,
        });

        setStep(4);
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'An error occurred. Please try again.');
        console.log(err);
      } else {
        setError('An unexpected error occurred. Please try again.');
        console.log(err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerificationSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const storedCode = localStorage.getItem('verificationCode');
    
    if (verificationCode === storedCode) {
      localStorage.removeItem('verificationCode');
      window.location.href = '/';
    } else {
      setError('Invalid verification code. Please try again.');
    }
  };

  const nextStep = () => {
    setError('');
    setStep(step + 1);
  };

  const prevStep = () => {
    setError('');
    setStep(step - 1);
  };

  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const years = Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="bodi">
      <div className="container-reg" id="container-reg">
        <div className="form-container-reg sign-in">
          <form onSubmit={step === 3 ? handleSubmit : handleVerificationSubmit}>
            <div style={{ marginBottom: "20px" }}>
              <img width="70" src="/logo.png" alt="Logo" />
            </div>
            <h1>{step < 3 ? 'Create Account' : 'Verify Your Account'}</h1>

            {step === 1 && (
              <>
                <input
                  type="text"
                  name="firstName"
                  placeholder="First Name"
                  value={formData.firstName}
                  onChange={handleInputChange}
                />
                <input
                  type="text"
                  name="secondName"
                  placeholder="Second Name"
                  value={formData.secondName}
                  onChange={handleInputChange}
                />
              </>
            )}

            {step === 2 && (
              <>
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  value={formData.email}
                  onChange={handleInputChange}
                />
                <PhoneInput
                  country={'ug'}
                  value={formData.phoneNumber}
                  onChange={handlePhoneChange}
                  placeholder="Phone Number"
                  enableAreaCodes={true}
                  enableTerritories={true}
                  disableDropdown={false}
                  autoFormat={true}
                />
              </>
            )}

            {step === 3 && (
              <>
                <p>Enter date of birth</p>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <select
                    name="day"
                    value={formData.day}
                    onChange={handleInputChange}
                    style={{ width: '30%' }}
                  >
                    <option value="">Day</option>
                    {days.map(day => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>

                  <select
                    name="month"
                    value={formData.month}
                    onChange={handleInputChange}
                    style={{ width: '35%' }}
                  >
                    <option value="">Month</option>
                    {months.map((month, index) => (
                      <option key={index} value={index + 1}>{month}</option>
                    ))}
                  </select>

                  <select
                    name="year"
                    value={formData.year}
                    onChange={handleInputChange}
                    style={{ width: '35%' }}
                  >
                    <option value="">Year</option>
                    {years.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <br />
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>

                <div style={{ position: 'relative', width: '100%' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={handleInputChange}
                    style={{ width: '100%' }}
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
                      <img width="20px" src="/eye.png" alt="Hide" />
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8zm8 4.5a4.5 4.5 0 100-9 4.5 4.5 0 000 9zm0-1a3.5 3.5 0 110-7 3.5 3.5 0 010 7z"/>
                      </svg>
                    )}
                  </span>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <p>A verification code has been sent to your email. Please enter the code below:</p>
                <input
                  type="text"
                  name="verificationCode"
                  placeholder="Verification Code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                />
              </>
            )}

            {error && <p style={{color:'red'}}>{error}</p>}

            <div className="button-container-reg">
              <div className="button-container" style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                {step > 1 && step < 4 && <button type="button" onClick={prevStep}>Previous</button>}
                {step < 3 && <button type="button" onClick={nextStep}>Next</button>}
                {step === 3 && <button type="submit">{isLoading ? 'Processing...' : 'Submit'}</button>}
                {step === 4 && <button type="submit">Verify</button>}
              </div>
            </div>
          </form>
        </div>
        <div className="toggle-container-reg sm-hide">
          <div className="toggle">
            <div className="toggle-panel toggle-right">
              <h1><b>Hello, Welcome to Zillion Capital</b></h1>
              <p>Register with your personal details to use all site features</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;

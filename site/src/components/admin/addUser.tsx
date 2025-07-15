import { useState, ChangeEvent, FormEvent } from 'react';
import axios from 'axios';
import 'react-phone-input-2/lib/style.css'; // Import the styling for the phone input
import PhoneInput from 'react-phone-input-2';
function AddUser(){
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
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
   
  });
    const handlePhoneChange = (value: string) => {
    setFormData({
      ...formData,
      phoneNumber: value,
    });
  };

  const validateForm = () => {
    const { firstName, secondName, email, phoneNumber, day, month, year, gender} = formData;
    if (!firstName || !secondName || !email || !phoneNumber || !day || !month || !year || !gender) {
      setError('All fields are required.');
      return false;
    }
    return true;
  };

  // Explicitly type the event as FormEvent<HTMLFormElement>
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) return;

    const dateOfBirth = `${formData.year}-${formData.month}-${formData.day}`;
    const dataToSubmit = { ...formData, dateOfBirth };
 
    setIsLoading(true);

    try {
      const response = await axios.post('https://zillioncapital.app/server/add_user.php', dataToSubmit);
      
      if (response.data.status === 'success') {

 
        setStep(4); // Move to the verification step
      } else {
        setError('An error occurred. Please try again.');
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
 

    const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => setIsModalOpen(false);

  
    const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };
  return (
    <>                  
    <a className="btn d-inline-flex btn-sm btn-neutral border-base mx-1" onClick={handleOpenModal}>
                       <span className="pe-2">
                          <i className="bi bi-plus"></i>
                        </span>
                        <span>User</span>
                      </a>
                            {isModalOpen && (
        <div className="modal-overlay show" style={{ display: 'block' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add user</h5>
                <button type="button" className="btn-close" onClick={handleCloseModal}></button>
              </div>
              <div className="modal-body">          <form onSubmit={ handleSubmit}>
           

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
                <br></br><br></br>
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
<br></br>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>

              </>
            )}

            {step === 4 && (
              <>
                <p>User has been successfully added on Zillioncapital</p>

              </>
            )}

            {error && <p>{error}</p>}

            <div className="button-container-reg">
              <div className="button-container" style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                {step > 1 && step < 5 && <button type="button" onClick={prevStep}>Previous</button>}
                {step < 3 && <button type="button" onClick={nextStep}>Next</button>}
                {step === 3 && <button type="submit">{isLoading ? 'Processing...' : 'Submit'}</button>}

              </div>
            </div>
          </form>

              </div>
            </div>
          </div>
        </div>
      )}
                          </>
    )
  
}
export default AddUser;
import { useState, ChangeEvent, FormEvent } from 'react';
import axios from 'axios';
import { CheckCircle2, UserPlus } from 'lucide-react';
import { Alert, Button, Input, Modal, PhoneField, Select, Stepper } from '../ui';

const emptyForm = {
  firstName: '',
  secondName: '',
  email: '',
  phoneNumber: '',
  day: '',
  month: '',
  year: '',
  gender: '',
};

function AddUser() {
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(emptyForm);

  const handlePhoneChange = (value: string) => {
    setFormData({ ...formData, phoneNumber: value });
  };

  const validateForm = () => {
    const { firstName, secondName, email, phoneNumber, day, month, year, gender } = formData;
    if (!firstName || !secondName || !email || !phoneNumber || !day || !month || !year || !gender) {
      setError('All fields are required.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (step < 3) {
      nextStep();
      return;
    }
    if (!validateForm()) return;

    const dateOfBirth = `${formData.year}-${formData.month}-${formData.day}`;
    const dataToSubmit = { ...formData, dateOfBirth };

    setIsLoading(true);
    try {
      const response = await axios.post('https://zillioncapital.app/server/add_user.php', dataToSubmit);
      if (response.data.status === 'success') {
        setStep(4);
      } else {
        setError('An error occurred. Please try again.');
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'An error occurred. Please try again.');
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
      console.log(err);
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
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const years = Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - i);

  const handleCloseModal = () => {
    setIsModalOpen(false);
    if (step === 4) {
      setStep(1);
      setFormData(emptyForm);
    }
    setError('');
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <>
      <Button size="sm" onClick={() => setIsModalOpen(true)} leftIcon={<UserPlus className="h-4 w-4" />}>
        Add member
      </Button>

      <Modal
        open={isModalOpen}
        onClose={handleCloseModal}
        title="Add a new member"
        description="Create a Zillion Capital account on behalf of a member"
        icon={<UserPlus className="h-5 w-5" />}
      >
        <form onSubmit={handleSubmit}>
          {step < 4 && <Stepper steps={['Name', 'Contact', 'Details']} current={step} />}

          <div className="space-y-4">
            {step === 1 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="First name" name="firstName" value={formData.firstName} onChange={handleInputChange} autoFocus />
                <Input label="Last name" name="secondName" value={formData.secondName} onChange={handleInputChange} />
              </div>
            )}

            {step === 2 && (
              <>
                <Input label="Email address" type="email" name="email" value={formData.email} onChange={handleInputChange} autoFocus />
                <PhoneField label="Phone number" value={formData.phoneNumber} onChange={handlePhoneChange} />
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <p className="mb-1.5 text-sm font-medium text-slate-700">Date of birth</p>
                  <div className="grid grid-cols-3 gap-3">
                    <Select name="day" value={formData.day} onChange={handleInputChange} aria-label="Day">
                      <option value="">Day</option>
                      {days.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </Select>
                    <Select name="month" value={formData.month} onChange={handleInputChange} aria-label="Month">
                      <option value="">Month</option>
                      {months.map((month, index) => (
                        <option key={month} value={index + 1}>
                          {month}
                        </option>
                      ))}
                    </Select>
                    <Select name="year" value={formData.year} onChange={handleInputChange} aria-label="Year">
                      <option value="">Year</option>
                      {years.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <Select label="Gender" name="gender" value={formData.gender} onChange={handleInputChange}>
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </Select>
              </>
            )}

            {step === 4 && (
              <div className="flex flex-col items-center py-6 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-50 text-accent-600">
                  <CheckCircle2 className="h-7 w-7" />
                </span>
                <p className="mt-4 font-display text-lg font-semibold text-slate-900">Member added</p>
                <p className="mt-1 text-sm text-slate-500">The user has been successfully added to Zillion Capital.</p>
              </div>
            )}

            {error && <Alert tone="error">{error}</Alert>}
          </div>

          <div className="mt-6 flex justify-end gap-2">
            {step === 4 ? (
              <Button onClick={handleCloseModal}>Done</Button>
            ) : (
              <>
                {step > 1 ? (
                  <Button variant="outline" onClick={prevStep}>
                    Back
                  </Button>
                ) : (
                  <Button variant="outline" onClick={handleCloseModal}>
                    Cancel
                  </Button>
                )}
                <Button type="submit" loading={isLoading}>
                  {step < 3 ? 'Continue' : isLoading ? 'Processing...' : 'Create member'}
                </Button>
              </>
            )}
          </div>
        </form>
      </Modal>
    </>
  );
}

export default AddUser;

import { useState, ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, ArrowRight, MailCheck } from 'lucide-react';
import AuthLayout, { PasswordInput } from '../components/layout/AuthLayout';
import { Alert, Button, Input, PhoneField, Select, Stepper } from '../components/ui';

const steps = ['Name', 'Contact', 'Details', 'Verify'];

const stepCopy: Record<number, { title: string; description: string }> = {
  1: { title: 'Create your account', description: "Let's start with your name." },
  2: { title: 'How can we reach you?', description: 'We use these to keep your account secure.' },
  3: { title: 'A few more details', description: 'Tell us about yourself and choose a password.' },
  4: { title: 'Verify your email', description: 'Enter the code we sent to your inbox.' },
};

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
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const years = Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - i);

  return (
    <AuthLayout
      title={stepCopy[step].title}
      description={stepCopy[step].description}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </>
      }
    >
      <Stepper steps={steps} current={step} />

      <form onSubmit={step === 3 ? handleSubmit : handleVerificationSubmit} className="space-y-5" noValidate>
        {error && <Alert tone="error">{error}</Alert>}

        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="First name"
              name="firstName"
              placeholder="Jane"
              autoComplete="given-name"
              value={formData.firstName}
              onChange={handleInputChange}
              autoFocus
            />
            <Input
              label="Last name"
              name="secondName"
              placeholder="Doe"
              autoComplete="family-name"
              value={formData.secondName}
              onChange={handleInputChange}
            />
          </div>
        )}

        {step === 2 && (
          <>
            <Input
              label="Email address"
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={formData.email}
              onChange={handleInputChange}
              autoFocus
            />
            <PhoneField label="Phone number" value={formData.phoneNumber} onChange={handlePhoneChange} name="phoneNumber" />
          </>
        )}

        {step === 3 && (
          <>
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-slate-700">Date of birth</span>
              <div className="grid grid-cols-[1fr_1.4fr_1.2fr] gap-3">
                <Select name="day" value={formData.day} onChange={handleInputChange} aria-label="Day">
                  <option value="">Day</option>
                  {days.map((day) => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </Select>
                <Select name="month" value={formData.month} onChange={handleInputChange} aria-label="Month">
                  <option value="">Month</option>
                  {months.map((month, index) => (
                    <option key={month} value={index + 1}>{month}</option>
                  ))}
                </Select>
                <Select name="year" value={formData.year} onChange={handleInputChange} aria-label="Year">
                  <option value="">Year</option>
                  {years.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </Select>
              </div>
            </div>

            <Select label="Gender" name="gender" value={formData.gender} onChange={handleInputChange}>
              <option value="">Select gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </Select>

            <PasswordInput
              name="password"
              placeholder="Create a password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleInputChange}
            />
          </>
        )}

        {step === 4 && (
          <>
            <div className="flex items-start gap-3 rounded-xl bg-brand-50 p-4 text-sm text-brand-800 ring-1 ring-brand-100">
              <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
              <p>
                We sent a 6-digit code to <span className="font-semibold">{formData.email}</span>. Enter it below to
                activate your account.
              </p>
            </div>
            <Input
              label="Verification code"
              name="verificationCode"
              placeholder="000000"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              className="text-center text-lg font-semibold tracking-[0.5em]"
              autoFocus
            />
          </>
        )}

        <div className="flex gap-3 pt-1">
          {step > 1 && step < 4 && (
            <Button variant="outline" size="lg" onClick={prevStep} leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back
            </Button>
          )}
          {step < 3 && (
            <Button size="lg" fullWidth className="flex-1" onClick={nextStep} rightIcon={<ArrowRight className="h-4 w-4" />}>
              Continue
            </Button>
          )}
          {step === 3 && (
            <Button type="submit" size="lg" className="flex-1" loading={isLoading}>
              {isLoading ? 'Creating account...' : 'Create account'}
            </Button>
          )}
          {step === 4 && (
            <Button type="submit" size="lg" fullWidth>
              Verify &amp; continue
            </Button>
          )}
        </div>
      </form>
    </AuthLayout>
  );
}

export default Signup;

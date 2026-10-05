import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft } from 'lucide-react';
import AuthLayout, { PasswordInput } from '../components/layout/AuthLayout';
import { Alert, Button } from '../components/ui';

function ChangePassword() {
  const [formData, setFormData] = useState({ newPassword: '', confirmPassword: '' });
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setEmail(params.get('email'));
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
        email,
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
    <AuthLayout
      title="Set a new password"
      description={
        email ? (
          <>
            Choose a new password for <span className="font-medium text-slate-700">{email}</span>.
          </>
        ) : (
          'Choose a strong password you haven’t used before.'
        )
      }
      footer={
        <Link to="/" className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        {message && (
          <Alert tone="success" title="Password updated">
            {message}{' '}
            <Link to="/" className="font-semibold underline">
              Sign in now
            </Link>
          </Alert>
        )}

        <PasswordInput
          label="New password"
          name="newPassword"
          placeholder="Enter a new password"
          autoComplete="new-password"
          value={formData.newPassword}
          onChange={handleInputChange}
        />
        <PasswordInput
          label="Confirm password"
          name="confirmPassword"
          placeholder="Re-enter your new password"
          autoComplete="new-password"
          value={formData.confirmPassword}
          onChange={handleInputChange}
        />

        <Button type="submit" size="lg" fullWidth loading={isLoading}>
          {isLoading ? 'Updating password...' : 'Update password'}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default ChangePassword;

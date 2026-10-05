import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Mail } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import { Alert, Button, Input } from '../components/ui';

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

    setIsLoading(true);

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
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      description="Enter the email linked to your account and we'll send you a reset link."
      footer={
        <Link to="/" className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        {successMessage && (
          <Alert tone="success" title="Check your inbox">
            {successMessage}
          </Alert>
        )}

        <Input
          label="Email address"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={handleInputChange}
          prefix={<Mail className="h-4 w-4" />}
          className="!pl-10"
          autoFocus
        />

        <Button type="submit" size="lg" fullWidth loading={isLoading}>
          {isLoading ? 'Sending link...' : 'Send reset link'}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default ForgotPassword;

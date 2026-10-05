import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight, Mail } from 'lucide-react';
import AuthLayout, { PasswordInput } from '../components/layout/AuthLayout';
import { Alert, Button, Input } from '../components/ui';

function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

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
      const response = await axios.post('https://zillioncapital.app/server/login.php', formData);
      if (response.data.status === 'success') {
        localStorage.setItem('token', 'viannie');
        localStorage.setItem('userData', JSON.stringify(response.data));
        window.location.href = '/dashboard';
      } else {
        setError('Wrong password or email');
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
      title="Welcome back"
      description="Sign in to your Zillion Capital account to continue."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-semibold text-brand-600 hover:text-brand-700">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && <Alert tone="error">{error}</Alert>}

        <Input
          label="Email address"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={formData.email}
          onChange={handleInputChange}
          prefix={<Mail className="h-4 w-4" />}
          className="!pl-10"
        />

        <div className="space-y-2">
          <PasswordInput
            name="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            value={formData.password}
            onChange={handleInputChange}
          />
          <div className="flex justify-end">
            <Link to="/forgot" className="text-sm font-medium text-brand-600 hover:text-brand-700">
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" size="lg" fullWidth loading={isLoading} rightIcon={<ArrowRight className="h-4 w-4" />}>
          {isLoading ? 'Signing in...' : 'Sign in'}
        </Button>
        <p className="text-center text-sm text-slate-500">
          Group member?{' '}
          <Link to="/member-login" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in here
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Login;

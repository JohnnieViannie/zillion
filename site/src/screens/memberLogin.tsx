import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight, Mail } from 'lucide-react';
import AuthLayout, { PasswordInput } from '../components/layout/AuthLayout';
import { Alert, Button, Input } from '../components/ui';
import { SERVER_URL } from '../lib/user';
import { saveMemberSession } from '../lib/member';

export default function MemberLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password) {
      setError('Email and password are required.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(`${SERVER_URL}/member_login.php`, form);
      if (data.status === 'success') {
        saveMemberSession(data.member, data.data);
        navigate('/member');
      } else {
        setError(data.message || 'Invalid email or password');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Group member sign in"
      description="Sign in with the email your group owner registered for you."
      footer={
        <>
          Account holder?{' '}
          <Link to="/" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in here
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <Input
          label="Email address"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={form.email}
          onChange={update}
          prefix={<Mail className="h-4 w-4" />}
          className="!pl-10"
          autoFocus
        />
        <PasswordInput name="password" placeholder="Enter your password" autoComplete="current-password" value={form.password} onChange={update} />
        <Button type="submit" size="lg" fullWidth loading={loading} rightIcon={<ArrowRight className="h-4 w-4" />}>
          {loading ? 'Signing in...' : 'Sign in'}
        </Button>
        <p className="text-center text-xs text-slate-500">
          New member? Use the link in your invitation email to create your password first.
        </p>
      </form>
    </AuthLayout>
  );
}

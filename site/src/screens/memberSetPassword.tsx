import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight } from 'lucide-react';
import AuthLayout, { PasswordInput } from '../components/layout/AuthLayout';
import { Alert, Button } from '../components/ui';
import { SERVER_URL } from '../lib/user';

export default function MemberSetPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const update = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.newPassword || !form.confirmPassword) {
      setError('Both fields are required.');
      return;
    }
    if (form.newPassword.length < 6) {
      setError('Use at least 6 characters.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(`${SERVER_URL}/member_set_password.php`, { token, ...form });
      if (data.status === 'success') {
        setDone(true);
      } else {
        setError(data.message || 'Could not set your password. Please try again.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout title="Invitation link required" description="Open this page from the invitation email you received.">
        <Alert tone="warning">This link is missing its invitation token. Ask your group owner to add you again to get a new email.</Alert>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={done ? "You're all set" : 'Create your password'}
      description={done ? 'Your membership is active. Sign in to see your savings.' : 'Choose a password to activate your group membership.'}
    >
      {done ? (
        <Button size="lg" fullWidth onClick={() => navigate('/member-login')} rightIcon={<ArrowRight className="h-4 w-4" />}>
          Continue to sign in
        </Button>
      ) : (
        <form onSubmit={submit} className="space-y-5" noValidate>
          {error && <Alert tone="error">{error}</Alert>}
          <PasswordInput
            label="New password"
            name="newPassword"
            placeholder="At least 6 characters"
            autoComplete="new-password"
            value={form.newPassword}
            onChange={update}
          />
          <PasswordInput
            label="Confirm password"
            name="confirmPassword"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={update}
          />
          <Button type="submit" size="lg" fullWidth loading={loading}>
            {loading ? 'Saving...' : 'Activate membership'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

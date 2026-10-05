import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Check, KeyRound, X } from 'lucide-react';
import { Alert, Button, Card, CardFooter, CardHeader, Input } from './ui';
import { cn } from '../lib/format';
import { getStoredUser } from '../lib/user';

const rules = [
  { label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'One number', test: (p: string) => /[0-9]/.test(p) },
  { label: 'One special character (!@#$%^&*)', test: (p: string) => /[!@#$%^&*]/.test(p) },
];

function PasswordSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [userEmail, setUserEmail] = useState<string>('');

  useEffect(() => {
    setUserEmail(getStoredUser().email ?? '');
  }, []);

  const validatePassword = (password: string): string | null => {
    if (!/[A-Z]/.test(password)) {
      return 'Password must contain at least one uppercase letter.';
    }
    if (!/[a-z]/.test(password)) {
      return 'Password must contain at least one lowercase letter.';
    }
    if (!/[0-9]/.test(password)) {
      return 'Password must contain at least one digit.';
    }
    if (!/[!@#$%^&*]/.test(password)) {
      return 'Password must contain at least one special character.';
    }
    return null;
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password don't match.");
      return;
    }
    setIsUploading(true);
    try {
      const response = await axios.post('https://zillioncapital.app/server/update_password.php', {
        email: userEmail,
        currentPassword,
        newPassword,
      });

      if (response.data.status === 'success') {
        setSuccess('Password successfully updated');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError('An error occurred while updating the password. Please try again.');
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card>
      <form onSubmit={handlePasswordChange}>
        <CardHeader
          title="Change password"
          description="Use a strong password you don't use anywhere else."
          icon={<KeyRound className="h-5 w-5" />}
        />
        <div className="space-y-4 p-5 sm:p-6">
          {error && <Alert tone="error">{error}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={confirmPassword && confirmPassword !== newPassword ? "Passwords don't match" : undefined}
              required
            />
          </div>
          <ul className="grid gap-2 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            {rules.map((rule) => {
              const ok = rule.test(newPassword);
              return (
                <li key={rule.label} className={cn('flex items-center gap-2 text-xs', ok ? 'text-accent-700' : 'text-slate-500')}>
                  <span
                    className={cn(
                      'flex h-4 w-4 items-center justify-center rounded-full',
                      ok ? 'bg-accent-100 text-accent-700' : 'bg-slate-200 text-slate-400',
                    )}
                  >
                    {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                  </span>
                  {rule.label}
                </li>
              );
            })}
          </ul>
        </div>
        <CardFooter className="justify-end">
          <Button type="submit" loading={isUploading}>
            {isUploading ? 'Updating...' : 'Update password'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export default PasswordSection;

import { useState } from 'react';
import axios from 'axios';
import { CheckCircle2, UserPlus } from 'lucide-react';
import { Alert, Button, Input, Modal } from '../ui';
import { SERVER_URL } from '../../lib/user';

interface AddMemberModalProps {
  groupId: string | number | undefined;
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
}

const emptyForm = { name: '', phone: '', email: '' };

export default function AddMemberModal({ groupId, open, onClose, onAdded }: AddMemberModalProps) {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const close = () => {
    setForm(emptyForm);
    setError('');
    setDone(false);
    onClose();
  };

  const update = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.phone.trim() || !form.email.trim()) {
      setError('Full name, phone number and email are all required.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(`${SERVER_URL}/add_members.php`, {
        user_id: groupId,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
      });
      if (data.status === 'success') {
        setDone(true);
        onAdded();
      } else {
        setError(data.message || 'Could not add member. Please try again.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Add member"
      description="They'll receive an email invitation to set up their account."
      icon={<UserPlus className="h-5 w-5" />}
      size="sm"
      footer={
        done ? (
          <Button onClick={close}>Done</Button>
        ) : (
          <>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form="add-member-form" loading={loading}>
              Add member
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div className="flex flex-col items-center py-6 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-50 text-accent-600">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <p className="mt-4 font-display text-lg font-semibold text-slate-900">Member added</p>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            An invitation has been sent to <span className="font-medium text-slate-700">{form.email}</span>.
          </p>
        </div>
      ) : (
        <form id="add-member-form" onSubmit={submit} className="space-y-4" noValidate>
          {error && <Alert tone="error">{error}</Alert>}
          <Input label="Full name" name="name" placeholder="Enter full name" value={form.name} onChange={update} autoFocus />
          <Input label="Phone number" name="phone" type="tel" inputMode="tel" placeholder="e.g. 0701234567" value={form.phone} onChange={update} />
          <Input label="Email" name="email" type="email" placeholder="e.g. user@email.com" value={form.email} onChange={update} />
        </form>
      )}
    </Modal>
  );
}

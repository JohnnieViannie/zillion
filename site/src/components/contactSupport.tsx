import { useState } from 'react';
import axios from 'axios';
import { LifeBuoy, Send } from 'lucide-react';
import { Alert, Button, Card, CardHeader, Input, Textarea } from './ui';
import { SERVER_URL, getStoredUser } from '../lib/user';

export default function ContactSupport() {
  const user = getStoredUser();
  const [form, setForm] = useState({
    name: [user.first_name, user.last_name].filter(Boolean).join(' '),
    email: user.email ?? '',
    phone: user.phone_number ?? '',
    subject: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const update = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResult(null);
    if (Object.values(form).some((v) => !v.trim())) {
      setResult({ tone: 'error', message: 'Please fill in every field.' });
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(`${SERVER_URL}/contact.php`, form);
      if (data.success) {
        setResult({ tone: 'success', message: "Thanks! Your message has been sent. We'll get back to you by email." });
        setForm({ ...form, subject: '', message: '' });
      } else {
        setResult({ tone: 'error', message: data.message || 'Could not send your message. Please try again.' });
      }
    } catch {
      setResult({ tone: 'error', message: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Contact support" description="Questions about your account, deposits or loans? Send us a message." icon={<LifeBuoy className="h-5 w-5" />} />
      <form onSubmit={submit} className="space-y-4 p-5 sm:p-6" noValidate>
        {result && <Alert tone={result.tone}>{result.message}</Alert>}
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Name" name="name" value={form.name} onChange={update} />
          <Input label="Email" name="email" type="email" value={form.email} onChange={update} />
          <Input label="Phone" name="phone" type="tel" value={form.phone} onChange={update} />
        </div>
        <Input label="Subject" name="subject" placeholder="What do you need help with?" value={form.subject} onChange={update} />
        <Textarea label="Message" name="message" placeholder="Tell us a bit more" value={form.message} onChange={update} />
        <div className="flex justify-end">
          <Button type="submit" loading={loading} leftIcon={<Send className="h-4 w-4" />}>
            Send message
          </Button>
        </div>
      </form>
    </Card>
  );
}

import { forwardRef, useState, type ReactNode } from 'react';
import { Eye, EyeOff, Lock, PiggyBank, ShieldCheck, TrendingUp } from 'lucide-react';
import { Input } from '../ui';

interface AuthLayoutProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

const highlights = [
  { icon: PiggyBank, title: 'Grow your savings', text: 'Track every deposit and the interest you earn in real time.' },
  { icon: TrendingUp, title: 'Fair, fast loans', text: 'Borrow up to 3x your savings with clear, simple repayment plans.' },
  { icon: ShieldCheck, title: 'Secure by default', text: 'Your account and transactions are protected end to end.' },
];

export default function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen bg-white font-sans">
      <aside className="relative hidden w-[46%] max-w-2xl overflow-hidden bg-brand-950 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 p-2 shadow-lg">
            <img src="/logo.png" alt="Zillion Capital" className="h-full w-full object-contain" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">Zillion Capital</span>
        </div>

        <div className="relative space-y-10">
          <div className="space-y-4">
            <h2 className="font-display text-4xl font-bold leading-tight tracking-tight text-white xl:text-5xl">
              Save smarter.
              <br />
              <span className="text-peach-300">Borrow with confidence.</span>
            </h2>
            <p className="max-w-md text-base leading-relaxed text-brand-100/80">
              One place to manage your savings, loans and investments with Zillion Capital.
            </p>
          </div>

          <ul className="space-y-5">
            {highlights.map(({ icon: Icon, title: t, text }) => (
              <li key={t} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-peach-300 ring-1 ring-white/10">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{t}</p>
                  <p className="text-sm text-brand-100/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-brand-200/60">
          &copy; {new Date().getFullYear()} Zillion Capital. All rights reserved.
        </p>
      </aside>

      <main className="flex flex-1 flex-col bg-slate-50/60 lg:bg-white">
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-md animate-fade-in">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 p-1.5 ring-1 ring-brand-100">
                <img src="/logo.png" alt="Zillion Capital" className="h-full w-full object-contain" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-slate-900">Zillion Capital</span>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-slate-200/70 sm:p-8 lg:p-0 lg:shadow-none lg:ring-0">
              <div className="mb-7 space-y-1.5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
                {description && <p className="text-sm text-slate-500">{description}</p>}
              </div>
              {children}
            </div>

            {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
          </div>
        </div>
        <p className="flex items-center justify-center gap-1.5 pb-6 text-xs text-slate-400">
          <Lock className="h-3.5 w-3.5" /> Secured connection
        </p>
      </main>
    </div>
  );
}

interface PasswordInputProps {
  label?: ReactNode;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  autoComplete?: string;
  hint?: ReactNode;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ label = 'Password', ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    return (
      <div className="relative">
        <Input ref={ref} label={label} type={visible ? 'text' : 'password'} className="pr-11" {...props} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-3 top-[2.1rem] flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    );
  },
);
PasswordInput.displayName = 'PasswordInput';

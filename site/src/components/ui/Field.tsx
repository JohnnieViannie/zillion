import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { UploadCloud, FileCheck2 } from 'lucide-react';
import { cn } from '../../lib/format';

interface FieldWrapperProps {
  id?: string;
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function FieldWrapper({ id, label, hint, error, className, children }: FieldWrapperProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-rose-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

const controlBase =
  'block w-full rounded-xl border-slate-300 bg-white text-sm text-slate-900 shadow-sm placeholder:text-slate-400 ' +
  'focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:bg-slate-50 disabled:text-slate-500';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  prefix?: ReactNode;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, prefix, id, className, wrapperClassName, ...props }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <FieldWrapper id={inputId} label={label} hint={hint} error={error} className={wrapperClassName}>
        <div className="relative">
          {prefix && (
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-sm font-medium text-slate-500">
              {prefix}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'form-input h-11',
              controlBase,
              prefix && 'pl-14',
              error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15',
              className,
            )}
            {...props}
          />
        </div>
      </FieldWrapper>
    );
  },
);
Input.displayName = 'Input';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  wrapperClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, id, className, wrapperClassName, children, ...props }, ref) => {
    const autoId = useId();
    const selectId = id ?? autoId;
    return (
      <FieldWrapper id={selectId} label={label} hint={hint} error={error} className={wrapperClassName}>
        <select ref={ref} id={selectId} className={cn('form-select h-11', controlBase, className)} {...props}>
          {children}
        </select>
      </FieldWrapper>
    );
  },
);
Select.displayName = 'Select';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  wrapperClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, hint, error, id, className, wrapperClassName, ...props }, ref) => {
    const autoId = useId();
    const textareaId = id ?? autoId;
    return (
      <FieldWrapper id={textareaId} label={label} hint={hint} error={error} className={wrapperClassName}>
        <textarea ref={ref} id={textareaId} rows={4} className={cn('form-textarea', controlBase, className)} {...props} />
      </FieldWrapper>
    );
  },
);
Textarea.displayName = 'Textarea';

interface FileInputProps {
  label?: ReactNode;
  hint?: ReactNode;
  accept?: string;
  file: File | null;
  onChange: (file: File | null) => void;
}

export function FileInput({ label, hint, accept, file, onChange }: FileInputProps) {
  const id = useId();
  return (
    <FieldWrapper id={id} label={label} hint={hint}>
      <label
        htmlFor={id}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition',
          file ? 'border-accent-300 bg-accent-50/50' : 'border-slate-300 bg-slate-50 hover:border-brand-400 hover:bg-brand-50/40',
        )}
      >
        {file ? (
          <FileCheck2 className="h-8 w-8 text-accent-600" />
        ) : (
          <UploadCloud className="h-8 w-8 text-slate-400" />
        )}
        <span className="text-sm font-medium text-slate-700">
          {file ? file.name : 'Click to upload a file'}
        </span>
        <span className="text-xs text-slate-500">{file ? 'Click to replace' : 'PNG, JPG or PDF'}</span>
        <input
          id={id}
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
      </label>
    </FieldWrapper>
  );
}

interface PhoneFieldProps {
  label?: ReactNode;
  hint?: ReactNode;
  value?: string;
  onChange: (value: string) => void;
  name?: string;
  autoFocus?: boolean;
  required?: boolean;
}

const countries = [
  { iso: 'UG', flag: '🇺🇬', code: '256' },
  { iso: 'KE', flag: '🇰🇪', code: '254' },
  { iso: 'TZ', flag: '🇹🇿', code: '255' },
  { iso: 'RW', flag: '🇷🇼', code: '250' },
  { iso: 'SS', flag: '🇸🇸', code: '211' },
  { iso: 'BI', flag: '🇧🇮', code: '257' },
  { iso: 'CD', flag: '🇨🇩', code: '243' },
  { iso: 'GB', flag: '🇬🇧', code: '44' },
  { iso: 'US', flag: '🇺🇸', code: '1' },
];

export function PhoneField({ label, hint, value = '', onChange, name = 'phone', autoFocus, required }: PhoneFieldProps) {
  const id = useId();
  const digits = value.replace(/\D/g, '');
  const [country, setCountry] = useState(
    () => countries.find((c) => digits.startsWith(c.code)) ?? countries[0],
  );
  const local = digits.startsWith(country.code) ? digits.slice(country.code.length) : digits;

  const emit = (code: string, localDigits: string) => {
    const clean = localDigits.replace(/\D/g, '').replace(/^0+/, '');
    onChange(clean ? code + clean : code);
  };

  return (
    <FieldWrapper id={id} label={label} hint={hint}>
      <div className="flex rounded-xl shadow-sm focus-within:ring-4 focus-within:ring-brand-500/15">
        <select
          aria-label="Country code"
          value={country.iso}
          onChange={(e) => {
            const next = countries.find((c) => c.iso === e.target.value) ?? countries[0];
            setCountry(next);
            emit(next.code, local);
          }}
          className="form-select h-11 w-[6.75rem] shrink-0 rounded-l-xl rounded-r-none border-r-0 border-slate-300 bg-slate-50 pr-8 text-sm text-slate-700 focus:border-brand-500 focus:ring-0"
        >
          {countries.map((c) => (
            <option key={c.iso} value={c.iso}>
              {c.flag} +{c.code}
            </option>
          ))}
        </select>
        <input
          id={id}
          type="tel"
          inputMode="tel"
          name={name}
          required={required}
          autoFocus={autoFocus}
          autoComplete="tel-national"
          placeholder="700 123 456"
          value={local}
          onChange={(e) => emit(country.code, e.target.value)}
          className="form-input h-11 min-w-0 flex-1 rounded-l-none rounded-r-xl border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-0"
        />
      </div>
    </FieldWrapper>
  );
}

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  description?: ReactNode;
}

export function Checkbox({ label, description, className, ...props }: CheckboxProps) {
  const id = useId();
  return (
    <label htmlFor={id} className={cn('flex cursor-pointer items-start gap-3', className)}>
      <input
        id={id}
        type="checkbox"
        className="form-checkbox mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        {...props}
      />
      <span>
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        {description && <span className="block text-xs text-slate-500">{description}</span>}
      </span>
    </label>
  );
}

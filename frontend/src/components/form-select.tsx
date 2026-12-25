import { useId, type ComponentProps } from 'react';
import { Label } from './ui/label';

type FormSelectProps = ComponentProps<'select'> & {
  label: string;
  placeholder: string;
  options: { id: number; name: string }[];
  error?: string;
};

export function FormSelect({
  label,
  placeholder,
  options,
  error,
  ...select
}: FormSelectProps) {
  const id = useId();
  const messageId = `${id}-mensaje`;

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? messageId : undefined}
        className="h-8 w-full min-w-0 rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm"
        {...select}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
      {error && (
        <p id={messageId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

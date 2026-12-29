import { useId, type ComponentProps } from 'react';
import { Label } from './ui/label';

type FormTextareaProps = ComponentProps<'textarea'> & {
  label: string;
  error?: string;
};

export function FormTextarea({ label, error, ...textarea }: FormTextareaProps) {
  const id = useId();
  const messageId = `${id}-mensaje`;

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <textarea
        id={id}
        rows={4}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? messageId : undefined}
        className="w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm"
        {...textarea}
      />
      {error && (
        <p id={messageId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

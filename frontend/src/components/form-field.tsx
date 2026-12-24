import { useId, type ComponentProps } from 'react';
import { Input } from './ui/input';
import { Label } from './ui/label';

type FormFieldProps = ComponentProps<'input'> & {
  label: string;
  error?: string;
  hint?: string;
};

export function FormField({ label, error, hint, ...input }: FormFieldProps) {
  const id = useId();
  const messageId = `${id}-mensaje`;
  const message = error ?? hint;

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={message ? messageId : undefined}
        {...input}
      />
      {message && (
        <p
          id={messageId}
          className={
            error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'
          }
        >
          {message}
        </p>
      )}
    </div>
  );
}

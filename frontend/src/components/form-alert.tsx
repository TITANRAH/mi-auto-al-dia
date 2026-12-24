type FormAlertProps = {
  tone?: 'error' | 'info';
  children?: string;
};

export function FormAlert({ tone = 'error', children }: FormAlertProps) {
  if (!children) return null;

  return tone === 'error' ? (
    <p role="alert" className="text-sm text-destructive">
      {children}
    </p>
  ) : (
    <p role="status" className="rounded-lg border bg-muted p-3 text-sm">
      {children}
    </p>
  );
}

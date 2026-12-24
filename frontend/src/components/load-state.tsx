import { FormAlert } from './form-alert';
import { Button } from './ui/button';

type LoadStateProps = {
  error?: string;
  onRetry: () => void;
};

export function LoadState({ error, onRetry }: LoadStateProps) {
  if (!error) return <p role="status">Cargando…</p>;

  return (
    <div className="space-y-4">
      <FormAlert>{error}</FormAlert>
      <Button variant="outline" onClick={onRetry}>
        Reintentar
      </Button>
    </div>
  );
}

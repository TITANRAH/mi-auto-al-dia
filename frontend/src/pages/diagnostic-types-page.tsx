import { useState } from 'react';
import { Link } from 'react-router';
import { FormAlert } from '../components/form-alert';
import { LoadState } from '../components/load-state';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { apiRequest, errorMessage } from '../lib/api-client';
import {
  formatPrice,
  sortDiagnosticTypes,
  type DiagnosticType,
} from '../lib/diagnostic-type';
import { useApiData } from '../lib/use-api-data';
import { useNotice } from '../lib/use-notice';

export function DiagnosticTypesPage() {
  const { data, error, retry } =
    useApiData<DiagnosticType[]>('/diagnostic-types');

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Tipos de diagnóstico</h1>
        <Button asChild>
          <Link to="/taller/diagnosticos/nuevo">Crear diagnóstico</Link>
        </Button>
      </div>
      {data ? (
        <DiagnosticTypeList initialTypes={data} />
      ) : (
        <LoadState error={error} onRetry={retry} />
      )}
    </section>
  );
}

function DiagnosticTypeList({
  initialTypes,
}: {
  initialTypes: DiagnosticType[];
}) {
  const [types, setTypes] = useState(initialTypes);
  const [notice, setNotice] = useState(useNotice() ?? '');
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState<number | null>(null);

  async function toggle({ id, active }: DiagnosticType) {
    setSavingId(id);
    setNotice('');
    setError('');
    try {
      const saved = await apiRequest<DiagnosticType>(
        `/diagnostic-types/${id}/status`,
        { method: 'PATCH', body: { active: !active } },
      );
      setTypes((current) =>
        sortDiagnosticTypes(
          current.map((type) => (type.id === id ? saved : type)),
        ),
      );
      setNotice(`${saved.name} quedó ${saved.active ? 'activo' : 'inactivo'}.`);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSavingId(null);
    }
  }

  if (types.length === 0) {
    return <p role="status">Aún no tienes tipos de diagnóstico</p>;
  }

  return (
    <>
      <FormAlert tone="info">{notice}</FormAlert>
      <FormAlert>{error}</FormAlert>
      {!types.some((type) => type.active) && (
        <FormAlert tone="info">
          No tienes diagnósticos activos. Necesitas al menos uno para registrar
          órdenes.
        </FormAlert>
      )}
      <ul className="divide-y rounded-lg border">
        {types.map((type) => (
          <li
            key={type.id}
            className="grid gap-2 p-3 text-sm sm:grid-cols-[3fr_1fr_1fr_auto] sm:items-center sm:gap-4"
          >
            <TextLink
              to={`/taller/diagnosticos/${type.id}`}
              className="justify-self-start rounded-sm break-words underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {type.name}
            </TextLink>
            <span>{formatPrice(type.price)}</span>
            <span>{type.active ? 'Activo' : 'Inactivo'}</span>
            <Button
              variant="outline"
              className="justify-self-start"
              aria-label={`${type.active ? 'Desactivar' : 'Reactivar'} ${type.name}`}
              disabled={savingId !== null}
              onClick={() => toggle(type)}
            >
              {type.active ? 'Desactivar' : 'Reactivar'}
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}

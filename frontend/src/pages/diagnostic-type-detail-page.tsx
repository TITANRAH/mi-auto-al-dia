import { useNavigate, useParams } from 'react-router';
import { DiagnosticTypeForm } from '../components/diagnostic-type-form';
import { LoadState } from '../components/load-state';
import { TextLink } from '../components/text-link';
import { apiRequest } from '../lib/api-client';
import type { DiagnosticType } from '../lib/diagnostic-type';
import { useApiData } from '../lib/use-api-data';

export function DiagnosticTypeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const path = `/diagnostic-types/${id}`;
  const { data, error, retry } = useApiData<DiagnosticType>(path);

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <TextLink to="/taller/diagnosticos">Volver a diagnósticos</TextLink>
      <h1 className="text-2xl font-semibold">Editar diagnóstico</h1>
      {data ? (
        <DiagnosticTypeForm
          key={data.id}
          diagnosticType={data}
          submitLabel="Guardar cambios"
          onSave={async (body) => {
            await apiRequest(path, { method: 'PATCH', body });
            await navigate('/taller/diagnosticos', {
              state: { notice: 'Datos guardados.' },
            });
          }}
        />
      ) : (
        <LoadState error={error} onRetry={retry} />
      )}
    </section>
  );
}

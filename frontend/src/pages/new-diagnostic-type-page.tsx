import { useNavigate } from 'react-router';
import { DiagnosticTypeForm } from '../components/diagnostic-type-form';
import { TextLink } from '../components/text-link';
import { apiRequest } from '../lib/api-client';

export function NewDiagnosticTypePage() {
  const navigate = useNavigate();

  return (
    <section className="mx-auto max-w-sm space-y-6">
      <TextLink to="/taller/diagnosticos">Volver a diagnósticos</TextLink>
      <h1 className="text-2xl font-semibold">Crear diagnóstico</h1>
      <DiagnosticTypeForm
        submitLabel="Crear diagnóstico"
        onSave={async (body) => {
          await apiRequest('/diagnostic-types', { method: 'POST', body });
          await navigate('/taller/diagnosticos', {
            replace: true,
            state: { notice: 'Diagnóstico creado.' },
          });
        }}
      />
    </section>
  );
}

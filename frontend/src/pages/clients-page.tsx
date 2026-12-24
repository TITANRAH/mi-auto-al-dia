import type { SubmitEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { FormField } from '../components/form-field';
import { LoadState } from '../components/load-state';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { CLIENT_STATUS, type Client } from '../lib/client';
import { useApiData } from '../lib/use-api-data';

type ClientsResponse = {
  items: Client[];
  total: number;
  page: number;
  pageSize: number;
};

export function ClientsPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get('buscar') ?? '';
  const page = Number(params.get('pagina')) || 1;
  const query = new URLSearchParams({ search, page: String(page) });
  const { data, error, retry } = useApiData<ClientsResponse>(
    `/clients?${query}`,
  );

  function goTo(nextSearch: string, nextPage: number) {
    setParams({
      ...(nextSearch && { buscar: nextSearch }),
      ...(nextPage > 1 && { pagina: String(nextPage) }),
    });
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('buscar');
    goTo(String(text).trim(), 1);
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Clientes</h1>
        <Button asChild>
          <Link to="/taller/clientes/nuevo">Registrar cliente</Link>
        </Button>
      </div>
      <form role="search" onSubmit={submit} className="flex items-end gap-2">
        <div className="max-w-sm flex-1">
          <FormField
            key={search}
            label="Buscar por nombre o correo"
            type="search"
            name="buscar"
            defaultValue={search}
          />
        </div>
        <Button type="submit" variant="outline">
          Buscar
        </Button>
      </form>
      {data ? (
        <ClientList
          data={data}
          searching={search !== ''}
          onPage={(nextPage) => goTo(search, nextPage)}
        />
      ) : (
        <LoadState error={error} onRetry={retry} />
      )}
    </section>
  );
}

type ClientListProps = {
  data: ClientsResponse;
  searching: boolean;
  onPage: (page: number) => void;
};

function ClientList({ data, searching, onPage }: ClientListProps) {
  const { items, total, page, pageSize } = data;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  if (total === 0) {
    return (
      <p role="status">
        {searching
          ? 'No encontramos clientes con esa búsqueda'
          : 'Aún no tienes clientes registrados'}
      </p>
    );
  }

  return (
    <>
      <ul className="divide-y rounded-lg border">
        {items.map((client) => (
          <li
            key={client.id}
            className="grid gap-1 p-3 text-sm sm:grid-cols-[2fr_3fr_2fr_1fr] sm:items-center sm:gap-4"
          >
            <TextLink to={`/taller/clientes/${client.id}`}>
              {client.name}
            </TextLink>
            <span className="break-all">{client.email}</span>
            <span>{client.phone ?? 'Sin teléfono'}</span>
            <span>{CLIENT_STATUS[client.status]}</span>
          </li>
        ))}
      </ul>
      <nav aria-label="Páginas" className="flex items-center gap-4">
        <Button
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPage(Math.min(page - 1, pages))}
        >
          Anterior
        </Button>
        <p role="status" className="text-sm">
          Página {page} de {pages}
        </p>
        <Button
          variant="outline"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          Siguiente
        </Button>
      </nav>
    </>
  );
}

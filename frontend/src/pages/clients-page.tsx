import { Link } from 'react-router';
import { LoadState } from '../components/load-state';
import { Pagination } from '../components/pagination';
import { SearchForm } from '../components/search-form';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { CLIENT_STATUS, type Client } from '../lib/client';
import { useApiData } from '../lib/use-api-data';
import { useListParams } from '../lib/use-list-params';

type ClientsResponse = {
  items: Client[];
  total: number;
  page: number;
  pageSize: number;
};

export function ClientsPage() {
  const { search, query, goTo } = useListParams();
  const { data, error, retry } = useApiData<ClientsResponse>(
    `/clients?${query}`,
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Clientes</h1>
        <Button asChild>
          <Link to="/taller/clientes/nuevo">Registrar cliente</Link>
        </Button>
      </div>
      <SearchForm
        label="Buscar por nombre o correo"
        search={search}
        onSearch={(text) => goTo(text, 1)}
      />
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
  if (data.total === 0) {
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
        {data.items.map((client) => (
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
      <Pagination {...data} onPage={onPage} />
    </>
  );
}

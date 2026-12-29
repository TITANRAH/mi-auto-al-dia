import { useSearchParams } from 'react-router';

export function useListParams() {
  const [params, setParams] = useSearchParams();
  const search = params.get('buscar') ?? '';
  const page = Number(params.get('pagina')) || 1;
  const query = new URLSearchParams({ search, page: String(page) });

  function goTo(nextSearch: string, nextPage: number) {
    setParams({
      ...(nextSearch && { buscar: nextSearch }),
      ...(nextPage > 1 && { pagina: String(nextPage) }),
    });
  }

  return { search, page, query, goTo };
}

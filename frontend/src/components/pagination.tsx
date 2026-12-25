import { Button } from './ui/button';

type PaginationProps = {
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
};

export function Pagination({ total, page, pageSize, onPage }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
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
  );
}

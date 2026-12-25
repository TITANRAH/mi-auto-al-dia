import type { SubmitEvent } from 'react';
import { FormField } from './form-field';
import { Button } from './ui/button';

type SearchFormProps = {
  label: string;
  search: string;
  onSearch: (search: string) => void;
};

export function SearchForm({ label, search, onSearch }: SearchFormProps) {
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('buscar');
    onSearch(String(text).trim());
  }

  return (
    <form role="search" onSubmit={submit} className="flex items-end gap-2">
      <div className="max-w-sm flex-1">
        <FormField
          key={search}
          label={label}
          type="search"
          name="buscar"
          defaultValue={search}
        />
      </div>
      <Button type="submit" variant="outline">
        Buscar
      </Button>
    </form>
  );
}

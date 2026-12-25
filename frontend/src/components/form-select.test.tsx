import { render, screen } from '@testing-library/react';
import { FormSelect } from './form-select';

const options = [
  { id: 1, name: 'BMW' },
  { id: 2, name: 'Toyota' },
];

describe('FormSelect', () => {
  it('RF-13: une la etiqueta con la lista y parte sin una opción elegida', () => {
    render(<FormSelect label="Marca" placeholder="Elige" options={options} />);

    const select = screen.getByLabelText('Marca');
    expect(select).toHaveValue('');
    expect(select).toHaveAttribute('aria-invalid', 'false');
    expect(
      screen.getAllByRole('option').map((option) => option.textContent),
    ).toEqual(['Elige', 'BMW', 'Toyota']);
  });

  it('RF-13: muestra el error y lo asocia con la lista', () => {
    render(
      <FormSelect
        label="Marca"
        placeholder="Elige"
        options={options}
        error="Elige una marca"
      />,
    );

    const select = screen.getByLabelText('Marca');
    expect(select).toBeInvalid();
    expect(select).toHaveAccessibleDescription('Elige una marca');
  });
});

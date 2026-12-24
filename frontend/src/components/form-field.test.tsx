import { render, screen } from '@testing-library/react';
import { FormField } from './form-field';

describe('FormField', () => {
  it('RF-15: une la etiqueta con el campo', () => {
    render(<FormField label="Correo" type="email" name="email" />);

    const input = screen.getByLabelText('Correo');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(input).not.toHaveAccessibleDescription();
  });

  it('RF-15: muestra el error y lo asocia con el campo', () => {
    render(<FormField label="Correo" error="Ingresa un correo válido" />);

    const input = screen.getByLabelText('Correo');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Ingresa un correo válido');
  });
});

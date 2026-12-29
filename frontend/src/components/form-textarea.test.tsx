import { render, screen } from '@testing-library/react';
import { FormTextarea } from './form-textarea';

describe('FormTextarea', () => {
  it('RF-11: une la etiqueta con el campo', () => {
    render(<FormTextarea label="Problema informado" />);

    const field = screen.getByLabelText('Problema informado');
    expect(field.tagName).toBe('TEXTAREA');
    expect(field).toHaveAttribute('aria-invalid', 'false');
    expect(field).not.toHaveAttribute('aria-describedby');
  });

  it('RF-11: muestra el error y lo asocia con el campo', () => {
    render(<FormTextarea label="Problema informado" error="Está vacío" />);

    const field = screen.getByLabelText('Problema informado');
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription('Está vacío');
  });
});

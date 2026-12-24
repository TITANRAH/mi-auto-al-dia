import css from './index.css?raw';

const MIN_CONTRAST = 3;

function lightnessOf(selector: string, variable: string): number {
  const block = css.split(`${selector} {`)[1].split('}')[0];
  const value = block.split(`${variable}: oklch(`)[1];
  return parseFloat(value);
}

function contrast(a: number, b: number): number {
  const lighter = Math.max(a, b) ** 3;
  const darker = Math.min(a, b) ** 3;
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Borde de foco', () => {
  it.each([
    { tema: 'claro', selector: ':root' },
    { tema: 'oscuro', selector: '.dark' },
  ])(
    'RF-10: en el tema $tema tiene contraste de al menos 3 a 1 con el fondo',
    ({ selector }) => {
      const ring = lightnessOf(selector, '--ring');
      const background = lightnessOf(selector, '--background');

      expect(contrast(ring, background)).toBeGreaterThanOrEqual(MIN_CONTRAST);
    },
  );
});

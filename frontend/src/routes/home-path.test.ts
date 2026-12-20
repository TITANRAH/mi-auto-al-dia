import { homePathFor } from './home-path';

describe('homePathFor', () => {
  it('RF-06: el perfil TALLER tiene su panel en /taller', () => {
    expect(homePathFor('TALLER')).toBe('/taller');
  });

  it('RF-06: el perfil CLIENTE tiene su panel en /cliente', () => {
    expect(homePathFor('CLIENTE')).toBe('/cliente');
  });
});

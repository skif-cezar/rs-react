import type { Page } from '@playwright/test';

const rick = {
  id: 1,
  name: 'Rick Sanchez',
  status: 'Alive',
  species: 'Human',
  gender: 'Male',
  image: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=',
  location: { name: 'Earth' },
};
const morty = { ...rick, id: 2, name: 'Morty Smith' };

export const mockApi = (page: Page) =>
  page.route(/rickandmortyapi\.com\/api\/character/u, (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    if (pathname.endsWith('/character/1')) return route.fulfill({ json: rick });
    const results = searchParams.get('page') === '2' ? [morty] : [rick];
    return route.fulfill({ json: { info: { pages: 3 }, results } });
  });

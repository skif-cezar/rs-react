import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { CharacterDetails } from './pages/CharacterDetails';

const rick = {
  id: 1,
  name: 'Rick Sanchez',
  status: 'Alive',
  species: 'Human',
  gender: 'Male',
  image: 'https://example.com/rick.png',
  location: { name: 'Citadel of Ricks' },
};
const morty = { ...rick, id: 2, name: 'Morty Smith' };
const title = /who’s out there in the multiverse/iu;

const fetchMock = vi.fn<typeof fetch>();

// Каждый вызов получает новый Response: тело читается только один раз
const respond = ({ pathname, searchParams }: URL) => {
  if (pathname.endsWith('/character/999')) return new Response(null, { status: 404 });
  if (pathname.endsWith('/character/1')) return Response.json(rick);
  const results = searchParams.get('page') === '2' ? [morty] : [rick];
  return Response.json({ info: { pages: 3 }, results });
};

const mockApi = (input: RequestInfo | URL) =>
  Promise.resolve(respond(new URL(input instanceof Request ? input.url : input)));

const LocationProbe = () => {
  const { pathname, search } = useLocation();
  return <span data-testid="location">{pathname + search}</span>;
};

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <App />
      <LocationProbe />
    </MemoryRouter>,
  );

const location = () => screen.getByTestId('location').textContent;

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(mockApi);
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('routing', () => {
  it('navigates between catalog and about', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('link', { name: 'About' }));
    expect(screen.getByRole('heading', { name: 'About' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Characters' }));
    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
    expect(location()).toBe('/?page=1');
  });

  it('shows 404 for an unknown route', () => {
    renderAt('/unknown-route');
    expect(screen.getByRole('heading', { name: /404/u })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('catalog URL', () => {
  it('normalizes an invalid page and paginates keeping search', async () => {
    const user = userEvent.setup();
    renderAt('/?search=rick&page=0');
    await waitFor(() => expect(location()).toBe('/?search=rick&page=1'));

    await user.click(await screen.findByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('heading', { name: morty.name })).toBeInTheDocument();
    expect(location()).toBe('/?search=rick&page=2');
  });

  it('resets the page on search and removes an empty search', async () => {
    const user = userEvent.setup();
    renderAt('/?page=2');
    const input = screen.getByRole('searchbox', { name: 'Character name' });

    await user.type(input, 'morty');
    expect(location()).toBe('/?page=1&search=morty');

    await user.clear(input);
    expect(location()).toBe('/?page=1');
  });
});

describe('character details', () => {
  it('renders details and preserves page and search on Close', async () => {
    const user = userEvent.setup();
    renderAt('/character/1?search=rick&page=2');
    const aside = screen.getByRole('complementary', { name: 'Character details' });

    // Имя может быть и в карточке списка, поэтому ищем внутри панели
    expect(await within(aside).findByRole('heading', { name: rick.name })).toBeInTheDocument();
    for (const text of ['Alive', 'Human', 'Male', 'Citadel of Ricks']) {
      expect(aside).toHaveTextContent(text);
    }
    expect(within(aside).getByRole('img', { name: rick.name })).toHaveAttribute('src', rick.image);

    await user.click(within(aside).getByRole('link', { name: 'Close' }));
    expect(aside).not.toBeInTheDocument();
    expect(location()).toBe('/?search=rick&page=2');
  });

  it('shows an error when the character is not found', async () => {
    renderAt('/character/999?page=1');
    const aside = screen.getByRole('complementary', { name: 'Character details' });
    expect(await within(aside).findByRole('alert')).toHaveTextContent('Nothing found.');
  });

  it('skips the request when id is missing', () => {
    render(
      <MemoryRouter>
        <CharacterDetails />
      </MemoryRouter>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Character ID is missing.');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

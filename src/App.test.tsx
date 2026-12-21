import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { App } from './App';

const renderAt = (initialEntry: string) =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <App />
    </MemoryRouter>,
  );

describe('App', () => {
  it('renders CatalogPage at "/"', () => {
    renderAt('/');
    expect(
      screen.getByRole('heading', { name: /who’s out there in the multiverse?\?/iu }),
    ).toBeInTheDocument();
  });

  it('renders CatalogPage search input synced with URL search param', () => {
    renderAt('/?page=2&search=rick');
    const searchInput = screen.getByRole('searchbox', { name: /character name/iu });
    expect(searchInput).toHaveValue('rick');
  });

  it('renders nested CharacterDetails inside CatalogPage at "/character/:id"', () => {
    renderAt('/character/42');

    expect(
      screen.getByRole('heading', { name: /who’s out there in the multiverse\?/iu }),
    ).toBeInTheDocument();

    const details = screen.getByRole('complementary', { name: /character details/iu });
    expect(details).toBeInTheDocument();
    expect(details).toHaveTextContent('Details');
  });

  it('renders AboutPage at "/about"', () => {
    renderAt('/about');
    expect(screen.getByRole('heading', { name: /about/iu })).toBeInTheDocument();
  });

  it('renders NotFoundPage and link home for unknown routes', () => {
    renderAt('/does-not-exist');

    expect(screen.getByRole('heading', { name: /404: this dimension/iu })).toBeInTheDocument();

    const homeLink = screen.getByRole('link', { name: /back to characters/iu });
    expect(homeLink).toHaveAttribute('href', '/');
  });
});

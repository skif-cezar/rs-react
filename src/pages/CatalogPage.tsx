import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router';

export const CatalogPage = () => {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const search = params.get('search') ?? '';
  const page = Number(params.get('page'));

  if (!Number.isInteger(page) || page < 1) {
    const next = new URLSearchParams(params);
    next.set('page', '1');

    return <Navigate replace to={{ pathname, search: `?${next}` }} />;
  }

  const handleSearch = (value: string) => {
    const next = new URLSearchParams(params);

    if (value) {
      next.set('search', value);
    } else {
      next.delete('search');
    }
    next.set('page', '1');

    setParams(next, { replace: true });
  };

  return (
    <>
      <h1>Who’s out there in the multiverse?</h1>
      <input
        className="search-input"
        type="search"
        aria-label="Character name"
        value={search}
        onChange={(event) => handleSearch(event.target.value)}
      />
      <div className="catalog">
        <Outlet />
      </div>
    </>
  );
};

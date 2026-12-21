import { Navigate, Outlet, useLocation } from 'react-router';
import { CatalogResults } from '../components/CatalogResults';
import { useCatalogParams } from '../hooks/useCatalogParams';

export const CatalogPage = () => {
  const { pathname } = useLocation();
  const { page, search, setSearch, setPage, redirectSearch } = useCatalogParams();

  if (redirectSearch) {
    return <Navigate replace to={{ pathname, search: redirectSearch }} />;
  }

  return (
    <>
      <h1>Who’s out there in the multiverse?</h1>
      <div className="search">
        <input
          type="search"
          aria-label="Character name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className="catalog">
        <CatalogResults page={page} search={search} onPageChange={setPage} />
        <Outlet />
      </div>
    </>
  );
};

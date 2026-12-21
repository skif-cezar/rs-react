import { useSearchParams } from 'react-router';

export const useCatalogParams = () => {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const page = Number(params.get('page'));
  const isValidPage = Number.isInteger(page) && page > 0;

  const withPage = (nextPage: number) => {
    const next = new URLSearchParams(params);
    next.set('page', String(nextPage));
    return next;
  };

  const setSearch = (value: string) => {
    const next = withPage(1);

    if (value) {
      next.set('search', value);
    } else {
      next.delete('search');
    }

    setParams(next, { replace: true });
  };

  const setPage = (nextPage: number) => setParams(withPage(nextPage));

  const redirectSearch = isValidPage ? null : `?${withPage(1)}`;

  return { page, search, setSearch, setPage, redirectSearch };
};

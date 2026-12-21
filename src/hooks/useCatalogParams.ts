import { useSearchParams } from 'react-router';

export const useCatalogParams = () => {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const page = Number(params.get('page'));
  const isValidPage = Number.isInteger(page) && page > 0;

  const firstPage = new URLSearchParams(params);
  firstPage.set('page', '1');

  const setSearch = (value: string) => {
    const next = new URLSearchParams(firstPage);

    if (value) {
      next.set('search', value);
    } else {
      next.delete('search');
    }

    setParams(next, { replace: true });
  };

  const redirectSearch = isValidPage ? null : `?${firstPage}`;

  return { page, search, setSearch, redirectSearch };
};

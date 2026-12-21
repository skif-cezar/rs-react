import { useFetch } from '../hooks/useFetch';
import { listUrl, type CharacterList } from '../types/character';

interface Props {
  page: number;
  search: string;
}

export const CatalogResults = ({ page, search }: Props) => {
  const { data, error, isLoading } = useFetch<CharacterList>(listUrl(page, search));

  return (
    <section aria-busy={isLoading}>
      {isLoading && <output className="loader">Loading characters...</output>}
      {error && <p role="alert">{error} Try another name or return to page 1.</p>}
      {data && (
        <ul className="grid">
          {data.results.map((character) => (
            <li key={character.id}>Information</li>
          ))}
        </ul>
      )}
    </section>
  );
};

import { Link, useLocation, useParams } from 'react-router';
import { useFetch } from '../hooks/useFetch';
import { characterUrl, type Character } from '../types/character';

export const CharacterDetails = () => {
  const { id } = useParams();
  const { search } = useLocation();
  const hasId = Boolean(id);
  const url = id ? characterUrl(id) : null;
  const { data, error, isLoading } = useFetch<Character>(url);

  return (
    <aside className="details" aria-label="Character details">
      <Link className="button" to={{ pathname: '/', search }}>
        Close
      </Link>
      {!hasId && <p role="alert">Character ID is missing.</p>}
      {hasId && isLoading && <output className="loader">Loading details...</output>}
      {hasId && error && <p role="alert">{error}</p>}
      {hasId && data && (
        <>
          <img src={data.image} alt={data.name} width="300" height="300" />
          <h2>{data.name}</h2>
          <dl>
            <dt>Status</dt>
            <dd>{data.status}</dd>
            <dt>Species</dt>
            <dd>{data.species}</dd>
            <dt>Gender</dt>
            <dd>{data.gender}</dd>
            <dt>Last seen</dt>
            <dd>{data.location.name}</dd>
          </dl>
        </>
      )}
    </aside>
  );
};

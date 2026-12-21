import { useFetch } from '../hooks/useFetch';
import { characterUrl, type Character } from '../types/character';

export const CharacterInfo = ({ id }: { id: string }) => {
  const { data, error, isLoading } = useFetch<Character>(characterUrl(id));

  if (isLoading) return <output className="loader">Loading details...</output>;
  if (error) return <p role="alert">{error}</p>;
  if (!data) return null;

  return (
    <>
      <img src={data.image} alt={data.name} width="300" height="300" />
      <h2>{data.name}</h2>
      <dl>
        <dt>Status</dt>
        <dd className="status" data-status={data.status}>
          {data.status}
        </dd>
        <dt>Species</dt>
        <dd>{data.species}</dd>
        <dt>Gender</dt>
        <dd>{data.gender}</dd>
        <dt>Last seen</dt>
        <dd>{data.location.name}</dd>
      </dl>
    </>
  );
};

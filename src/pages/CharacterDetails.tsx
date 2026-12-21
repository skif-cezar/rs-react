import { Link, useLocation, useParams } from 'react-router';
import { CharacterInfo } from '../components/CharacterInfo';

export const CharacterDetails = () => {
  const { id } = useParams();
  const { search } = useLocation();

  return (
    <aside className="details" aria-label="Character details">
      <Link className="button" to={{ pathname: '/', search }} aria-label="Close">
        ✕
      </Link>
      {id ? <CharacterInfo id={id} /> : <p role="alert">Character ID is missing.</p>}
    </aside>
  );
};

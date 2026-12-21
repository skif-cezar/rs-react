import { NavLink, useLocation } from 'react-router';
import type { CharacterPreview } from '../types/character';

export const CharacterCard = ({ character }: { character: CharacterPreview }) => {
  const { search } = useLocation();

  return (
    <NavLink className="card" to={{ pathname: `/character/${character.id}`, search }}>
      <img src={character.image} alt="" width="300" height="300" loading="lazy" />
      <h2>{character.name}</h2>
      <p className="status" data-status={character.status}>
        {character.species}, {character.status.toLowerCase()}
      </p>
    </NavLink>
  );
};

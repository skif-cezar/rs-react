const BASE_URL = 'https://rickandmortyapi.com/api/character';

export interface Character {
  id: number;
  name: string;
  status: 'Alive' | 'Dead' | 'unknown';
  species: string;
  gender: 'Female' | 'Male' | 'Genderless' | 'unknown';
  location: {
    name: string;
    url: string;
  };
  image: string;
}

export interface CharacterList {
  info: {
    count: number;
    pages: number;
    next: string | null;
    prev: string | null;
  };
  results: Character[];
}

export type CharacterPreview = Pick<Character, 'id' | 'name' | 'image' | 'status' | 'species'>;

export const listUrl = (page: number, search: string) => {
  const params = new URLSearchParams({ page: String(page) });

  if (search) {
    params.set('name', search);
  }

  return `${BASE_URL}/?${params}`;
};

export const characterUrl = (id: string) => `${BASE_URL}/${encodeURIComponent(id)}`;

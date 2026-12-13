import type { SavedLocation } from '../types/weather';
import { SavedLocationCard } from './SavedLocationCard';

export interface SavedLocationsProps {
  locations: SavedLocation[];
  notice?: { message: string } | null;
  onClearNotice?: () => void;
  onSelect?: (location: SavedLocation) => void;
  onRefresh: (id: string) => void;
  onRemove: (id: string) => void;
}

export function SavedLocations({
  locations,
  notice,
  onClearNotice,
  onSelect,
  onRefresh,
  onRemove,
}: SavedLocationsProps) {
  if (locations.length === 0 && !notice) {
    return null;
  }

  return (
    <section aria-labelledby="saved-locations-heading">
      <h2 id="saved-locations-heading">Сохранённые локации</h2>

      {notice && (
        <div>
          <output>{notice.message}</output>
          {onClearNotice && (
            <button type="button" onClick={onClearNotice}>
              Закрыть
            </button>
          )}
        </div>
      )}

      {locations.length > 0 && (
        <ul>
          {locations.map((location) => (
            <li key={location.id}>
              <SavedLocationCard
                location={location}
                onSelect={onSelect}
                onRefresh={onRefresh}
                onRemove={onRemove}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

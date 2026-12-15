export type Units = 'metric' | 'imperial';

export type Status = 'idle' | 'loading' | 'success' | 'error';

export interface WeatherSummary {
  tempC: number;
  code: number;
  fetchedAt: number;
}

export interface SavedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  units: Units;
  weather?: WeatherSummary;
  status: Status;
  error?: string;
}

export interface ParseResult<T> {
  value: T;
  skippedCount: number;
  corruptedRoot: boolean;
}

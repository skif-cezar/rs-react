import type { FetchWeatherResult } from '../../services/weatherApi';
import type { WeatherSummary } from '../../types/weather';

/** Подробные показатели локации. Живут только в памяти и не попадают в localStorage. */
export interface LocationDetailsState {
  data?: FetchWeatherResult | undefined;
  status: 'loading' | 'success' | 'error';
  error?: string | undefined;
}

export type DetailsById = Record<string, LocationDetailsState>;

export type MapToSummary = (result: FetchWeatherResult) => WeatherSummary;

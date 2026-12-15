import { isFiniteNumber } from './guards';

export interface WeatherConditionMeta {
  icon: string;
  label: string;
}

const CONDITION_GROUPS: ReadonlyArray<WeatherConditionMeta & { codes: readonly number[] }> = [
  { codes: [0], icon: '☀️', label: 'Ясно' },
  { codes: [1], icon: '🌤️', label: 'Преимущественно ясно' },
  { codes: [2], icon: '⛅', label: 'Переменная облачность' },
  { codes: [3], icon: '☁️', label: 'Пасмурно' },
  { codes: [45, 48], icon: '🌫️', label: 'Туман' },
  { codes: [51, 53, 55, 56, 57], icon: '🌦️', label: 'Морось' },
  { codes: [61, 63, 65, 66, 67, 80, 81, 82], icon: '🌧️', label: 'Дождь' },
  { codes: [71, 73, 75, 77, 85, 86], icon: '❄️', label: 'Снег' },
];

const CONDITION_BY_CODE: ReadonlyMap<number, WeatherConditionMeta> = new Map(
  CONDITION_GROUPS.flatMap(({ codes, icon, label }) =>
    codes.map((code): [number, WeatherConditionMeta] => [code, { icon, label }]),
  ),
);

const THUNDERSTORM_MIN_CODE = 95;
const THUNDERSTORM: WeatherConditionMeta = { icon: '⛈️', label: 'Гроза' };

/** Иконка и подпись по коду погоды WMO (open-meteo). */
export const getWeatherConditionMeta = (weatherCode: number): WeatherConditionMeta =>
  CONDITION_BY_CODE.get(weatherCode) ??
  (weatherCode >= THUNDERSTORM_MIN_CODE
    ? THUNDERSTORM
    : { icon: '🌡️', label: `Погода (код ${weatherCode})` });

export const formatNullableMetric = (value: number | null | undefined, suffix = ''): string =>
  isFiniteNumber(value) ? `${value}${suffix}` : '—';

/** Склеивает непустые части («Земля Берлин, Германия»); пустые и пробельные пропускает. */
export const joinNonEmpty = (parts: ReadonlyArray<string | null | undefined>): string =>
  parts.filter((part): part is string => Boolean(part?.trim())).join(', ');

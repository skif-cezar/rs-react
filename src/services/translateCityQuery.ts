interface MyMemoryResponse {
  responseStatus: number;
  responseDetails?: string;
  quotaFinished?: boolean;
  responseData?: {
    translatedText?: string;
  };
}

const API_URL = 'https://api.mymemory.translated.net/get';
const MAX_QUERY_BYTES = 500;

export async function translateCityQuery(
  query: string,
  signal: AbortSignal,
): Promise<string | null> {
  const normalizedQuery = query.trim();

  if (!normalizedQuery) {
    return null;
  }

  if (new TextEncoder().encode(normalizedQuery).length > MAX_QUERY_BYTES) {
    throw new Error('Название города превышает лимит 500 байт.');
  }

  const params = new URLSearchParams({
    q: normalizedQuery,
    langpair: 'ru|en',
  });

  const response = await fetch(`${API_URL}?${params.toString()}`, {
    signal,
  });

  if (!response.ok) {
    throw new Error(`MyMemory HTTP error: ${response.status}`);
  }

  const data: MyMemoryResponse = await response.json();

  if (data.quotaFinished) {
    throw new Error('Дневная квота MyMemory исчерпана.');
  }

  if (data.responseStatus !== 200) {
    throw new Error(data.responseDetails || 'Не удалось перевести название города.');
  }

  const translatedQuery = data.responseData?.translatedText?.trim();

  if (!translatedQuery) {
    return null;
  }

  return translatedQuery;
}

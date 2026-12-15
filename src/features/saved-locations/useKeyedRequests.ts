import { useCallback, useEffect, useRef, useState } from 'react';
import type { SavedLocation } from '../../types/weather';

export type RunRequest = (target: SavedLocation, controller: AbortController) => Promise<void>;

/**
 * Запросы по id сохранённой локации: не больше одного активного запроса на id,
 * повторный запрос отменяет предыдущий, все запросы отменяются при размонтировании.
 *
 * `request(id)` только ставит заявку; запрос стартует в эффекте после коммита, когда
 * `locations` уже содержит свежие данные. Поэтому `addLocation` и `request` можно
 * безопасно вызывать в одном обработчике.
 */
export const useKeyedRequests = (locations: readonly SavedLocation[], run: RunRequest) => {
  const controllersRef = useRef(new Map<string, AbortController>());
  const handledSeqRef = useRef(new Map<string, number>());
  const [seqById, setSeqById] = useState<Record<string, number>>({});

  const request = useCallback((id: string): void => {
    setSeqById((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  }, []);

  const cancel = useCallback((id: string): void => {
    controllersRef.current.get(id)?.abort();
    controllersRef.current.delete(id);
  }, []);

  useEffect(() => {
    const controllers = controllersRef.current;
    const handledSeq = handledSeqRef.current;

    for (const [id, seq] of Object.entries(seqById)) {
      if (handledSeq.get(id) === seq) continue;
      handledSeq.set(id, seq);

      const target = locations.find((location) => location.id === id);
      if (!target) continue;

      controllers.get(id)?.abort();
      const controller = new AbortController();
      controllers.set(id, controller);
      void run(target, controller).finally(() => {
        if (controllers.get(id) === controller) controllers.delete(id);
      });
    }
  }, [seqById, locations, run]);

  useEffect(() => {
    const controllers = controllersRef.current;
    return () => {
      for (const controller of controllers.values()) controller.abort();
      controllers.clear();
    };
  }, []);

  return { request, cancel };
};

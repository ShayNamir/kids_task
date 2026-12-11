import { useCallback, useEffect, useState } from 'react';

import { parentApi } from '../lib/parentApi';
import type { ChildTodayProgress } from '../types/parent';

export function useTodayProgress() {
  const [items, setItems] = useState<ChildTodayProgress[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const next = await parentApi.listTodayProgress();
      setItems(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return parentApi.subscribePending(() => {
      void refresh();
    });
  }, [refresh]);

  return { items, loading, refresh };
}

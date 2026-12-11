import { useCallback, useEffect, useState } from 'react';

import { parentApi } from '../lib/parentApi';
import type { CreateTaskInput, FamilyTask, UpdateTaskInput } from '../types/parent';

export function useParentTasks() {
  const [tasks, setTasks] = useState<FamilyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTasks(await parentApi.listTasks());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'tasks_load_failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createTask = useCallback(
    async (input: CreateTaskInput) => {
      await parentApi.createTask(input);
      await refresh();
    },
    [refresh],
  );

  const updateTask = useCallback(
    async (input: UpdateTaskInput) => {
      await parentApi.updateTask(input);
      await refresh();
    },
    [refresh],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      await parentApi.deleteTask(taskId);
      await refresh();
    },
    [refresh],
  );

  return { tasks, loading, error, refresh, createTask, updateTask, deleteTask };
}

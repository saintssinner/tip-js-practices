import { useCallback, useEffect, useRef, useState } from 'react';

const emptySnapshot = { tasks: [], categories: [], meta: { total: 0 } };

export function useTaskData({ api, filters }) {

  const { q, completed, priority, categoryId } = filters;

  const [snapshot, setSnapshot] = useState(emptySnapshot);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);

  const mountedRef = useRef(false);   
  const mutationRef = useRef(null);   

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      mutationRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setStatus('loading');
    setError(null);
    // Временный лог для КР3-2: фиксирует первое состояние загрузки.
    console.log('[useTaskData] старт загрузки: isLoading =', true, ', tasks.length =', 0);

    async function load() {
      try {
        const next = await api.loadInitialData(
          { q, completed, priority, categoryId },
          { signal: controller.signal },
        );
        if (!active) return;
        setSnapshot(next);
        setStatus('ready');
        console.log('[useTaskData] данные получены: isLoading =', false, ', tasks.length =', next.tasks.length);
      } catch (loadError) {
        if (!active || controller.signal.aborted) return;
        setError(loadError);
        setStatus('error');
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [api, q, completed, priority, categoryId, revision]);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  const mutate = useCallback(async (operation) => {
    if (!mountedRef.current || mutationRef.current) return false;

    const controller = new AbortController();
    mutationRef.current = controller; 
    setPending(true);
    setMutationError(null);

    try {
      await operation(controller.signal);
      if (!mountedRef.current || controller.signal.aborted) return false;
      setRevision((value) => value + 1); // новый GET с актуальными фильтрами
      return true;
    } catch (operationError) {
      if (mountedRef.current && !controller.signal.aborted) setMutationError(operationError);
      return false;
    } finally {
      if (mutationRef.current === controller) mutationRef.current = null; // только своя блокировка
      if (mountedRef.current) setPending(false);
    }
  }, []);

  const saveTask = useCallback((id, value) => mutate((signal) => (
    id === null ? api.createTask(value, { signal }) : api.updateTask(id, value, { signal })
  )), [api, mutate]);

  const toggleTask = useCallback((task) => mutate((signal) => (
    api.setTaskCompleted(task.id, !task.completed, { signal })
  )), [api, mutate]);

  const deleteTask = useCallback((id) => mutate((signal) => (
    api.deleteTask(id, { signal })
  )), [api, mutate]);

  const resetData = useCallback(() => mutate((signal) => (
    api.resetDemoData({ signal })
  )), [api, mutate]);

  return {
    snapshot, status, error, mutationError, pending,
    refresh, saveTask, toggleTask, deleteTask, resetData,
  };
}

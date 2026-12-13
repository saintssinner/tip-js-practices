// Все фильтры объединяются через И. Исходный массив не изменяется.
export function selectTasks(tasks, filters) {
  const hasCompleted = filters.completed !== null && filters.completed !== undefined;
  const hasPriority = filters.priority !== null && filters.priority !== undefined;
  const hasCategory = filters.categoryId !== null && filters.categoryId !== undefined;
  const needle = (filters.q ?? '').toLocaleLowerCase('ru-RU');

  if (!hasCompleted && !hasPriority && !hasCategory && !needle) return tasks;

  return tasks.filter(task => {
    if (hasCompleted && task.completed !== filters.completed) return false;
    if (hasPriority && task.priority !== filters.priority) return false;
    if (hasCategory && task.categoryId !== filters.categoryId) return false;
    if (needle && !task.title.toLocaleLowerCase('ru-RU').includes(needle)) return false;
    return true;
  });
}

// Поиск по полю id, не по индексу. Возвращает задачу или null.
export function findTask(tasks, id) {
  return tasks.find(task => task.id === id) ?? null;
}

export const priorityLabels = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

export function emptyDraft() {
  return { title: '', priority: 'medium', categoryId: '' };
}

export function draftFromTask(task) {
  return { title: task.title, priority: task.priority, categoryId: String(task.categoryId) };
}

// Проверка полей до запроса. Возвращает нормализованное значение (или null) и ошибки по полям.
export function validateDraft(draft) {
  const errors = {};
  const title = draft.title.trim();
  if (title.length < 1 || title.length > 100) errors.title = 'Название должно содержать от 1 до 100 символов.';
  if (!(draft.priority in priorityLabels)) errors.priority = 'Выберите приоритет.';
  const categoryId = Number(draft.categoryId);
  if (draft.categoryId === '' || !Number.isInteger(categoryId) || categoryId < 1) {
    errors.categoryId = 'Выберите категорию.';
  }
  if (Object.keys(errors).length > 0) return { value: null, errors };
  return { value: { title, priority: draft.priority, categoryId }, errors };
}

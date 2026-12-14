// Предметные операции ПР7: без React, DOM и сети.
// Все функции возвращают новые массивы и объекты, аргументы не изменяются.

const PRIORITIES = new Set(['low', 'medium', 'high']);
const MAX_TITLE_LENGTH = 100;

function isValidId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

export function findTaskById(tasks, id) {
  return tasks.find((task) => task.id === id);
}

// Проверка полей формы. Возвращает { valid, value, errors }.
export function validateTaskDraft(draft, categories) {
  const errors = {};
  const rawTitle = typeof draft?.title === 'string' ? draft.title.trim() : '';

  if (!rawTitle) errors.title = 'Название обязательно.';
  else if (rawTitle.length > MAX_TITLE_LENGTH) {
    errors.title = `Не длиннее ${MAX_TITLE_LENGTH} символов.`;
  }

  if (!PRIORITIES.has(draft?.priority)) errors.priority = 'Выберите приоритет.';

  // select отдаёт строку, поэтому категорию приводим к числу.
  const rawCategory = draft?.categoryId;
  const categoryId =
    typeof rawCategory === 'number' ? rawCategory : Number(String(rawCategory ?? '').trim());
  if (!Number.isInteger(categoryId) || !categories.some((category) => category.id === categoryId)) {
    errors.categoryId = 'Выберите категорию.';
  }

  if (Object.keys(errors).length > 0) return { valid: false, value: null, errors };
  return { valid: true, value: { title: rawTitle, priority: draft.priority, categoryId }, errors: {} };
}

// Фильтрация на стороне клиента. Пустая строка означает «не фильтровать».
export function selectTasks(tasks, filters) {
  const needle = (filters?.q ?? '').trim().toLocaleLowerCase('ru-RU');
  return tasks.filter((task) => {
    if (filters?.completed === 'true' && !task.completed) return false;
    if (filters?.completed === 'false' && task.completed) return false;
    if (filters?.priority && task.priority !== filters.priority) return false;
    if (filters?.categoryId && String(task.categoryId) !== String(filters.categoryId)) return false;
    if (needle && !task.title.toLocaleLowerCase('ru-RU').includes(needle)) return false;
    return true;
  });
}

export function getTaskStats(tasks) {
  const completed = tasks.filter((task) => task.completed).length;
  return { total: tasks.length, completed, active: tasks.length - completed };
}

export function addTask(tasks, value, id) {
  if (!isValidId(id)) throw new Error('id должен быть положительным целым числом.');
  if (tasks.some((task) => task.id === id)) throw new Error(`Задача с id ${id} уже существует.`);
  return [
    ...tasks,
    { id, title: value.title, priority: value.priority, categoryId: value.categoryId, completed: false },
  ];
}

export function updateTask(tasks, id, value) {
  if (!tasks.some((task) => task.id === id)) return tasks;
  return tasks.map((task) =>
    task.id === id
      ? { ...task, title: value.title, priority: value.priority, categoryId: value.categoryId }
      : task,
  );
}

export function toggleTask(tasks, id) {
  if (!isValidId(id)) return tasks;
  return tasks.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task));
}

export function removeTask(tasks, id) {
  if (!isValidId(id)) return tasks;
  return tasks.filter((task) => task.id !== id);
}

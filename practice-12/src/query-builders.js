export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед добавлением % их нужно экранировать.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters) {
  const conditions = [];
  const values = [];

  if (filters.completed !== null) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }
  if (filters.priority !== null) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }
  if (filters.categoryId !== null) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }
  if (filters.q) {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  const where = conditions.length > 0 ? `\nWHERE ${conditions.join(' AND ')}` : '';
  return {
    text: `SELECT${taskColumns}\nFROM public.tasks${where}\nORDER BY id`,
    values,
  };
}

const UPDATE_COLUMNS = [
  ['title', 'title'],
  ['completed', 'completed'],
  ['priority', 'priority'],
  ['categoryId', 'category_id'],
];

export function buildUpdateTaskQuery(id, changes) {
  const assignments = [];
  const values = [];

  // Порядок полей фиксированный и не зависит от порядка ключей входного JSON.
  for (const [field, column] of UPDATE_COLUMNS) {
    if (!Object.hasOwn(changes, field)) continue;
    values.push(changes[field]);
    assignments.push(`${column} = $${values.length}`);
  }

  if (assignments.length === 0) {
    throw new Error('Нет допустимых изменяемых полей: нужен хотя бы один из title, completed, priority, categoryId.');
  }

  values.push(id);
  return {
    text: `UPDATE public.tasks\nSET ${assignments.join(', ')}\nWHERE id = $${values.length}\nRETURNING${taskColumns}`,
    values,
  };
}

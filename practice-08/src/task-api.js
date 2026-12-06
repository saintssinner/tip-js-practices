// Предметный API: методы работы с задачами и категориями поверх HTTP-клиента.
const FILTER_NAMES = ['q', 'completed', 'priority', 'categoryId'];
const FIELD_NAMES = ['title', 'priority', 'categoryId'];

function pick(source, names) {
  const result = {};
  for (const name of names) if (name in source) result[name] = source[name];
  return result;
}

export function createTaskApi(client) {
  const taskPath = (id) => `/tasks/${encodeURIComponent(id)}`;

  async function getTasks(filters = {}, { signal } = {}) {
    const payload = await client.requestJson('/tasks', { query: pick(filters, FILTER_NAMES), signal });
    return { tasks: payload.data, meta: payload.meta };
  }

  async function getCategories({ signal } = {}) {
    const payload = await client.requestJson('/categories', { signal });
    return { categories: payload.data, meta: payload.meta };
  }

  // Задачи и категории запрашиваются параллельно и возвращаются одним снимком.
  async function loadInitialData(filters = {}, { signal } = {}) {
    const [tasks, categories] = await Promise.all([
      getTasks(filters, { signal }),
      getCategories({ signal }),
    ]);
    return { tasks: tasks.tasks, categories: categories.categories, meta: tasks.meta };
  }

  async function getTaskById(id, { signal } = {}) {
    return (await client.requestJson(taskPath(id), { signal })).data;
  }

  async function createTask(value, { signal } = {}) {
    const payload = await client.requestJson('/tasks', {
      method: 'POST', body: pick(value, FIELD_NAMES), signal,
    });
    return payload.data;
  }

  async function updateTask(id, value, { signal } = {}) {
    const payload = await client.requestJson(taskPath(id), {
      method: 'PATCH', body: pick(value, FIELD_NAMES), signal,
    });
    return payload.data;
  }

  async function setTaskCompleted(id, completed, { signal } = {}) {
    const payload = await client.requestJson(taskPath(id), {
      method: 'PATCH', body: { completed }, signal,
    });
    return payload.data;
  }

  async function deleteTask(id, { signal } = {}) {
    await client.requestJson(taskPath(id), { method: 'DELETE', signal });
    return null;
  }

  async function resetDemoData({ signal } = {}) {
    return (await client.requestJson('/debug/reset', { method: 'POST', signal })).data;
  }

  return {
    getTasks, getCategories, loadInitialData, getTaskById,
    createTask, updateTask, setTaskCompleted, deleteTask, resetDemoData,
  };
}

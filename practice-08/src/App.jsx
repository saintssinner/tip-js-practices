import { useState } from 'react';
import { api } from './config.js';
import { useTaskData } from './hooks/useTaskData.js';
import { emptyFilters, initialFilters, VARIANT } from './variant.js';
import TaskFilters from './components/TaskFilters.jsx';
import TaskForm from './components/TaskForm.jsx';
import TaskList from './components/TaskList.jsx';

export default function App() {
  const [filters, setFilters] = useState(initialFilters);
  const [editing, setEditing] = useState(null); // снимок редактируемой задачи, не зависит от фильтров
  const [notice, setNotice] = useState('');

  const {
    snapshot, status, error, mutationError, pending,
    refresh, saveTask, toggleTask, deleteTask, resetData,
  } = useTaskData({ api, filters });

  const { tasks, categories, meta } = snapshot;

  const locked = pending || status !== 'ready';
  const doneCount = tasks.filter((task) => task.completed).length;

  async function run(action, message) {
    setNotice('');
    const ok = await action();
    if (ok) setNotice(message);
    return ok;
  }

  async function handleSave(value) {
    const id = editing ? editing.id : null;
    const ok = await run(() => saveTask(id, value), id === null ? 'Задача создана на сервере.' : 'Изменения сохранены на сервере.');
    if (ok && editing) setEditing(null);
    return ok;
  }

  async function handleDelete(task) {
    if (!window.confirm(`Удалить задачу «${task.title}»?`)) return;
    const ok = await run(() => deleteTask(task.id), 'Задача удалена.');
    if (ok && editing?.id === task.id) setEditing(null);
  }

  function handleReset() {
    if (!window.confirm('Вернуть исходный набор данных на сервере?')) return;
    void run(resetData, 'Исходные данные восстановлены.').then((ok) => ok && setEditing(null));
  }

  return (
    <main className="app">
      <header>
        <h1>Задачи (React + API)</h1>
        <p className="muted">Практическая работа № 8 · вариант {VARIANT}</p>
      </header>

      {status === 'error' && (
        <div className="alert error" role="alert">
          <span>
            Не удалось {tasks.length > 0 || categories.length > 0 ? 'обновить' : 'загрузить'} данные: {error.message}
            {tasks.length > 0 && ' Показан последний полученный список.'}
          </span>
          <button type="button" onClick={refresh}>Обновить</button>
        </div>
      )}
      {mutationError && (
        <div className="alert error" role="alert">
          <span>Не удалось выполнить изменение: {mutationError.message}</span>
          {mutationError.details && (
            <ul>
              {Object.entries(mutationError.details).map(([field, text]) => (
                <li key={field}>{field}: {String(text)}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {notice && <div className="alert ok" role="status">{notice}</div>}

      <div className="layout">
        <div className="side">
          <TaskForm
            key={editing ? `edit-${editing.id}` : 'new'}
            categories={categories}
            editing={editing}
            disabled={locked}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
          <TaskFilters
            filters={filters}
            categories={categories}
            onChange={setFilters}
            onReset={() => setFilters(emptyFilters)}
            onRefresh={refresh}
          />
          <button type="button" className="secondary" disabled={locked} onClick={handleReset}>
            Восстановить исходные данные API
          </button>
        </div>

        <section className="card" aria-label="Список задач" aria-busy={status === 'loading'}>
          <h2>Список задач</h2>
          <p className="muted">
            Статистика последней полученной выборки: найдено {meta.total}, в работе {tasks.length - doneCount}, выполнено {doneCount}.
          </p>
          {status === 'loading' && <p role="status">Загрузка…</p>}
          {status === 'ready' && tasks.length === 0 && <p>По выбранным условиям задач нет.</p>}
          <TaskList
            tasks={tasks}
            categories={categories}
            disabled={locked}
            editingId={editing?.id}
            onToggle={(task) => void run(() => toggleTask(task), 'Статус задачи изменён.')}
            onEdit={(task) => setEditing({ ...task })}
            onDelete={handleDelete}
          />
        </section>
      </div>
    </main>
  );
}

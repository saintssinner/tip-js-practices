import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import { addTask, getTaskStats, removeTask, selectTasks, toggleTask, updateTask } from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function PracticeApp() {
  const [tasks, setTasks] = useState(() => initialTasks.map(task => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');

  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);
  const editingTask = tasks.find(task => task.id === editingId) ?? null;

  function handleSave(value) {
    if (editingId !== null) {
      if (!tasks.some(task => task.id === editingId)) return false;

      setTasks(previous => updateTask(previous, editingId, value));
      setEditingId(null);
      setMessage('Изменения сохранены.');
    } else {
      setTasks(previous => {
        const nextId = previous.reduce((max, task) => Math.max(max, task.id), 0) + 1;
        return addTask(previous, value, nextId);
      });
      setMessage('Задача добавлена.');
    }

    return true;
  }

  function handleToggle(id) {
    setTasks(previous => toggleTask(previous, id));
    setMessage('Статус задачи изменён.');
  }

  function handleEdit(id) {
    setEditingId(id);
    setMessage('');
  }

  function handleDelete(id) {
    if (!window.confirm('Удалить эту задачу?')) return;

    setTasks(previous => removeTask(previous, id));
    if (editingId === id) setEditingId(null);
    setMessage('Задача удалена.');
  }

  function handleCancel() {
    setMessage(editingId !== null ? 'Редактирование отменено.' : 'Поля формы очищены.');
    setEditingId(null);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="Задачи, к началу страницы">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M8 16.5 13.2 21 24 10" />
            </svg>
          </span>
          <span className="brand-copy"><strong>Задачи</strong><small>РАБОЧИЙ СПИСОК</small></span>
        </a>

        <div className="sidebar-menu">
          <p className="sidebar-label">ПРОСТРАНСТВО</p>
          <nav aria-label="Разделы страницы">
            <a className="nav-link is-current" href="#tasks">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="4" y="4" width="7" height="7" rx="1" />
                <rect x="13" y="4" width="7" height="7" rx="1" />
                <rect x="4" y="13" width="7" height="7" rx="1" />
                <rect x="13" y="13" width="7" height="7" rx="1" />
              </svg>
              Мои задачи
            </a>
            <a className="nav-link" href="#task-form">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="8" />
                <path d="M12 8v8M8 12h8" />
              </svg>
              Форма задачи
            </a>
          </nav>
        </div>

        <div className="sidebar-footer">
          <span>ПРАКТИЧЕСКАЯ РАБОТА 07</span>
          <p>Задачи хранятся только до перезагрузки страницы.</p>
        </div>
      </aside>

      <main className="main-content" id="top">
        <header className="page-header">
          <p className="page-eyebrow">РАБОЧЕЕ ПРОСТРАНСТВО <span>/</span> ЗАДАЧИ</p>
          <h1>Мои задачи<span className="title-dot">.</span></h1>
          <p>Планируйте дела, следите за прогрессом и ничего не забывайте.</p>
          <p className="memory-note">Данные хранятся только до перезагрузки страницы.</p>
        </header>

        <TaskStats stats={stats} />

        <div className="workspace">
          <div className="tasks-panel" id="tasks">
            <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
            <TaskList
              tasks={visibleTasks}
              categories={categories}
              totalTasks={stats.total}
              onToggle={handleToggle}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </div>

          <TaskForm
            key={editingId ?? 'new'}
            categories={categories}
            initialTask={editingTask}
            onSave={handleSave}
            onCancel={handleCancel}
            message={message}
          />
        </div>

        <footer className="page-footer">ПР 07 <span>/</span> Создание компонентного интерфейса на React</footer>
      </main>
    </div>
  );
}
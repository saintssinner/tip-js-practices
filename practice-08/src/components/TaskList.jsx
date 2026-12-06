import { priorityLabels } from '../form-validation.js';

export default function TaskList({ tasks, categories, disabled, editingId, onToggle, onEdit, onDelete }) {
  const categoryName = (id) => categories.find((category) => category.id === id)?.name ?? `Категория ${id}`;

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <li key={task.id} className={`task${task.completed ? ' done' : ''}${editingId === task.id ? ' editing' : ''}`}>
          <div className="task-main">

            <strong className="task-title">{task.title}</strong>
            <span className="task-meta">
              #{task.id} · {priorityLabels[task.priority]} приоритет · {categoryName(task.categoryId)} ·{' '}
              {task.completed ? 'выполнена' : 'в работе'}
            </span>
          </div>
          <div className="actions">
            <button type="button" disabled={disabled} onClick={() => onToggle(task)}>
              {task.completed ? 'Вернуть в работу' : 'Завершить'}
            </button>
            <button type="button" className="secondary" onClick={() => onEdit(task)}>Редактировать</button>
            <button type="button" className="danger" disabled={disabled} onClick={() => onDelete(task)}>Удалить</button>
          </div>
        </li>
      ))}
    </ul>
  );
}

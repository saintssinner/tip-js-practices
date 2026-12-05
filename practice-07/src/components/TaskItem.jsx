const priorityNames = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
};

export default function TaskItem({ task, categoryName, onToggle, onEdit, onDelete }) {
  return (
    <li className="task-item">
      <button
        className={`task-check ${task.completed ? 'is-checked' : ''}`}
        type="button"
        aria-label={`${task.completed ? 'Вернуть в работу' : 'Выполнить'}: ${task.title}`}
        aria-pressed={task.completed}
        title={task.completed ? 'Вернуть в работу' : 'Выполнить'}
        onClick={() => onToggle(task.id)}
      >
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m4.5 10 3.5 3.5 7.5-7.5" />
        </svg>
      </button>

      <div className="task-content">
        <h3 className={task.completed ? 'task-title is-completed' : 'task-title'}>{task.title}</h3>
        <div className="task-meta">
          <span>{categoryName}</span>
          <span className="meta-divider" aria-hidden="true">/</span>
          <span>Приоритет: {priorityNames[task.priority]}</span>
        </div>
        <div className="task-bottom">
          <span className={`task-status ${task.completed ? 'completed' : 'active'}`}>
            {task.completed ? 'Выполнена' : 'В работе'}
          </span>
          <div className="task-actions">
            <button type="button" onClick={() => onEdit(task.id)} aria-label={`Редактировать: ${task.title}`}>
              Редактировать
            </button>
            <button className="delete-button" type="button" onClick={() => onDelete(task.id)} aria-label={`Удалить: ${task.title}`}>
              Удалить
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}
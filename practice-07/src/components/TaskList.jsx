import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks, categories, onToggle, onEdit, onDelete, totalTasks }) {
  return (
    <section className="task-list-section" id="task-list" aria-labelledby="list-title">
      <div className="list-heading">
        <h2 id="list-title">Список задач</h2>
        <p>Найдено: <strong>{tasks.length}</strong></p>
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M5 4.5h10l4 4v11H5z" />
              <path d="M15 4.5v4h4M8.5 13h7M8.5 16h5" />
            </svg>
          </div>
          <h3>{totalTasks === 0 ? 'Пока нет задач' : 'Ничего не найдено'}</h3>
          <p>{totalTasks === 0 ? 'Добавьте первую задачу с помощью формы.' : 'Попробуйте изменить или сбросить фильтры.'}</p>
        </div>
      ) : (
        <ul className="task-list">
          {tasks.map(task => (
            <TaskItem
              key={task.id}
              task={task}
              categoryName={categories.find(category => category.id === task.categoryId)?.name ?? 'Без категории'}
              onToggle={onToggle}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
import { priorityLabels } from '../form-validation.js';

export default function TaskFilters({ filters, categories, onChange, onReset, onRefresh }) {
  const set = (name) => (event) => onChange({ ...filters, [name]: event.target.value });

  return (
    <section className="card" aria-label="Фильтры">
      <h2>Фильтры</h2>
      <div className="filters">
        <label>
          Поиск по названию
          <input type="search" value={filters.q} onChange={set('q')} placeholder="Например: провер" />
        </label>
        <label>
          Статус
          <select value={filters.completed} onChange={set('completed')}>
            <option value="">Все</option>
            <option value="false">В работе</option>
            <option value="true">Выполнены</option>
          </select>
        </label>
        <label>
          Приоритет
          <select value={filters.priority} onChange={set('priority')}>
            <option value="">Все</option>
            {Object.entries(priorityLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          Категория
          <select value={filters.categoryId} onChange={set('categoryId')}>
            <option value="">Все</option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>{category.name}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="actions">
        <button type="button" onClick={onRefresh}>Обновить</button>
        <button type="button" className="secondary" onClick={onReset}>Сбросить фильтры</button>
      </div>
    </section>
  );
}

export default function TaskFilters({ filters, categories, onChange }) {
  function handleChange(event) {
    const { name, value } = event.target;
    onChange({ ...filters, [name]: value });
  }

  function resetFilters() {
    onChange({ q: '', completed: '', priority: '', categoryId: '' });
  }

  return (
    <section className="filters" aria-labelledby="filters-title">
      <div className="section-heading">
        <div>
          <p className="section-kicker">ВАШ СПИСОК</p>
          <h2 id="filters-title">Задачи</h2>
          <p className="section-description">Найдите нужное с помощью фильтров</p>
        </div>
        <button className="reset-button" type="button" onClick={resetFilters}>
          Сбросить фильтры
        </button>
      </div>

      <div className="search-field">
        <label htmlFor="filter-search">Поиск по названию</label>
        <div className="search-control">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.3" />
            <path d="m16 16 4 4" />
          </svg>
          <input
            id="filter-search"
            name="q"
            type="search"
            placeholder="Например, подготовить отчёт"
            value={filters.q}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="filter-grid">
        <div className="field">
          <label htmlFor="filter-status">Статус</label>
          <select id="filter-status" name="completed" value={filters.completed} onChange={handleChange}>
            <option value="">Все статусы</option>
            <option value="false">В работе</option>
            <option value="true">Выполнена</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-priority">Приоритет</label>
          <select id="filter-priority" name="priority" value={filters.priority} onChange={handleChange}>
            <option value="">Все приоритеты</option>
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-category">Категория</label>
          <select id="filter-category" name="categoryId" value={filters.categoryId} onChange={handleChange}>
            <option value="">Все категории</option>
            {categories.map(category => (
              <option key={category.id} value={String(category.id)}>{category.name}</option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
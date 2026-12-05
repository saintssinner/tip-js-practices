export default function TaskStats({ stats }) {
  return (
    <section className="overview" aria-labelledby="stats-title">
      <div className="overview-heading">
        <h2 id="stats-title">Общая статистика</h2>
        <p>По всем задачам, независимо от фильтров</p>
      </div>
      <dl className="stats">
        <div className="stat">
          <dt>Всего задач</dt>
          <dd>{stats.total}</dd>
        </div>
        <div className="stat">
          <dt>В работе</dt>
          <dd>{stats.active}</dd>
        </div>
        <div className="stat">
          <dt>Выполнено</dt>
          <dd>{stats.completed}</dd>
        </div>
      </dl>
    </section>
  );
}
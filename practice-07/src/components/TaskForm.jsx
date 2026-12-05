import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';

export default function TaskForm({ categories, initialTask = null, onSave, onCancel, message }) {
  function emptyDraft() {
    return { title: '', priority: 'medium', categoryId: String(categories[0]?.id ?? '') };
  }

  const [draft, setDraft] = useState(() => initialTask
    ? { title: initialTask.title, priority: initialTask.priority, categoryId: String(initialTask.categoryId) }
    : emptyDraft());
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setDraft(previous => ({ ...previous, [name]: value }));
    setErrors(previous => {
      const next = { ...previous };
      delete next[name];
      return next;
    });
    setSaveError('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const result = validateTaskDraft(draft, categories);
    setErrors(result.errors);
    setSaveError('');

    if (!result.valid) return;

    if (!onSave(result.value)) {
      setSaveError('Не удалось сохранить задачу. Попробуйте ещё раз.');
      return;
    }

    if (!initialTask) setDraft(emptyDraft());
  }

  function handleCancel() {
    setDraft(emptyDraft());
    setErrors({});
    setSaveError('');
    onCancel();
  }

  return (
    <section className="form-panel" id="task-form" aria-labelledby="form-title">
      <div className="form-heading">
        <div className="form-heading-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </div>
        <div>
          <p className="section-kicker">ПЛАНИРУЙТЕ ДЕЛА</p>
          <h2 id="form-title">{initialTask ? 'Редактирование задачи' : 'Новая задача'}</h2>
        </div>
      </div>
      <p className="form-description">
        {initialTask ? 'Измените данные и сохраните задачу.' : 'Добавьте задачу, чтобы ничего не забыть.'}
      </p>

      <form noValidate onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="task-title">Название задачи</label>
          <input
            id="task-title"
            name="title"
            type="text"
            placeholder="Что нужно сделать?"
            value={draft.title}
            onChange={handleChange}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'task-title-hint task-title-error' : 'task-title-hint'}
          />
          <p className="field-hint" id="task-title-hint">До 100 символов</p>
          {errors.title && <p className="field-error" id="task-title-error">{errors.title}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="task-priority">Приоритет</label>
          <select
            id="task-priority"
            name="priority"
            value={draft.priority}
            onChange={handleChange}
            aria-invalid={Boolean(errors.priority)}
            aria-describedby={errors.priority ? 'task-priority-error' : undefined}
          >
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
          </select>
          {errors.priority && <p className="field-error" id="task-priority-error">{errors.priority}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="task-category">Категория</label>
          <select
            id="task-category"
            name="categoryId"
            value={draft.categoryId}
            onChange={handleChange}
            aria-invalid={Boolean(errors.categoryId)}
            aria-describedby={errors.categoryId ? 'task-category-error' : undefined}
          >
            {categories.map(category => (
              <option key={category.id} value={String(category.id)}>{category.name}</option>
            ))}
          </select>
          {errors.categoryId && <p className="field-error" id="task-category-error">{errors.categoryId}</p>}
        </div>

        <div className="form-actions">
          <button className="primary-button" type="submit">
            {initialTask ? 'Сохранить изменения' : 'Добавить задачу'}
            <span aria-hidden="true">&rarr;</span>
          </button>
          <button className="secondary-button" type="button" onClick={handleCancel}>
            {initialTask ? 'Отменить' : 'Очистить'}
          </button>
        </div>
        {saveError && <p className="form-error" role="alert">{saveError}</p>}
        <p className="form-status" role="status">{message}</p>
      </form>
    </section>
  );
}
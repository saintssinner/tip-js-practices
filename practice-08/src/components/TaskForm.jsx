import { useRef, useState } from 'react';
import { draftFromTask, emptyDraft, priorityLabels, validateDraft } from '../form-validation.js';

export default function TaskForm({ categories, editing, disabled, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => (editing ? draftFromTask(editing) : emptyDraft()));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const busyRef = useRef(false); 

  const set = (name) => (event) => setDraft((current) => ({ ...current, [name]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    if (busyRef.current || disabled) return;

    const result = validateDraft(draft);
    setErrors(result.errors);
    if (!result.value) return; 

    busyRef.current = true;
    setSubmitting(true);
    try {
      const saved = await onSave(result.value);
      if (saved && !editing) {
        setDraft(emptyDraft()); 
        setErrors({});
      }
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  }

  const fieldProps = (name) => ({
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });
  const fieldError = (name) => errors[name] && <span id={`${name}-error`} className="field-error">{errors[name]}</span>;

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>{editing ? `Редактирование задачи #${editing.id}` : 'Новая задача'}</h2>
      <fieldset disabled={disabled || submitting}>
        <label>
          Название
          <input value={draft.title} onChange={set('title')} {...fieldProps('title')} />
          {fieldError('title')}
        </label>
        <label>
          Приоритет
          <select value={draft.priority} onChange={set('priority')} {...fieldProps('priority')}>
            {Object.entries(priorityLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          {fieldError('priority')}
        </label>
        <label>
          Категория
          <select value={draft.categoryId} onChange={set('categoryId')} {...fieldProps('categoryId')}>
            <option value="">Выберите категорию</option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>{category.name}</option>
            ))}
          </select>
          {fieldError('categoryId')}
        </label>
        <div className="actions">
          <button type="submit">{submitting ? 'Сохранение…' : editing ? 'Сохранить' : 'Создать'}</button>
          {editing && <button type="button" className="secondary" onClick={onCancel}>Отмена</button>}
        </div>
      </fieldset>
    </form>
  );
}

import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/errors.js';
import { validateTaskInput } from '../../src/task-validation.js';
import { parseFilters, parsePositiveId } from '../../src/validation.js';

const categories = new Set([1, 2, 3]);

test('parsePositiveId принимает диапазон integer PostgreSQL', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('2147483647'), 2147483647);
});

test('parsePositiveId отклоняет неоднозначные и недопустимые значения', () => {
  for (const value of ['0', '-1', '+1', '01', '1.0', ' 1', '2147483648', 'abc']) {
    assert.equal(parsePositiveId(value), null, value);
  }
});

test('parseFilters разбирает полный набор фильтров', () => {
  const params = new URLSearchParams({
    completed: 'false',
    priority: 'high',
    categoryId: '2',
    q: '  ПРОВЕР  ',
  });
  assert.deepEqual(parseFilters(params), {
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'ПРОВЕР',
  });
});

test('parseFilters возвращает нейтральные значения без query', () => {
  assert.deepEqual(parseFilters(new URLSearchParams()), {
    completed: null,
    priority: null,
    categoryId: null,
    q: '',
  });
});

test('parseFilters отклоняет неизвестный и повторённый параметр', () => {
  assert.throws(
    () => parseFilters(new URLSearchParams('page=1')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
  assert.throws(
    () => parseFilters(new URLSearchParams('q=a&q=b')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
});

test('validateTaskInput нормализует POST без изменения исходного объекта', () => {
  const source = { title: '  Новая задача  ', priority: 'medium', categoryId: 2 };
  const result = validateTaskInput(source, { categoryIds: categories });
  assert.deepEqual(result, { title: 'Новая задача', priority: 'medium', categoryId: 2 });
  assert.equal(source.title, '  Новая задача  ');
  assert.notEqual(result, source);
});

test('validateTaskInput сохраняет false при частичном обновлении', () => {
  assert.deepEqual(
    validateTaskInput({ completed: false }, { partial: true, categoryIds: categories }),
    { completed: false },
  );
});

const isValidationError = (error) =>
  error instanceof ApiError && error.status === 400 && error.code === 'VALIDATION_ERROR';

test('validateTaskInput отклоняет не-объект, массив и null', () => {
  const cases = [null, undefined, [], ['title'], 'строка', 42, true];
  for (const value of cases) {
    assert.throws(
      () => validateTaskInput(value, { categoryIds: categories }),
      isValidationError,
      `значение ${JSON.stringify(value)} должно быть отклонено`,
    );
  }
  // Объект без прототипа — допустимый JSON-объект, он проверяется как обычно.
  const withoutPrototype = Object.assign(Object.create(null), {
    title: 'X',
    priority: 'low',
    categoryId: 1,
  });
  assert.deepEqual(validateTaskInput(withoutPrototype, { categoryIds: categories }), {
    title: 'X',
    priority: 'low',
    categoryId: 1,
  });
});

test('validateTaskInput сообщает обязательные и неизвестные поля POST', () => {
  assert.throws(
    () => validateTaskInput({}, { categoryIds: categories }),
    (error) => {
      assert.ok(isValidationError(error));
      assert.deepEqual(Object.keys(error.details).sort(), ['categoryId', 'priority', 'title']);
      return true;
    },
  );
  assert.throws(
    () =>
      validateTaskInput(
        { title: 'X', priority: 'low', categoryId: 1, id: 35, completed: true, role: 'admin' },
        { categoryIds: categories },
      ),
    (error) => {
      assert.ok(isValidationError(error));
      assert.deepEqual(Object.keys(error.details).sort(), ['completed', 'id', 'role']);
      assert.equal(error.details.id, 'Неизвестное или запрещённое поле.');
      return true;
    },
  );
});

test('validateTaskInput отклоняет пустой PATCH и несуществующую категорию', () => {
  assert.throws(
    () => validateTaskInput({}, { partial: true, categoryIds: categories }),
    (error) => {
      assert.ok(isValidationError(error));
      assert.equal(typeof error.details.body, 'string');
      return true;
    },
  );
  assert.throws(
    () => validateTaskInput({ role: 'admin' }, { partial: true, categoryIds: categories }),
    (error) => {
      assert.ok(isValidationError(error));
      assert.equal(typeof error.details.role, 'string');
      return true;
    },
  );
  for (const categoryId of [4, 0, -1, 1.5, '2', null]) {
    assert.throws(
      () =>
        validateTaskInput({ title: 'X', priority: 'low', categoryId }, { categoryIds: categories }),
      (error) => {
        assert.ok(isValidationError(error));
        assert.equal(typeof error.details.categoryId, 'string');
        return true;
      },
      `категория ${JSON.stringify(categoryId)} должна быть отклонена`,
    );
  }
});

test('validateTaskInput проверяет границы title, priority и тип completed', () => {
  const valid = (value, options = {}) =>
    validateTaskInput(value, { categoryIds: categories, ...options });
  // title: 1 и 100 символов допустимы, 0 и 101 — нет.
  assert.equal(valid({ title: 'я', priority: 'low', categoryId: 1 }).title, 'я');
  assert.equal(valid({ title: 'я'.repeat(100), priority: 'low', categoryId: 1 }).title.length, 100);
  for (const title of ['', '   ', 42, null, 'я'.repeat(101)]) {
    assert.throws(
      () => valid({ title, priority: 'low', categoryId: 1 }),
      (error) => isValidationError(error) && typeof error.details.title === 'string',
      `title ${JSON.stringify(title)} должен быть отклонён`,
    );
  }
  for (const priority of ['urgent', 'HIGH', '', 1, null]) {
    assert.throws(
      () => valid({ title: 'X', priority, categoryId: 1 }),
      (error) => isValidationError(error) && typeof error.details.priority === 'string',
      `приоритет ${JSON.stringify(priority)} должен быть отклонён`,
    );
  }
  for (const completed of ['true', 1, 0, null]) {
    assert.throws(
      () => valid({ completed }, { partial: true }),
      (error) => isValidationError(error) && typeof error.details.completed === 'string',
      `completed ${JSON.stringify(completed)} должен быть отклонён`,
    );
  }
  assert.deepEqual(valid({ completed: true }, { partial: true }), { completed: true });
  assert.deepEqual(valid({ completed: false }, { partial: true }), { completed: false });
});

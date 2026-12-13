import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildListTasksQuery,
  buildUpdateTaskQuery,
  escapeLikePattern,
} from '../../src/query-builders.js';

const compact = (value) => value.replace(/\s+/g, ' ').trim();
const empty = { completed: null, priority: null, categoryId: null, q: '' };

test('escapeLikePattern не изменяет обычный текст', () => {
  assert.equal(escapeLikePattern('обычный текст'), 'обычный текст');
});

test('SELECT без фильтров не содержит WHERE и имеет порядок', () => {
  const query = buildListTasksQuery(empty);
  assert.deepEqual(query.values, []);
  assert.doesNotMatch(query.text, /\bWHERE\b/i);
  assert.match(compact(query.text), /FROM public\.tasks ORDER BY id$/i);
});

test('SELECT нумерует все параметры в фиксированном порядке', () => {
  const query = buildListTasksQuery({
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'api',
  });
  assert.deepEqual(query.values, [false, 'high', 2, '%api%']);
  assert.match(compact(query.text), /completed = \$1.*priority = \$2.*category_id = \$3/i);
  assert.match(compact(query.text), /title ILIKE \$4 ESCAPE '\\'/i);
});

test('UPDATE использует фиксированный порядок независимо от JSON', () => {
  const query = buildUpdateTaskQuery(34, {
    categoryId: 3,
    priority: 'low',
    title: 'Готово',
  });
  assert.deepEqual(query.values, ['Готово', 'low', 3, 34]);
  assert.match(
    compact(query.text),
    /SET title = \$1, priority = \$2, category_id = \$3 WHERE id = \$4/i,
  );
});

test('escapeLikePattern экранирует %, _ и обратную косую черту', () => {
  assert.equal(escapeLikePattern('50%_готово\\да'), '50\\%\\_готово\\\\да');
  assert.equal(escapeLikePattern('%_\\'), '\\%\\_\\\\');
  assert.equal(escapeLikePattern(''), '');
});

test('SELECT не помещает пользовательский q в SQL-текст', () => {
  const q = "x' OR 1=1 -- %_\\";
  const query = buildListTasksQuery({ completed: null, priority: null, categoryId: null, q });
  assert.deepEqual(query.values, [`%${escapeLikePattern(q)}%`]);
  assert.equal(query.text.includes(q), false);
  assert.equal(query.text.includes('OR 1=1'), false);
  assert.match(compact(query.text), /title ILIKE \$1 ESCAPE '\\' ORDER BY id$/i);
  // Числовые и boolean-фильтры тоже остаются в values, а не в тексте.
  const withNumbers = buildListTasksQuery({
    completed: false,
    priority: null,
    categoryId: '2; DROP TABLE tasks',
    q: '',
  });
  assert.deepEqual(withNumbers.values, [false, '2; DROP TABLE tasks']);
  assert.equal(withNumbers.text.includes('DROP TABLE'), false);
});

test('UPDATE одного completed сохраняет значение false', () => {
  const query = buildUpdateTaskQuery(7, { completed: false });
  assert.deepEqual(query.values, [false, 7]);
  assert.match(
    compact(query.text),
    /^UPDATE public\.tasks SET completed = \$1 WHERE id = \$2 RETURNING/i,
  );
  assert.match(compact(query.text), /category_id AS "categoryId"$/i);
});

test('UPDATE отклоняет пустой и неизвестный набор изменений', () => {
  assert.throws(() => buildUpdateTaskQuery(1, {}), /измен|пол/i);
  assert.throws(() => buildUpdateTaskQuery(1, { role: 'admin' }), /измен|пол|неизвест/i);
  assert.throws(() => buildUpdateTaskQuery(1, new Map()), /измен|пол|неизвест/i);
});

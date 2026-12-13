-- Вариант 7: название содержит API без учёта регистра, плюс категория.
-- Ожидаемые id: 16, 28. Запрос только читает данные.
SELECT t.id,
       t.title,
       t.priority,
       t.completed,
       c.id AS category_id,
       c.name AS category_name
FROM public.tasks AS t
JOIN public.categories AS c ON c.id = t.category_id
WHERE t.title ILIKE '%API%'
ORDER BY t.id;

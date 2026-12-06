export const VARIANT = 7;
export const VARIANT_INDEX = ((VARIANT - 1) % 8) + 1;

export const emptyFilters = { q: '', completed: '', priority: '', categoryId: '' };

export const initialFilters = { ...emptyFilters, q: 'провер' };

export const VARIANT_TASK_TITLE = 'ПРОВЕРИТЬ React API';

import type { SchoolFacts } from './school-facts.types';

/** Ментор школы с профилем в тестах кода экранов. */
export const MENTOR_1 = '8d9a56f6-51e7-49f0-ba58-2832b157e718';

/** Второй ментор школы. */
export const MENTOR_2 = 'a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d';

/**
 * Сведения о школе для тестов пакета: пакет не импортирует
 * `@u7-scl/assembly`, поэтому `TEST_SCHOOL` здесь недоступен. Сайта нет —
 * вариант с сайтом тест собирает поверх.
 */
export const SCHOOL_FACTS: SchoolFacts = {
  id: 'a0000000-0000-4000-8000-000000000001',
  name: 'Batys IT School',
  description: 'Крутая школа программирования',
  address: 'г. Уральск, ул. Тестовая, 10',
  contacts: { phone: '+7 777 123 4567' },
  mentors: [MENTOR_1, MENTOR_2],
  communityGroup: { url: 'https://t.me/+communityInvite' },
};

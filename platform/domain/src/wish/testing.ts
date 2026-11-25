/**
 * Вход `testing` модуля `wish` для тестов вне модуля (TST-07). Здесь —
 * только то, чего нет в контракте (`…/wish/contract`): форма записи
 * желания на диске, её статус, агрегат для подмены статуса в репозитории
 * и пулы анкет `coursePools` (тестам UC `wish`).
 */

/** Тесты UC модуля `wish`: пулы анкет по courseId (`course.json`). */
export { default as coursePools } from './wish/pools/course.json';
/** Интеграционные тесты u7-bot: подмена статуса желания в репозитории. */
export { WishAr } from './wish/wish.ar';
/** Миры u7-bot: запись желания на диске (`wish.json`) и её статус. */
export type { WishState, WishStatus } from './wish/wish.state';

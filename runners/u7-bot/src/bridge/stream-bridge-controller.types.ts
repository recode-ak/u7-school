/**
 * Цель якоря моста `stream` — что открыть в беседе по коду прошлой кнопки:
 * `<вид>[:<id>[:<id>]]`. Недоверенный вход: вид не из списка или id не по
 * схеме экрана — каталог потоков.
 */
export type StreamGoal =
  | 'catalog'
  | 'catalog:completed'
  | 'catalog:all'
  | 'create'
  | 'study'
  | `card:${string}`
  | `program:${string}`
  | `details:${string}`
  | `enroll:${string}`
  | `remove:${string}:${string}`;

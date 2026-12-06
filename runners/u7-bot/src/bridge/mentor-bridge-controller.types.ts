/**
 * Цель якоря моста `mentor` — какой экран менторинга открыть беседе:
 * `streams[:completed|archived|all]` — свои потоки с фильтром, `students:<id
 * потока>` и `students-all:<id потока>` — студенты потока, `progress:<id
 * записи>` — прогресс студента. Недоверенный вход: цель не из списка или id не
 * по схеме экрана — «Мои потоки» без фильтра.
 */
export type MentorGoal =
  | 'streams'
  | 'streams:completed'
  | 'streams:archived'
  | 'streams:all'
  | `students:${string}`
  | `students-all:${string}`
  | `progress:${string}`;

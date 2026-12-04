import { ContentSnapshotVo } from '@u7-scl/domain/course/contract';
import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';
import { VenueVo } from '../shared/stream-fields';

/**
 * Заголовок или описание: края обрезаются. Описание стоит до преобразования —
 * JSON Schema (`toJsonSchema`) обрывается на первом `transform`.
 */
const trimmed = (label: string) =>
  v.pipe(
    v.string(),
    v.description(label),
    v.transform((value) => value.trim()),
    v.nonEmpty(`${label} не может быть пустым`),
  );

/** Необязательный текст потока: поле приходит из карточки потока как есть. */
const text = (label: string) =>
  v.pipe(v.optional(v.string()), v.description(label));

/**
 * Entity потока — единственное место структуры состояния. Legacy-записи
 * читаются: нет `updatedAt` → `createdAt`, нет
 * `version` → 0 (D-36).
 */
export const StreamState = v.object({
  ...BaseEntityFields,
  schoolId: F.uuid('школы'),
  mentorId: F.uuid('ментора потока'),
  moduleId: F.uuid('модуля потока'),
  title: trimmed('Заголовок потока'),
  description: trimmed('Описание потока'),
  startDate: F.timestamp('начала потока'),
  /** Место встречи: необязательно — у потоков до поля его нет. */
  venue: v.pipe(
    v.optional(VenueVo),
    v.description('Место встречи потока: адрес или ссылка; нет — не указано'),
  ),
  status: F.picklist(
    ['enrollment', 'active', 'completed', 'archived'],
    'Статус потока: набор, идёт, завершён, в архиве',
  ),
  goal: text('Цель обучения'),
  result: text('Результат обучения'),
  rules: text('Правила прохождения'),
  additional: text('Дополнительные материалы'),
  targetAudience: text('Целевая аудитория'),
  enrollmentKey: F.sensitive(text('Кодовое слово для зачисления')),
  /**
   * Момент завершения потока: факт, ставит переход `complete`. Наружу
   * отдаётся — карточка показывает дату.
   */
  completedAt: v.optional(F.timestamp('завершения потока')),
  /**
   * Тема потока в группе студентов: `handle` — непрозрачная строка
   * `<chat_id>:<thread_id>`, домен её не разбирает; `removeAt` — момент, с
   * которого тему удаляет Job (его считает UC завершения); `announcedAt` —
   * момент напоминания «тема скоро удалится» (раз на поток). Тема жива, пока
   * ключ есть: `F.sensitive` — в handle id группы, лог и oplog без него.
   */
  topic: v.optional(
    F.sensitive(
      v.pipe(
        v.object({
          handle: v.pipe(
            v.string(),
            v.description('Ссылка на тему в группе: <chat_id>:<thread_id>'),
            v.nonEmpty('Ссылка на тему не может быть пустой'),
          ),
          removeAt: v.optional(F.timestamp('удаления темы')),
          announcedAt: v.optional(
            F.timestamp('напоминания выпускникам об удалении темы'),
          ),
        }),
        v.description(
          'Тема потока в группе студентов: ссылка и момент, с которого её удаляет Job',
        ),
      ),
    ),
  ),
  /**
   * Момент удаления темы: факт, ставит переход `markTopicRemoved`.
   * Источник «у потока была тема» для оснований группы; наружу не отдаётся.
   */
  topicRemovedAt: v.optional(F.timestamp('удаления темы потока')),
  /**
   * Момент смены кодового слова: неудачи записи попыток раньше него
   * не считаются. Ставит правка поля слова; наружу не отдаётся.
   */
  enrollmentKeyChangedAt: v.optional(
    F.timestamp('последней смены кодового слова'),
  ),
  contentSnapshot: v.pipe(
    ContentSnapshotVo,
    v.description('Снимок контента модуля на момент создания потока'),
  ),
});

export type StreamState = v.InferOutput<typeof StreamState>;

import { F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Строка каталога: подпись собирает код экрана — значок статуса и название,
 * обрезанное по пределу подписи кнопки.
 */
export const StreamRow = v.object({
  streamId: F.uuid('потока строки каталога'),
  label: v.pipe(
    v.string(),
    v.description(
      'Готовая подпись строки: значок статуса и название, до 44 знаков',
    ),
  ),
});

/** Поток каталога: адрес карточки и готовая подпись. */
export type StreamRowData = v.InferOutput<typeof StreamRow>;

/** Поля карточки потока, которые видит и по которым действует человек. */
export const StreamCardFields = {
  title: v.pipe(v.string(), v.description('Название потока')),
  description: v.pipe(
    v.string(),
    v.description('Описание потока; обрезку по лимиту делает представление'),
  ),
  mentorName: v.optional(
    v.pipe(
      v.string(),
      v.description('Имя ментора; профиль не найден — строки нет'),
    ),
  ),
  startDate: v.pipe(
    v.number(),
    v.description('Начало потока, timestamp; дата и время — по зоне места'),
  ),
  studentsCount: v.pipe(
    v.number(),
    v.integer(),
    v.minValue(0),
    v.description('Студентов потока: все записи, включая ушедших'),
  ),
  statusLabel: v.pipe(
    v.string(),
    v.description('Готовая подпись статуса: значок и словами'),
  ),
  moduleTitle: v.optional(
    v.pipe(
      v.string(),
      v.description('Название модуля потока; модуль не читается — строки нет'),
    ),
  ),
  hasReviews: v.pipe(
    v.boolean(),
    v.description('У потока есть отзывы — доступно «💬 Отзывы»'),
  ),
  isEnrolling: v.pipe(
    v.boolean(),
    v.description('Поток в наборе: записаться можно'),
  ),
  canManage: v.pipe(
    v.boolean(),
    v.description('Человек управляет потоком: ментор или администратор'),
  ),
  canActivate: v.pipe(
    v.boolean(),
    v.description('Поток можно запустить — доступно «🚀 Запустить»'),
  ),
  canComplete: v.pipe(
    v.boolean(),
    v.description('Поток можно завершить — доступно «✅ Завершить»'),
  ),
  canArchive: v.pipe(
    v.boolean(),
    v.description('Поток можно отправить в архив — доступно «📁 В архив»'),
  ),
  activeStreamId: v.optional(F.uuid('потока живой записи')),
  activeStudentId: v.optional(F.uuid('живой записи студента в этом потоке')),
};

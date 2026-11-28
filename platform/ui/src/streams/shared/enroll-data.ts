import { F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Предел неверных попыток кодового слова на экране записи. Кода «попытки
 * исчерпаны» в домене нет: лимит — понятие экрана, счётчик едет в адресе.
 */
export const ENROLL_ATTEMPTS_LIMIT = 3;

/**
 * Неверные попытки кодового слова — параметр адреса экрана записи и его же
 * данные: счётчик ведёт адрес, домен о нём не знает.
 */
export const EnrollAttempts = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(0),
  v.maxValue(ENROLL_ATTEMPTS_LIMIT),
  v.description(
    `Неверных попыток кодового слова: от 0 до предела ${ENROLL_ATTEMPTS_LIMIT}`,
  ),
);

/** Поля экрана записи: поток, набор, живая запись (своя или чужая) и счётчик попыток. */
export const StreamEnrollFields = {
  title: v.pipe(v.string(), v.description('Название потока')),
  requiresEnrollmentKey: v.pipe(
    v.boolean(),
    v.description(
      'Запись по кодовому слову: вместо кнопки «Записаться» — поле ввода',
    ),
  ),
  isEnrolling: v.pipe(
    v.boolean(),
    v.description('Поток в наборе — записаться можно'),
  ),
  hasLiveEnrollment: v.pipe(
    v.boolean(),
    v.description('У человека есть живая запись — записаться нельзя'),
  ),
  enrolledHere: v.pipe(
    v.boolean(),
    v.description(
      'Живая запись — в этом потоке: человек уже записан, запись скрыта',
    ),
  ),
  attempts: EnrollAttempts,
};

/** Поля экрана «Вы записаны»: данные только своей живой записи в потоке. */
export const StreamEnrolledFields = {
  enrolled: v.optional(
    v.pipe(
      v.object({
        title: v.pipe(v.string(), v.description('Название потока')),
        startDate: v.pipe(
          v.number(),
          v.description('Начало обучения, timestamp; дата — по зоне школы'),
        ),
        groupInvite: v.optional(
          F.sensitive(
            v.pipe(
              v.string(),
              v.description(
                'Ссылка-приглашение в группу студентов; не задана — строки нет',
              ),
            ),
          ),
        ),
      }),
      v.description(
        'Запись этого потока; нет — запись не найдена или недоступна',
      ),
    ),
  ),
};

/** Поток примеров: адрес, название, начало обучения и группа — общие у экранов записи. */
export const ENROLL_EXAMPLE = {
  streamId: 'e1a2b3c4-7777-4a5b-8c6d-7e8f90a1b207',
  title: 'JS Core — поток 5',
  startDate: Date.UTC(2026, 8, 7, 9, 0),
  groupInvite: 'https://t.me/+jsCoreP5enroll',
} as const;

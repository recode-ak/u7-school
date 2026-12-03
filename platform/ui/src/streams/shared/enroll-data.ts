import { F } from 'dmg-core';
import * as v from 'valibot';

/** Поля экрана записи: поток, набор, живая запись (своя или чужая), остаток попыток и блокировка из домена. */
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
  attemptsLeft: F.int('оставшихся попыток слова'),
  lockedUntil: v.optional(F.timestamp('окончания блокировки записи')),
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

/** Поток примеров: адрес, название, начало обучения, группа и конец блокировки записи — общие у экранов записи. */
export const ENROLL_EXAMPLE = {
  streamId: 'e1a2b3c4-7777-4a5b-8c6d-7e8f90a1b207',
  title: 'JS Core — поток 5',
  startDate: Date.UTC(2026, 8, 7, 9, 0),
  groupInvite: 'https://t.me/+jsCoreP5enroll',
  lockedUntil: Date.UTC(2026, 8, 6, 9, 35),
} as const;

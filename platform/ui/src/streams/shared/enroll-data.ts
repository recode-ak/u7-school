import {
  ENROLLMENT_ATTEMPTS_LIMIT,
  ENROLLMENT_LOCK_MS,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import * as v from 'valibot';
import { GroupInviteUrlField } from './group-invite-data';

/** Окно блокировки для текстов: в домене оно в миллисекундах, человеку — в минутах. */
const LOCK_MINUTES = ENROLLMENT_LOCK_MS / 60_000;

/**
 * Готовые строки экрана записи: запрос слова, предел заранее, остаток после
 * неверного слова, блокировка и «уже записан». Их ставит код экрана, показывает
 * представление, берут примеры; числа — из констант лимита домена.
 */
export const STREAM_ENROLL_TEXTS = {
  keyPrompt: '🔑 Введи кодовое слово для записи на поток:',
  limitNote: `${ENROLLMENT_ATTEMPTS_LIMIT} неверных слова закроют запись на ${LOCK_MINUTES} минут.`,
  wrongWord: '❌ Неверное кодовое слово. Осталось попыток:',
  lockedReason: `Слишком много неверных слов — запись закрыта на ${LOCK_MINUTES} минут.`,
  /** `{time}` подставляет вид по `lockedUntil` в зоне места беседы. */
  lockedNote: '⏳ Попробуй снова после {time} по времени школы.',
  enrolledHere: '✅ Ты уже записан на этот поток.',
} as const;

/**
 * Поля экрана записи: поток, набор, живая запись (своя или чужая), остаток
 * попыток, признак «уже ошибался в серии» и блокировка из домена.
 */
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
  failedInSeries: v.pipe(
    v.boolean(),
    v.description(
      'В текущей серии уже было неверное слово: остаток показываем, предел заранее — нет',
    ),
  ),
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
          v.description(
            'Начало обучения, timestamp; дата и время — по зоне места',
          ),
        ),
        venue: v.optional(
          v.pipe(
            v.string(),
            v.description('Место встречи: адрес или ссылка; нет — строки нет'),
          ),
        ),
        groupInviteUrl: v.optional(GroupInviteUrlField),
      }),
      v.description(
        'Запись этого потока; нет — запись не найдена или недоступна',
      ),
    ),
  ),
};

/** Поток примеров: адрес, название, начало обучения и конец блокировки записи — общие у экранов записи. */
export const ENROLL_EXAMPLE = {
  streamId: 'e1a2b3c4-7777-4a5b-8c6d-7e8f90a1b207',
  title: 'JS Core — поток 5',
  startDate: Date.UTC(2026, 8, 7, 9, 0),
  venue: 'ул. Щукина, 5',
  lockedUntil: Date.UTC(2026, 8, 6, 9, 35),
} as const;

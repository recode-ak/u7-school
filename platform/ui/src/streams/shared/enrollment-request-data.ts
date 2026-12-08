import { F } from 'dmg-core';
import * as v from 'valibot';
import { StreamTitle, StudentName } from './inactivity-data';

/** Счётчик: целое от нуля. */
const count = (about: string) =>
  v.pipe(v.number(), v.integer(), v.minValue(0), v.description(about));

/**
 * Поля экрана заявки: название потока, имя и момент подачи, признак «ждёт
 * решения» и строка итога решённой заявки. Профиля нет — имени нет, вид
 * пишет «Студент»; решённая заявка не раскрывает ни имени, ни момента подачи.
 */
export const EnrollmentRequestFields = {
  streamTitle: StreamTitle,
  studentName: StudentName,
  requestedAt: v.optional(F.timestamp('подачи заявки')),
  pending: v.pipe(
    v.boolean(),
    v.description('Заявка ждёт решения; решена или адрес чужой — нет'),
  ),
  decisionLabel: v.optional(
    v.pipe(
      v.string(),
      v.description('Строка итога решённой заявки; ждёт решения — поля нет'),
    ),
  ),
};

/** Блок заявок на «Студентах потока»: всего ждущих и первые строки, давние первыми. */
export const EnrollmentRequestsBlock = v.optional(
  v.pipe(
    v.object({
      total: count('Ждущих заявок в потоке'),
      rows: v.pipe(
        v.array(
          v.object({
            studentId: F.uuid('записи-заявки'),
            label: v.pipe(
              v.string(),
              v.description('Подпись кнопки строки «📨 <имя>»'),
            ),
          }),
        ),
        v.description('Первые заявки: давние первыми, не больше потолка'),
      ),
    }),
    v.description(
      'Заявки в идущий поток; есть только у управляющего потоком и при непустом списке',
    ),
  ),
);

/** Идентификаторы и тексты примеров экрана заявки и уведомлений о входе. */
export const ENROLLMENT_REQUEST_EXAMPLE = {
  streamId: 'e1a2b3c4-7777-4a5b-8c6d-7e8f90a1b207',
  studentId: 'e1a2b3c4-aaaa-4a5b-8c6d-7e8f90a1b2a1',
  streamTitle: 'JS Core — поток 5',
  studentName: 'Алия Студентова',
  requestedAt: Date.UTC(2026, 9, 5, 9, 35),
  reason: 'Группа уже собрана — приходи в следующий поток',
} as const;

/** Причина отказа предельной длины домена (500 символов): проверка лимитов сообщения (CH-01). */
export const LONG_DECLINE_REASON = 'Группа уже собрана. '
  .repeat(30)
  .slice(0, 500);

/** Причина со спецсимволами MarkdownV2 — проверка экранирования. */
export const MARKDOWN_DECLINE_REASON =
  'Мест нет_(_группа*полная_)_ [см. правила](https://example.com) #5 +1 = 2!';

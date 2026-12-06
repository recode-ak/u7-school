import {
  EnrollStudentUcDef,
  GetActiveStudentUcDef,
  GetEnrollmentAttemptsUcDef,
  GetStreamUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { ENROLL_EXAMPLE, StreamEnrollFields } from '../shared/enroll-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';
import { StreamEnrolledScreenDef } from './stream-enrolled.screen';

/**
 * Поле слова в форме: тип и проверка — свои (обязательная строка, секрет формы
 * `F.secret`, без отвергающих проверок — D-UI-135); от входа `enrollStudent`
 * приходит только смысл поля — подпись и подсказка (D-UI-151).
 */
const ENROLLMENT_KEY_INPUT = F.secret(
  v.pipe(
    v.string(),
    v.description(
      'Кодовое слово набора: домен сравнивает его строго, без обрезки пробелов и смены регистра',
    ),
  ),
);

/**
 * Запись на поток: поле кодового слова, если оно задано, остаток попыток и
 * подтверждение записи. Слово идёт только входом `enrollStudent`:
 * схема поля без отвергающих проверок, у действия нет `confirm` и `row` —
 * поэтому значение не попадает ни в адрес, ни в снимок беседы. Состояние
 * набора, живой записи и попыток — из ответов `GetStreamUcDef`,
 * `GetActiveStudentUcDef` и `GetEnrollmentAttemptsUcDef`; экран их не
 * пересчитывает (D-72). Счёт неверных слов ведёт домен: неверное слово —
 * исход `wrong_key`, экран остаётся и перечитывает остаток.
 *
 * @see ../shared/enroll-data.ts
 */
export const StreamEnrollScreenDef = ScreenDef.define({
  name: 'streamEnroll',
  label: '📝 Запись на поток',
  description:
    'Запись на поток: название и состояние набора из `GetStreamUcDef`, живая запись из `GetActiveStudentUcDef`, кодовое слово полем и переход к подтверждению записи.',
  hint: 'Записаться на поток: слово от ментора — сообщением',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [GetStreamUcDef, GetActiveStudentUcDef, GetEnrollmentAttemptsUcDef],
  data: v.object(StreamEnrollFields),
  actions: {
    enterKey: {
      label: '🔑 Ввести слово',
      description:
        'Зачисляет на поток с кодовым словом; ответ поля уходит входом `enrollStudent`.',
      hint: 'Отправь слово сообщением — как его выдал ментор',
      uc: EnrollStudentUcDef,
      to: (): readonly AnyScreenDef[] => [StreamEnrolledScreenDef],
      fields: [{ name: 'enrollmentKey', schema: ENROLLMENT_KEY_INPUT }],
    },
    join: {
      label: '📝 Записаться',
      description: 'Зачисляет на поток, у которого кодового слова нет.',
      hint: 'Записаться на этот поток',
      uc: EnrollStudentUcDef,
      to: (): readonly AnyScreenDef[] => [StreamEnrolledScreenDef],
    },
    toStream: {
      label: 'К потоку',
      description:
        'Возврат в карточку потока — для входа по ссылке, когда пути назад нет.',
      hint: 'Вернуться к карточке потока',
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
  },
  primary: 'enterKey',
  catches: [{ error: StudentErrors.TOO_MANY_ATTEMPTS, field: 'enrollmentKey' }],
  examples: {
    openKey: {
      label: 'Поток со словом',
      description:
        'Набор идёт, слово задано: вместо кнопки — поле ввода, попыток ещё не было.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attemptsLeft: 3,
        failedInSeries: false,
      },
    },
    openJoin: {
      label: 'Поток без слова',
      description: 'Набор идёт, слова нет: запись одной кнопкой.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: false,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attemptsLeft: 3,
        failedInSeries: false,
      },
    },
    wrongOnce: {
      label: 'Одна неудача',
      description:
        'Слово введено неверно один раз: экран показывает, сколько попыток осталось.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attemptsLeft: 2,
        failedInSeries: true,
      },
    },
    wrongTwice: {
      label: 'Две неудачи',
      description: 'Вторая неудача: осталась одна попытка.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attemptsLeft: 1,
        failedInSeries: true,
      },
    },
    exhausted: {
      label: 'Запись закрыта',
      description:
        'Три неверных слова: запись закрыта на 15 минут, поле слова отключено с причиной, остаётся возврат к потоку.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attemptsLeft: 0,
        failedInSeries: false,
        lockedUntil: ENROLL_EXAMPLE.lockedUntil,
      },
    },
    closed: {
      label: 'Набор закрыт',
      description:
        'Поток уже не в наборе: оба способа записи отключены с причиной.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: false,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attemptsLeft: 3,
        failedInSeries: false,
      },
    },
    liveEnrollment: {
      label: 'Живая запись в другом потоке',
      description:
        'Человек уже учится, но в другом потоке: записаться нельзя, причина отключения — текст отказа домена.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: false,
        isEnrolling: true,
        hasLiveEnrollment: true,
        enrolledHere: false,
        attemptsLeft: 3,
        failedInSeries: false,
      },
    },
    enrolledHere: {
      label: 'Записан в этот поток',
      description:
        'Живая запись этого потока: слово не запрашивается, кнопки записи скрыты, видна только «К потоку».',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: true,
        enrolledHere: true,
        attemptsLeft: 3,
        failedInSeries: false,
      },
    },
  },
});

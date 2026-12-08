import {
  EnrollStudentUcDef,
  GetActiveStudentUcDef,
  GetEnrollmentAttemptsUcDef,
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { ENROLL_EXAMPLE, StreamEnrollFields } from '../shared/enroll-data';
import {
  ENROLLMENT_REQUEST_EXAMPLE,
  LONG_DECLINE_REASON,
  MARKDOWN_DECLINE_REASON,
} from '../shared/enrollment-request-data';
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

/** Данные примеров: набор, слово не нужно, записи нет; примеры меняют нужные поля. */
const OPEN = {
  title: ENROLL_EXAMPLE.title,
  requiresEnrollmentKey: false,
  isEnrolling: true,
  acceptsEntry: true,
  entryByRequest: false,
  hasLiveEnrollment: false,
  enrolledHere: false,
  canApply: true,
  attemptsLeft: 3,
  failedInSeries: false,
} as const;

/** Идущий поток: вход заявкой. */
const RUNNING = {
  ...OPEN,
  isEnrolling: false,
  entryByRequest: true,
} as const;

const MENTOR_EXAMPLE = {
  name: 'Алия Нурланова',
  nick: 'aliya_mentor',
} as const;

/**
 * Запись на поток: поле кодового слова, если оно задано, остаток попыток и
 * подтверждение записи. В идущем потоке запись — заявка, решает ментор.
 * Слово идёт только входом `enrollStudent`:
 * схема поля без отвергающих проверок, у действия нет `confirm` и `row` —
 * поэтому значение не попадает ни в адрес, ни в снимок беседы. Состояние
 * набора, записи в этом потоке, живой записи в другом и попыток — из ответов
 * `GetStreamUcDef`, `GetStudentInStreamUcDef`, `GetActiveStudentUcDef` и
 * `GetEnrollmentAttemptsUcDef`; ментор для вопросов — `GetUsersByIdsUcDef`;
 * экран их не пересчитывает (D-72). Счёт неверных слов ведёт домен: неверное слово —
 * исход `wrong_key`, экран остаётся и перечитывает остаток.
 *
 * @see ../shared/enroll-data.ts
 */
export const StreamEnrollScreenDef = ScreenDef.define({
  name: 'streamEnroll',
  label: '📝 Запись на поток',
  description:
    'Запись на поток: название и состояние набора из `GetStreamUcDef`, своя запись в потоке из `GetStudentInStreamUcDef`, живая запись в другом потоке из `GetActiveStudentUcDef`, кодовое слово полем и переход к подтверждению записи или заявки.',
  hint: 'Записаться на поток: слово от ментора — сообщением',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [
    GetStreamUcDef,
    GetStudentInStreamUcDef,
    GetActiveStudentUcDef,
    GetEnrollmentAttemptsUcDef,
    GetUsersByIdsUcDef,
  ],
  data: v.object(StreamEnrollFields),
  actions: {
    enterKey: {
      label: '🔑 Ввести слово',
      description:
        'Зачисляет на поток с кодовым словом (в идущем потоке подаёт заявку); ответ поля уходит входом `enrollStudent`.',
      hint: 'Отправь слово сообщением — как его выдал ментор',
      uc: EnrollStudentUcDef,
      to: (): readonly AnyScreenDef[] => [StreamEnrolledScreenDef],
      fields: [{ name: 'enrollmentKey', schema: ENROLLMENT_KEY_INPUT }],
    },
    join: {
      label: '📝 Записаться',
      description:
        'Зачисляет на поток без кодового слова (в идущем потоке подаёт заявку).',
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
      data: { ...OPEN, requiresEnrollmentKey: true },
    },
    openJoin: {
      label: 'Поток без слова',
      description: 'Набор идёт, слова нет: запись одной кнопкой.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: { ...OPEN },
    },
    withMentor: {
      label: 'Со строкой про ментора',
      description:
        'Набор идёт: внизу строка «Вопросы по записи — ментору» с именем и ником.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: { ...OPEN, mentor: MENTOR_EXAMPLE },
    },
    withMentorNoNick: {
      label: 'Ментор без ника',
      description:
        'У профиля ментора нет ника — вопросы по записи ведут в сообщество школы.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...OPEN,
        mentor: { name: MENTOR_EXAMPLE.name },
        communityUrl: 'https://t.me/+school',
      },
    },
    wrongOnce: {
      label: 'Одна неудача',
      description:
        'Слово введено неверно один раз: экран показывает, сколько попыток осталось.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...OPEN,
        requiresEnrollmentKey: true,
        attemptsLeft: 2,
        failedInSeries: true,
      },
    },
    wrongTwice: {
      label: 'Две неудачи',
      description: 'Вторая неудача: осталась одна попытка.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...OPEN,
        requiresEnrollmentKey: true,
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
        ...OPEN,
        requiresEnrollmentKey: true,
        attemptsLeft: 0,
        lockedUntil: ENROLL_EXAMPLE.lockedUntil,
      },
    },
    runningKey: {
      label: 'Идущий поток со словом',
      description:
        'Поток уже идёт: запись по заявке, слово спрашивается как в наборе.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: { ...RUNNING, requiresEnrollmentKey: true, mentor: MENTOR_EXAMPLE },
    },
    runningJoin: {
      label: 'Идущий поток без слова',
      description: 'Поток уже идёт, слова нет: «Записаться» подаёт заявку.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: { ...RUNNING, mentor: MENTOR_EXAMPLE },
    },
    requested: {
      label: 'Заявка подана',
      description:
        'Заявка ждёт решения ментора: запись отключена текстом отказа правила.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...RUNNING,
        requiresEnrollmentKey: true,
        canApply: false,
        ownCategory: 'requested',
        mentor: MENTOR_EXAMPLE,
      },
    },
    declined: {
      label: 'Заявка отклонена',
      description:
        'Ментор отклонил прошлую заявку: причина видна, подать заявку заново можно.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...RUNNING,
        requiresEnrollmentKey: true,
        ownCategory: 'declined',
        declineReason: ENROLLMENT_REQUEST_EXAMPLE.reason,
        mentor: MENTOR_EXAMPLE,
      },
    },
    declinedLong: {
      label: 'Отклонена, длинная причина',
      description:
        'Причина отказа предельной длины — проверка лимитов сообщения мессенджера.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...RUNNING,
        ownCategory: 'declined',
        declineReason: LONG_DECLINE_REASON,
        mentor: MENTOR_EXAMPLE,
      },
    },
    declinedMarkdown: {
      label: 'Отклонена, спецсимволы',
      description:
        'Причина со спецсимволами MarkdownV2 — проверка экранирования.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...RUNNING,
        ownCategory: 'declined',
        declineReason: MARKDOWN_DECLINE_REASON,
        mentor: MENTOR_EXAMPLE,
      },
    },
    left: {
      label: 'Выбыл из этого потока',
      description:
        'Человек уже выходил из этого потока: запись отключена текстом отказа правила, тот же текст — строкой экрана, к ментору — по строке.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...RUNNING,
        canApply: false,
        ownCategory: 'abandoned',
        blockReason: StudentErrors.LEFT_THIS_STREAM.label,
        mentor: MENTOR_EXAMPLE,
      },
    },
    finished: {
      label: 'Завершил этот поток',
      description:
        'Человек уже прошёл этот поток: запись отключена текстом отказа правила, тот же текст — строкой экрана.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...RUNNING,
        canApply: false,
        ownCategory: 'completed',
        blockReason: StudentErrors.FINISHED_THIS_STREAM.label,
      },
    },
    closed: {
      label: 'Вход закрыт',
      description:
        'Поток завершён или в архиве: оба способа записи отключены с причиной, причина — и строкой экрана.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...OPEN,
        requiresEnrollmentKey: true,
        isEnrolling: false,
        acceptsEntry: false,
        blockReason: StudentErrors.ENROLLMENT_CLOSED.label,
      },
    },
    liveEnrollment: {
      label: 'Живая запись в другом потоке',
      description:
        'Человек уже учится, но в другом потоке: записаться нельзя, причина — текст отказа домена, и в кнопке, и строкой экрана.',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...OPEN,
        hasLiveEnrollment: true,
        blockReason: StudentErrors.ALREADY_STUDYING.label,
      },
    },
    enrolledHere: {
      label: 'Записан в этот поток',
      description:
        'Запись этого потока идёт: слово не запрашивается, кнопки записи скрыты, видна только «К потоку».',
      params: { streamId: ENROLL_EXAMPLE.streamId },
      data: {
        ...OPEN,
        requiresEnrollmentKey: true,
        hasLiveEnrollment: true,
        enrolledHere: true,
        canApply: false,
        ownCategory: 'in_progress',
      },
    },
  },
});

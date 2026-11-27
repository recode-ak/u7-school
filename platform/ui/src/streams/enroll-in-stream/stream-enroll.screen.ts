import {
  EnrollStudentUcDef,
  GetActiveStudentUcDef,
  GetStreamUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, fieldHint, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  ENROLL_EXAMPLE,
  EnrollAttempts,
  StreamEnrollFields,
} from '../shared/enroll-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';
import { StreamEnrolledScreenDef } from './stream-enrolled.screen';

/**
 * Запись на поток: поле кодового слова, если оно задано, счётчик неверных
 * попыток и подтверждение записи. Слово идёт только входом `enrollStudent`:
 * схема поля без отвергающих проверок, у действия нет `confirm` и `row` —
 * поэтому значение не попадает ни в адрес, ни в снимок беседы. Состояние
 * набора и живой записи — из ответов `GetStreamUcDef` и
 * `GetActiveStudentUcDef`; экран их не пересчитывает (D-72). Попытки считает
 * адрес: неверное слово переводит на этот же экран с числом больше.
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
    attempts: EnrollAttempts,
  }),
  reads: [GetStreamUcDef, GetActiveStudentUcDef],
  data: v.object(StreamEnrollFields),
  actions: {
    enterKey: {
      label: '🔑 Ввести слово',
      description:
        'Зачисляет на поток с кодовым словом; ответ поля уходит входом `enrollStudent`.',
      hint: 'Отправь слово сообщением — как его выдал ментор',
      uc: EnrollStudentUcDef,
      to: (): readonly AnyScreenDef[] => [StreamEnrolledScreenDef],
      input: v.object({
        key: F.sensitive(
          v.pipe(
            v.string(),
            v.title('Кодовое слово'),
            fieldHint('Слово выдаёт ментор потока — символ в символ'),
            v.description(
              'Кодовое слово набора: домен сравнивает его строго, без обрезки пробелов и смены регистра',
            ),
          ),
        ),
      }),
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
  catches: [StudentErrors.WRONG_ENROLLMENT_KEY],
  examples: {
    openKey: {
      label: 'Поток со словом',
      description:
        'Набор идёт, слово задано: вместо кнопки — поле ввода, попыток ещё не было.',
      params: { streamId: ENROLL_EXAMPLE.streamId, attempts: 0 },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attempts: 0,
      },
    },
    openJoin: {
      label: 'Поток без слова',
      description: 'Набор идёт, слова нет: запись одной кнопкой.',
      params: { streamId: ENROLL_EXAMPLE.streamId, attempts: 0 },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: false,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attempts: 0,
      },
    },
    wrongOnce: {
      label: 'Одна неудача',
      description:
        'Слово введено неверно один раз: экран показывает, сколько попыток осталось.',
      params: { streamId: ENROLL_EXAMPLE.streamId, attempts: 1 },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attempts: 1,
      },
    },
    wrongTwice: {
      label: 'Две неудачи',
      description: 'Вторая неудача: осталась одна попытка.',
      params: { streamId: ENROLL_EXAMPLE.streamId, attempts: 2 },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attempts: 2,
      },
    },
    exhausted: {
      label: 'Попытки исчерпаны',
      description:
        'Три неудачи: поле слова отключено с причиной, остаётся возврат к потоку.',
      params: { streamId: ENROLL_EXAMPLE.streamId, attempts: 3 },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attempts: 3,
      },
    },
    closed: {
      label: 'Набор закрыт',
      description:
        'Поток уже не в наборе: оба способа записи отключены с причиной.',
      params: { streamId: ENROLL_EXAMPLE.streamId, attempts: 0 },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: false,
        hasLiveEnrollment: false,
        enrolledHere: false,
        attempts: 0,
      },
    },
    liveEnrollment: {
      label: 'Живая запись в другом потоке',
      description:
        'Человек уже учится, но в другом потоке: записаться нельзя, причина отключения — текст отказа домена.',
      params: { streamId: ENROLL_EXAMPLE.streamId, attempts: 0 },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: false,
        isEnrolling: true,
        hasLiveEnrollment: true,
        enrolledHere: false,
        attempts: 0,
      },
    },
    enrolledHere: {
      label: 'Записан в этот поток',
      description:
        'Живая запись этого потока: слово не запрашивается, кнопки записи скрыты, видна только «К потоку».',
      params: { streamId: ENROLL_EXAMPLE.streamId, attempts: 2 },
      data: {
        title: ENROLL_EXAMPLE.title,
        requiresEnrollmentKey: true,
        isEnrolling: true,
        hasLiveEnrollment: true,
        enrolledHere: true,
        attempts: 2,
      },
    },
  },
});

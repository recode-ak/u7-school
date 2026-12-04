import { GetModuleUcDef } from '@u7-scl/domain/course/contract';
import { ListScopeFactsUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  ActivateStreamUcDef,
  ArchiveStreamUcDef,
  CompleteStreamUcDef,
  DropStudentUcDef,
  EditStreamUcDef,
  GetActiveStudentUcDef,
  GetGroupInviteUcDef,
  GetStreamEnrollmentKeyUcDef,
  GetStreamMembersUcDef,
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  StreamErrors,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StreamProgramScreenDef } from '../../learning/shared/stream-program.screen';
import { ScopeReviewsScreenDef } from '../../peer-review/read-scope-reviews/scope-reviews.screen';
import { StreamNextScreenDef } from '../choose-next/stream-next.screen';
import { StreamEnrollScreenDef } from '../enroll-in-stream/stream-enroll.screen';
import { GROUP_INVITE_EXAMPLE_URL } from '../shared/group-invite-data';
import { StreamCardFields } from '../shared/stream-data';
import {
  STREAM_ADDITIONAL_SCHEMA,
  STREAM_AUDIENCE_SCHEMA,
  STREAM_DESCRIPTION_SCHEMA,
  STREAM_GOAL_SCHEMA,
  STREAM_KEY_EDIT_SCHEMA,
  STREAM_RESULT_SCHEMA,
  STREAM_RULES_SCHEMA,
  STREAM_START_SCHEMA,
  STREAM_TITLE_SCHEMA,
  STREAM_VENUE_EDIT_SCHEMA,
} from '../shared/stream-form';
import { StreamDetailsScreenDef } from './stream-details.screen';
import { StreamLeftScreenDef } from './stream-left.screen';

const STREAM = 'e1a2b3c4-2222-4a5b-8c6d-7e8f90a1b202';
const OTHER_STREAM = 'e1a2b3c4-5555-4a5b-8c6d-7e8f90a1b205';
const STUDENT_RECORD = 'e1a2b3c4-6666-4a5b-8c6d-7e8f90a1b206';

/** Старт потока примеров: 01.09.2026 19:00 по Уральску (UTC+5). */
const START = Date.UTC(2026, 8, 1, 14);

/** Поля карточки потока примеров. */
const CARD = {
  title: 'Fullstack JavaScript — осень',
  description:
    'Девять недель практики: от синтаксиса до первого проекта в команде.',
  mentorName: 'Алексей Ментор',
  startDate: START,
  venue: 'ул. Щукина, 5',
  studentsCount: 8,
  statusLabel: '🔵 Идёт обучение',
  moduleTitle: 'Fullstack JavaScript',
  hasReviews: true,
  isEnrolling: false,
  requiresEnrollmentKey: false,
  canManage: false,
  canActivate: false,
  canComplete: false,
  canArchive: false,
  canEditDescription: false,
  canEditEnrollment: false,
  canChooseNext: false,
  hasOwnRecord: false,
  version: 3,
} as const;

/**
 * Карточка потока: описание, ментор, старт, студенты, отзывы и действия по
 * правам. Признаки и статус — из ответа `GetStreamUcDef`, живая запись — из
 * `GetActiveStudentUcDef`; экран их не пересчитывает (D-72). Запись и отзывы —
 * переходы, «Покинуть учёбу» — команда `dropStudent` с подтверждением; отказ
 * команды возвращает на карточку и перечитывает её.
 *
 * @see ./stream-card.scode.test.ts
 */
export const StreamCardScreenDef = ScreenDef.define({
  name: 'streamCard',
  label: 'Карточка потока',
  description:
    'Поток: описание, ментор, старт, студенты, отзывы и действия по правам — запись, уход из потока, программа, детали, запуск, завершение и архив.',
  hint: 'Что за поток, кто ведёт и как записаться',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [
    GetStreamUcDef,
    GetStreamMembersUcDef,
    GetUsersByIdsUcDef,
    GetModuleUcDef,
    ListScopeFactsUcDef,
    GetActiveStudentUcDef,
    GetStreamEnrollmentKeyUcDef,
    GetStudentInStreamUcDef,
    GetGroupInviteUcDef,
  ],
  data: v.object(StreamCardFields),
  actions: {
    program: {
      label: '📖 Программа модуля',
      description: 'Программа модуля потока: проекты, уроки и шаги.',
      hint: 'Посмотри, что учат в этом потоке',
      to: (): readonly AnyScreenDef[] => [StreamProgramScreenDef],
    },
    details: {
      label: '📋 Детали',
      description: 'Цель, результат, правила и дополнительная информация.',
      hint: 'Цель, результат и правила потока',
      to: (): readonly AnyScreenDef[] => [StreamDetailsScreenDef],
    },
    students: {
      label: '👥 Студенты',
      description: 'Публичный список студентов потока с прогрессом.',
      hint: 'Кто учится в потоке и как продвигается',
    },
    reviews: {
      label: '💬 Отзывы',
      description: 'Отзывы участников потока.',
      hint: 'Что участники потока пишут друг о друге',
      to: (): readonly AnyScreenDef[] => [ScopeReviewsScreenDef],
    },
    chooseNext: {
      label: '🤔 Что дальше?',
      description:
        'Выбор выпускника: учиться дальше, повторить модуль или пока не решать. Кнопка видна студенту этого потока при любой своей записи, а до итога недоступна с причиной.',
      hint: 'Скажи, что планируешь после потока',
      to: (): readonly AnyScreenDef[] => [StreamNextScreenDef],
    },
    enroll: {
      label: '📝 Записаться',
      description:
        'Открывает экран записи на поток: кодовое слово, если оно задано, спрашивается там.',
      hint: 'Записаться на этот поток',
      to: (): readonly AnyScreenDef[] => [StreamEnrollScreenDef],
    },
    drop: {
      label: '🚪 Покинуть учёбу',
      description:
        'Снимает вызывающего студента с учёбы в этом потоке; прогресс сохраняется.',
      hint: 'Выйти из потока — прогресс останется',
      uc: DropStudentUcDef,
      to: (): readonly AnyScreenDef[] => [StreamLeftScreenDef],
      confirm: {
        label: 'Покинуть учёбу?',
        description:
          'Прогресс сохранится, но ментор больше не будет тебя сопровождать.',
      },
    },
    activate: {
      label: '🚀 Запустить',
      description: 'Переводит поток из набора в идущие.',
      hint: 'Начать обучение: поток перейдёт из набора в идущие',
      uc: ActivateStreamUcDef,
    },
    complete: {
      label: '✅ Завершить',
      description: 'Завершает поток, когда у каждого студента есть исход.',
      hint: 'Закрыть обучение в потоке',
      uc: CompleteStreamUcDef,
      confirm: {
        label: '⚠️ Завершить поток?',
        description:
          'Это действие остановит обучение для всех студентов. Поток нельзя будет перезапустить.',
      },
    },
    archive: {
      label: '📁 В архив',
      description: 'Убирает завершённый поток из витрины.',
      hint: 'Убрать завершённый поток из витрины',
      uc: ArchiveStreamUcDef,
      confirm: {
        label: '⚠️ Отправить поток в архив?',
        description:
          'Поток будет скрыт из витрины. Студенты потеряют доступ к обучению.',
      },
    },
    editDescription: {
      label: '✏️ Описание',
      description:
        'Правка названия, места и текстов потока: описание, цель, результат, правила, аудитория, дополнительно. Недоступна в архиве.',
      hint: 'Название, место, описание, цель, результат, правила, аудитория и «Дополнительно»',
      uc: EditStreamUcDef,
      input: v.object({
        title: v.optional(STREAM_TITLE_SCHEMA),
        venue: STREAM_VENUE_EDIT_SCHEMA,
        description: v.optional(STREAM_DESCRIPTION_SCHEMA),
        goal: STREAM_GOAL_SCHEMA,
        result: STREAM_RESULT_SCHEMA,
        rules: STREAM_RULES_SCHEMA,
        targetAudience: STREAM_AUDIENCE_SCHEMA,
        additional: STREAM_ADDITIONAL_SCHEMA,
      }),
    },
    editEnrollment: {
      label: '✏️ Набор',
      description:
        'Правка даты и времени старта и кодового слова потока; только пока идёт набор.',
      hint: 'Старт и кодовое слово — до старта потока',
      uc: EditStreamUcDef,
      input: v.object({
        startDate: v.optional(STREAM_START_SCHEMA),
        enrollmentKey: STREAM_KEY_EDIT_SCHEMA,
      }),
    },
    myStreams: {
      label: '📋 Мои потоки',
      description: 'Список потоков ментора.',
      hint: 'Вернуться к списку своих потоков',
    },
    mainMenu: {
      label: '↩️ Главное меню',
      description: 'Возврат в главное меню.',
      hint: 'Вернуться в главное меню и выбрать другой раздел',
    },
  },
  catches: [
    StudentErrors.NOT_STUDYING,
    StudentErrors.NOT_FOUND,
    { error: StreamErrors.START_IN_PAST, field: 'startDate' },
    StreamErrors.ENROLLMENT_FIELDS_LOCKED,
    StreamErrors.ARCHIVED_READONLY,
  ],
  exits: {
    students: {
      label: 'К студентам',
      description: 'Человек пошёл смотреть публичный список студентов потока.',
      data: v.object({ streamId: F.uuid('потока') }),
    },
    myStreams: {
      label: 'К моим потокам',
      description: 'Ментор пошёл к списку своих потоков.',
    },
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню из карточки потока.',
    },
  },
  examples: {
    viewer: {
      label: 'Зритель',
      description:
        'Права нет, живой записи нет: записаться можно, менторских действий нет.',
      params: { streamId: OTHER_STREAM },
      data: {
        ...CARD,
        statusLabel: '🟡 Набор открыт',
        isEnrolling: true,
        studentsCount: 0,
      },
    },
    enrolled: {
      label: 'Студент этого потока',
      description:
        'Живая запись в этом потоке — «Записаться» скрыта, доступно «Покинуть учёбу», внизу кнопка «Войти в группу».',
      params: { streamId: STREAM },
      data: {
        ...CARD,
        statusLabel: '🟡 Набор открыт',
        isEnrolling: true,
        activeStreamId: STREAM,
        activeStudentId: STUDENT_RECORD,
        groupInviteUrl: GROUP_INVITE_EXAMPLE_URL,
        hasOwnRecord: true,
      },
    },
    graduate: {
      label: 'Выпускник потока',
      description:
        'Завершённая запись этого потока: доступна «🤔 Что дальше?»; живой записи нет, набор закрыт.',
      params: { streamId: STREAM },
      data: {
        ...CARD,
        statusLabel: '🟢 Завершён',
        canChooseNext: true,
        hasOwnRecord: true,
      },
    },
    otherStream: {
      label: 'Студент другого потока',
      description:
        'Живая запись в другом потоке — «Записаться» отключена с причиной.',
      params: { streamId: STREAM },
      data: {
        ...CARD,
        statusLabel: '🟡 Набор открыт',
        isEnrolling: true,
        activeStreamId: OTHER_STREAM,
      },
    },
    mentor: {
      label: 'Ментор потока',
      description:
        'Права управления: запуск, «✏️ Описание», «✏️ Набор» и «Мои потоки»; слово потока на карточке; записи нет.',
      params: { streamId: STREAM },
      data: {
        ...CARD,
        statusLabel: '🟡 Набор открыт',
        isEnrolling: true,
        requiresEnrollmentKey: true,
        enrollmentKey: 'зимний-набор',
        canManage: true,
        canActivate: true,
        canComplete: false,
        canArchive: false,
        canEditDescription: true,
        canEditEnrollment: true,
      },
    },
    organizer: {
      label: 'Организатор школы',
      description:
        'Вправе править поток, но не управлять им: «✏️ Описание» и «✏️ Набор», слово не задано, запуска нет.',
      params: { streamId: STREAM },
      data: {
        ...CARD,
        statusLabel: '🟡 Набор открыт',
        isEnrolling: true,
        canEditDescription: true,
        canEditEnrollment: true,
      },
    },
    started: {
      label: 'Поток идёт, правка',
      description:
        'Набор закрыт: «✏️ Описание» доступно, «✏️ Набор» отключена с причиной.',
      params: { streamId: STREAM },
      data: {
        ...CARD,
        requiresEnrollmentKey: true,
        enrollmentKey: 'зимний-набор',
        canManage: true,
        canComplete: true,
        canEditDescription: true,
      },
    },
    longDescription: {
      label: 'Длинное описание',
      description:
        'Худший случай длины описания: представление обрезает текст по лимиту сообщения.',
      params: { streamId: STREAM },
      data: {
        ...CARD,
        description:
          `${'Девять недель практики и работы в команде. '.repeat(100)}`.slice(
            0,
            4000,
          ),
      },
    },
  },
});

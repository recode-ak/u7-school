import {
  GetStreamProgressUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
  ReinstateStudentUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StudyProgressScreenDef } from '../../learning/shared/study-progress.screen';
import { StudyRecordState } from '../../learning/shared/study-record-state';
import { StudentOutcomeScreenDef } from '../../mentoring/set-student-outcome/student-outcome.screen';
import { StudentHistoryScreenDef } from '../../mentoring/view-student-history/student-history.screen';
import { PersonVo } from '../../profile/shared/person-data';
import { ProfileScreenDef } from '../../profile/view-profile/profile.screen';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';
import { StreamCompareScreenDef } from './stream-compare.screen';

/** Поток примеров. */
const STREAM = '00000000-0000-4000-8000-0000000b0001';

/** Название потока примеров. */
const TITLE = 'Fullstack JavaScript — осень';

/** Запись студента примеров по номеру. */
const record = (i: number): string =>
  `00000000-0000-4000-8000-0000000e${String(i).padStart(4, '0')}`;

/** Пользователь-студент примеров по номеру: адрес профиля, не запись студента. */
const userOf = (i: number): string =>
  `00000000-0000-4000-8000-0000000d${String(i).padStart(4, '0')}`;

/** Человек в блоке студента примеров: имя задано, ник есть. */
const personOf = (i: number, fields: Partial<PersonVo> = {}): PersonVo => ({
  uuid: userOf(i),
  name: 'Алия Сеитова',
  nick: 'aliya_seitova',
  nameSource: 'given',
  ...fields,
});

/** Счётчик: целое от нуля. */
const count = (about: string) =>
  v.pipe(v.number(), v.integer(), v.minValue(0), v.description(about));

/** Прогресс «пройдено из всего». */
const Counted = (about: string) =>
  v.pipe(
    v.object({ completed: count('Пройдено'), total: count('Всего') }),
    v.description(about),
  );

/** Сводка по всему потоку: нули — как есть, строки итогов нулевые скрывает вид. */
const summary = (
  fields: Partial<{
    total: number;
    studying: number;
    left: number;
    passed: number;
    notMastered: number;
    unfinished: number;
    awaitingOutcome: number;
  }>,
) => ({
  total: 0,
  studying: 0,
  left: 0,
  passed: 0,
  notMastered: 0,
  unfinished: 0,
  awaitingOutcome: 0,
  ...fields,
});

/** Студент примеров: поля блока по умолчанию — идёт в темпе, прогресс 7 из 20; `undefined` убирает поле. */
const student = (
  i: number,
  fields: Record<string, unknown> = {},
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries({
      studentId: record(i),
      person: personOf(i),
      mark: '🏃',
      state: 'studying',
      status: { kind: 'onTrack' },
      lastActivity: { hours: 5 },
      signs: [],
      module: { completed: 7, total: 20 },
      projects: { completed: 2, total: 5 },
      currentProject: { title: 'Функции', completed: 3, total: 8 },
      currentLesson: { title: 'Замыкания' },
      medianMinutes: 7,
      category: { emoji: '🏃', name: 'Бегун' },
      ...fields,
    }).filter(([, value]) => value !== undefined),
  );

/** Место студента в списке: индекс с нуля; студент списка `k` — запись `record(k + 1)`. */
const place = (index: number, total: number) => ({
  position: { index, total },
  ...(index > 0 ? { prevId: record(index) } : {}),
  ...(index < total - 1 ? { nextId: record(index + 2) } : {}),
});

/** Блок студента без итога: итоговые записи не учатся, статуса и занятия у них нет. */
const closed = (
  i: number,
  state: string,
  fields: Record<string, unknown> = {},
): Record<string, unknown> => {
  const {
    status: _status,
    lastActivity: _last,
    ...rest
  } = student(i, {
    state,
    ...fields,
  });
  return rest;
};

/**
 * Студенты потока: метрики потока и один студент с листанием. Порядок,
 * положение, сводку и прогресс отдаёт домен (`GetStreamProgressUcDef`,
 * `GetStudentProgressUcDef`), экран их не пересчитывает (DOM-18). Адрес —
 * студент по записи (нет — первый по порядку домена) и фильтр `showLeft`;
 * студент из адреса показан, даже если скрыт фильтром. Видят все, «🎯 Итог»
 * — только тот, кто управляет потоком.
 */
export const StreamStudentsScreenDef = ScreenDef.define({
  name: 'streamStudents',
  label: '👥 Студенты',
  description:
    'Студенты потока: шапка — сколько студентов, статус потока и разбивка по положению (учатся, ждут итога, итоги, выбыли — только ненулевые), под чертой текущий студент — место «i/N» и имя, состояние и последнее занятие, прогресс по модулю и проектам, текущий проект и урок, типичное время на шаг и категория. Листание «Пред.» и «След.» идёт по записям в порядке домена, выбывшие скрыты, пока их не показали. Видят все; «🎯 Итог» — только тому, кто управляет потоком, и не для выбывшего.',
  hint: 'Кто учится в потоке и как продвигается',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    studentId: v.optional(
      F.uuid('записи показанного студента; нет — первый по порядку'),
    ),
    showLeft: v.optional(
      v.pipe(
        v.boolean(),
        v.description('Показать выбывших студентов; нет — скрыты'),
      ),
    ),
  }),
  reads: [
    GetStreamUcDef,
    GetStreamProgressUcDef,
    GetStudentProgressUcDef,
    GetUsersByIdsUcDef,
  ],
  data: v.object({
    streamTitle: v.pipe(v.string(), v.description('Название потока')),
    statusLabel: v.pipe(
      v.string(),
      v.description('Статус потока: значок и словами, как в карточке потока'),
    ),
    summary: v.pipe(
      v.object({
        total: count('Студентов в потоке'),
        studying: count('Учатся, включая ждущих итога'),
        left: count('Выбыли'),
        passed: count('Модуль пройден'),
        notMastered: count('Модуль пройден, но не освоен'),
        unfinished: count('Модуль не пройден'),
        awaitingOutcome: count('Программа пройдена, ждут итога'),
      }),
      v.description('Сводка по всему потоку, не по фильтру'),
    ),
    canManage: v.pipe(
      v.boolean(),
      v.description(
        'Человек управляет потоком: ментор потока или администратор',
      ),
    ),
    canReinstate: v.pipe(
      v.boolean(),
      v.description(
        'Человек — ментор потока и поток идёт: выбывшего можно вернуть',
      ),
    ),
    student: v.optional(
      v.pipe(
        v.object({
          studentId: F.uuid('записи студента'),
          person: v.pipe(
            v.optional(PersonVo),
            v.description('Человек; профиль не прочитан — поля нет'),
          ),
          mark: v.pipe(v.string(), v.description('Значок положения студента')),
          state: StudyRecordState,
          status: v.optional(
            v.pipe(
              v.object({
                kind: v.pipe(
                  v.picklist([
                    'onTrack',
                    'pause',
                    'slowPace',
                    'longPause',
                    'awaitsOutcome',
                  ]),
                  v.description('Положение учёбы'),
                ),
                days: v.optional(
                  F.int('Дней паузы; есть у паузы и долгой паузы'),
                ),
              }),
              v.description('Положение учёбы; нет — запись не учится'),
            ),
          ),
          lastActivity: v.optional(
            v.pipe(
              v.object({
                hours: v.pipe(v.number(), v.description('Часов назад')),
              }),
              v.description(
                'Последнее занятие; нет — записи не учатся или активности не было',
              ),
            ),
          ),
          signs: v.pipe(
            v.array(
              v.picklist([
                'passed',
                'not_mastered',
                'unfinished',
                'never_started',
                'left_voluntarily',
                'removed_by_mentor',
              ]),
            ),
            v.description(
              'Признаки исхода записи: по ним выбывшему называется причина',
            ),
          ),
          module: Counted('Шаги модуля'),
          projects: Counted('Проекты модуля'),
          currentProject: v.optional(
            v.pipe(
              v.object({
                title: v.pipe(v.string(), v.description('Название проекта')),
                completed: count('Шагов проекта пройдено'),
                total: count('Шагов в проекте'),
              }),
              v.description('Текущий проект; нет — программа пройдена'),
            ),
          ),
          currentLesson: v.optional(
            v.pipe(
              v.object({
                title: v.pipe(v.string(), v.description('Название урока')),
              }),
              v.description('Текущий урок; нет — программа пройдена'),
            ),
          ),
          medianMinutes: v.optional(
            v.pipe(
              v.number(),
              v.description('Типичное время на шаг, минут; нет — шагов нет'),
            ),
          ),
          category: v.optional(
            v.pipe(
              v.object({
                emoji: v.pipe(v.string(), v.description('Значок категории')),
                name: v.pipe(v.string(), v.description('Прозвище категории')),
              }),
              v.description(
                'Преобладающая категория времени на шаг; нет — шагов нет',
              ),
            ),
          ),
        }),
        v.description(
          'Показанный студент; нет — студентов нет или все выбывшие скрыты',
        ),
      ),
    ),
    place: v.optional(
      v.pipe(
        v.object({
          position: v.object({
            index: count('Номер студента в показанном списке, с нуля'),
            total: v.pipe(
              v.number(),
              v.integer(),
              v.minValue(1),
              v.description('Студентов в показанном списке'),
            ),
          }),
          prevId: v.optional(
            F.uuid('записи предыдущего студента; нет — первый'),
          ),
          nextId: v.optional(
            F.uuid('записи следующего студента; нет — последний'),
          ),
        }),
        v.description(
          'Место студента в показанном списке и его соседи для листания',
        ),
      ),
    ),
  }),
  actions: {
    prev: {
      label: '◀️ Пред.',
      description: 'Карточка предыдущего студента с тем же фильтром.',
      hint: 'Показать предыдущего студента',
      to: (): readonly AnyScreenDef[] => [StreamStudentsScreenDef],
    },
    next: {
      label: 'След. ▶️',
      description: 'Карточка следующего студента с тем же фильтром.',
      hint: 'Показать следующего студента',
      to: (): readonly AnyScreenDef[] => [StreamStudentsScreenDef],
    },
    progress: {
      label: '📊 Прогресс',
      description: 'Прогресс показанного студента.',
      hint: 'Подробно о прогрессе студента',
      to: (): readonly AnyScreenDef[] => [StudyProgressScreenDef],
    },
    result: {
      label: '🎯 Итог',
      description:
        'Поставить итог показанному студенту; только тому, кто управляет потоком, и не выбывшему. После итога открывается следующий студент.',
      hint: 'Поставить итог по модулю',
      to: (): readonly AnyScreenDef[] => [StudentOutcomeScreenDef],
    },
    profile: {
      label: '👤 Профиль',
      description:
        'Профиль показанного студента: имя, достижения, связь с ним; видна, когда профиль студента прочитан.',
      hint: 'Посмотреть профиль',
      to: (): readonly AnyScreenDef[] => [ProfileScreenDef],
    },
    history: {
      label: '📜 История шагов',
      description: 'История шагов показанного студента; видна всем.',
      hint: 'Когда и какие шаги прошёл студент',
      to: (): readonly AnyScreenDef[] => [StudentHistoryScreenDef],
    },
    compare: {
      label: '📋 Сравнить всех',
      description: 'Таблица всех студентов потока с сортировками.',
      hint: 'Сравнить студентов потока',
      to: (): readonly AnyScreenDef[] => [StreamCompareScreenDef],
    },
    reinstate: {
      label: '↩️ Вернуть в поток',
      description:
        'Возвращает показанного выбывшего студента в идущий поток: он снова учится с прежним прогрессом и получает сообщение; только тому, кто управляет потоком, пока поток идёт. После возврата — карточка того же студента.',
      hint: 'Вернуть выбывшего студента в поток',
      uc: ReinstateStudentUcDef,
      to: (): readonly AnyScreenDef[] => [StreamStudentsScreenDef],
      confirm: {
        label: 'Вернуть студента в поток?',
        description:
          'Студент получит сообщение и продолжит с прежним прогрессом',
      },
    },
    showLeft: {
      label: '🚪 Показать выбывших',
      description: 'Листание вместе с выбывшими; показанный студент остаётся.',
      hint: 'Посмотреть и тех, кто выбыл из потока',
    },
    hideLeft: {
      label: '🙈 Скрыть выбывших',
      description:
        'Листание без выбывших; если показан выбывший — открывается первый из остальных.',
      hint: 'Убрать выбывших из листания',
    },
    toStream: {
      label: '⬅️ К потоку',
      description: 'Возврат в карточку потока.',
      hint: 'Вернуться к карточке потока',
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
  },
  catches: [StudentErrors.NOT_ABANDONED, StudentErrors.NOT_FOUND],
  examples: {
    studying: {
      label: 'Учится (ментор)',
      description:
        'Студент в темпе, ментор потока: прогресс, итог, история и сравнение; листание в обе стороны.',
      params: { streamId: STREAM, studentId: record(2) },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({ total: 3, studying: 3 }),
        canManage: true,
        canReinstate: false,
        student: student(2),
        place: place(1, 3),
      },
    },
    studyingGuest: {
      label: 'Учится (без права управлять)',
      description: 'Тот же студент без права управлять потоком: «Итог» скрыт.',
      params: { streamId: STREAM, studentId: record(2) },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({ total: 3, studying: 3 }),
        canManage: false,
        canReinstate: false,
        student: student(2, {
          mark: '⚠️',
          person: personOf(2, { name: 'Дана Вымышленная', nick: 'dana_v' }),
          status: { kind: 'pause', days: 4 },
          lastActivity: { hours: 96 },
        }),
        place: place(1, 3),
      },
    },
    awaiting: {
      label: 'Ждёт итога',
      description:
        'Первый студент прошёл программу и ждёт итога: проекта и урока нет, итоги потока в шапке.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({
          total: 4,
          studying: 3,
          passed: 1,
          awaitingOutcome: 2,
        }),
        canManage: true,
        canReinstate: false,
        student: student(1, {
          mark: '⏳',
          state: 'programDone',
          status: { kind: 'awaitsOutcome' },
          module: { completed: 20, total: 20 },
          projects: { completed: 5, total: 5 },
          currentProject: undefined,
          currentLesson: undefined,
        }),
        place: place(0, 4),
      },
    },
    outcome: {
      label: 'Итог есть',
      description:
        'Последний в порядке студент с итогом «модуль пройден»: статуса и последнего занятия нет, «След.» скрыта.',
      params: { streamId: STREAM, studentId: record(4) },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({
          total: 4,
          studying: 3,
          passed: 1,
          awaitingOutcome: 2,
        }),
        canManage: true,
        canReinstate: false,
        student: closed(4, 'advanced', {
          mark: '✅',
          module: { completed: 20, total: 20 },
          projects: { completed: 5, total: 5 },
          currentProject: undefined,
          currentLesson: undefined,
        }),
        place: place(3, 4),
      },
    },
    left: {
      label: 'Выбыл',
      description:
        'Выбывший показан по фильтру, поток идёт: причина ухода названа мягко, «Итог» скрыт, доступны «Вернуть в поток» и «Скрыть выбывших».',
      params: { streamId: STREAM, studentId: record(3), showLeft: true },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({ total: 3, studying: 2, left: 1 }),
        canManage: true,
        canReinstate: true,
        student: closed(3, 'left', {
          mark: '🚫',
          person: personOf(3, { name: 'Ерлан Примеров', nick: 'erlan_p' }),
          signs: ['left_voluntarily'],
          module: { completed: 8, total: 20 },
        }),
        place: place(2, 3),
      },
    },
    leftClosed: {
      label: 'Выбыл, поток не идёт',
      description:
        'Выбывший показан по фильтру, но поток не идёт (набор или завершён): «Вернуть в поток» скрыта.',
      params: { streamId: STREAM, studentId: record(3), showLeft: true },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({ total: 3, studying: 2, left: 1 }),
        canManage: true,
        canReinstate: false,
        student: closed(3, 'left', {
          mark: '🚫',
          person: personOf(3, { name: 'Ерлан Примеров', nick: 'erlan_p' }),
          signs: ['left_voluntarily'],
          module: { completed: 8, total: 20 },
        }),
        place: place(2, 3),
      },
    },
    single: {
      label: 'Единственный студент',
      description: 'В потоке один студент: листания нет.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({ total: 1, studying: 1 }),
        canManage: true,
        canReinstate: false,
        student: student(1),
        place: place(0, 1),
      },
    },
    noName: {
      label: 'Без профиля',
      description: 'У студента нет профиля: вместо имени — «Студент».',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({ total: 2, studying: 2 }),
        canManage: true,
        canReinstate: false,
        student: student(1, { person: undefined }),
        place: place(0, 2),
      },
    },
    temporary: {
      label: 'Временное имя',
      description:
        'Студент ещё не указал имя: показано как есть — «Без имени».',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({ total: 2, studying: 2 }),
        canManage: true,
        canReinstate: false,
        student: student(1, {
          person: personOf(1, { name: 'Алия', nameSource: 'default' }),
        }),
        place: place(0, 2),
      },
    },
    longest: {
      label: 'Самое длинное',
      description:
        'Длинные имя, проект и урок: блок остаётся в пределах сообщения.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({ total: 2, studying: 2 }),
        canManage: true,
        canReinstate: false,
        student: student(1, {
          person: personOf(1, {
            name: 'Константин Александрович Вымышленный-Примеров',
          }),
          currentProject: {
            title:
              'Асинхронное программирование: промисы, async/await и работа с сетью',
            completed: 11,
            total: 12,
          },
          currentLesson: {
            title: 'Обработка ошибок в цепочках промисов и отмена запросов',
          },
          category: { emoji: '🔎', name: 'Исследователь' },
          medianMinutes: 128,
        }),
        place: place(0, 2),
      },
    },
    waiting: {
      label: 'Зачислен до старта',
      description:
        'Студент зачислен, поток ещё не запущен: статуса и последнего занятия нет.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({ total: 2, studying: 2 }),
        canManage: true,
        canReinstate: false,
        student: closed(1, 'waiting', {
          module: { completed: 0, total: 20 },
          projects: { completed: 0, total: 5 },
          currentProject: undefined,
          currentLesson: undefined,
          medianMinutes: undefined,
          category: undefined,
        }),
        place: place(0, 2),
      },
    },
    allLeft: {
      label: 'Все выбыли',
      description:
        'Все студенты выбыли и скрыты: блока нет, доступно «Показать выбывших».',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({ total: 3, left: 3 }),
        canManage: true,
        canReinstate: false,
      },
    },
    empty: {
      label: 'Студентов нет',
      description: 'В потоке пока нет студентов: только «К потоку».',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        statusLabel: '🔵 Идёт обучение',
        summary: summary({}),
        canManage: true,
        canReinstate: false,
      },
    },
  },
});

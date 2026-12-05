import {
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  GetStudentProgressUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StreamCardScreenDef } from '../../streams/view-stream/stream-card.screen';
import { ProgramStepProgress } from '../shared/program-data';
import { StreamProgramScreenDef } from '../shared/stream-program.screen';
import { StudyHubScreenDef } from './study-hub.screen';

/** Категория времени на шаг: значок, прозвище и число шагов. */
const StudyTimeCategory = v.pipe(
  v.object({
    emoji: v.pipe(v.string(), v.description('Значок категории')),
    name: v.pipe(
      v.string(),
      v.description(
        'Прозвище категории: Бегун, Спринтер, Вдумчивый, Исследователь',
      ),
    ),
    count: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(0),
      v.description('Сколько шагов в категории'),
    ),
  }),
  v.description('Категория времени выполнения шагов'),
);

/** Адрес примеров: поток хаба. */
const STREAM = '00000000-0000-4000-8000-0000000b0001';

/** Название потока примеров. */
const TITLE = 'Fullstack JavaScript — осень';

/** Момент записи примеров: 26.08.2026 10:00 UTC. */
const ENROLLED_AT = Date.UTC(2026, 7, 26, 10);

/** Категории примера «с темпом»: четыре категории, шаги есть не во всех. */
const TIMED_CATEGORIES = [
  { emoji: '🏃', name: 'Бегун', count: 1 },
  { emoji: '⚡', name: 'Спринтер', count: 2 },
  { emoji: '🐢', name: 'Вдумчивый', count: 0 },
  { emoji: '📚', name: 'Исследователь', count: 0 },
];

/** Категории примера «без темпа»: завершённых шагов нет — все нули. */
const EMPTY_CATEGORIES = TIMED_CATEGORIES.map((category) => ({
  ...category,
  count: 0,
}));

/**
 * «📊 Мой прогресс» (S06 как есть): прогресс студента по потоку — модуль,
 * проекты, текущий этап, темп и дата записи. Аудитория — своя запись студента
 * в потоке любого статуса; ментор и гость — данных нет.
 */
export const StudyProgressScreenDef = ScreenDef.define({
  name: 'studyProgress',
  label: '📊 Мой прогресс',
  description:
    'Прогресс студента по потоку: шаги и проекты модуля, текущий проект и урок, типичное время на шаг и шаги по категориям времени, дата записи. Данные — `GetStudentProgressUcDef` (модуль, проекты, карточка), поток — `GetStreamUcDef`, дата записи — `GetStudentInStreamUcDef`; аудитория — своя запись студента в потоке любого статуса (закрытая и ушедшая тоже). Ментору и гостю данных нет. Текущий проект и урок есть, пока в программе остался шаг; медианы нет, пока не завершён ни один шаг. Проценты и подписи категорий считает вид.',
  hint: 'Твой прогресс: шаги, проекты, текущий этап и темп',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [GetStreamUcDef, GetStudentInStreamUcDef, GetStudentProgressUcDef],
  data: v.object({
    progress: v.optional(
      v.pipe(
        v.object({
          title: v.pipe(v.string(), v.description('Название потока')),
          module: v.pipe(
            ProgramStepProgress,
            v.description('Прогресс по шагам модуля'),
          ),
          projects: v.pipe(
            ProgramStepProgress,
            v.description('Сколько проектов модуля пройдено из скольких'),
          ),
          currentProject: v.optional(
            v.pipe(
              v.object({
                title: v.pipe(v.string(), v.description('Название проекта')),
                completed: v.pipe(
                  v.number(),
                  v.integer(),
                  v.minValue(0),
                  v.description('Шагов проекта пройдено'),
                ),
                total: v.pipe(
                  v.number(),
                  v.integer(),
                  v.minValue(0),
                  v.description('Шагов в проекте'),
                ),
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
          categories: v.pipe(
            v.array(StudyTimeCategory),
            v.description('Шаги по категориям времени, в порядке ответа'),
          ),
          enrolledAt: v.optional(
            v.pipe(
              v.number(),
              v.description('Когда записан в поток, мс; нет — не известно'),
            ),
          ),
          sessions: v.pipe(
            v.object({
              count: F.int('Занятий записи, восстановленные тоже'),
              unclosedPercent: v.nullable(
                F.int('Доля занятий, закрытых не самим студентом, процентов'),
              ),
            }),
            v.description(
              'Занятия записи: число и доля незакрытых самим; доли нет, пока нет закрытых не восстановленных занятий',
            ),
          ),
        }),
        v.description('Прогресс; нет — не студент потока'),
      ),
    ),
  }),
  actions: {
    toStudy: {
      label: '⬅️ К учёбе',
      description: 'Хаб учёбы с записью этого потока.',
      hint: 'Вернуться к учёбе',
      to: (): readonly AnyScreenDef[] => [StudyHubScreenDef],
    },
    toProgram: {
      label: '📖 Программа',
      description: 'Программа модуля потока: проекты, уроки и шаги.',
      hint: 'Посмотреть, что ещё предстоит пройти',
      to: (): readonly AnyScreenDef[] => [StreamProgramScreenDef],
    },
    toStream: {
      label: '📋 Поток',
      description: 'Карточка потока своей записи.',
      hint: 'Карточка потока: что дальше, участники и отзывы',
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
    mainMenu: {
      label: '↩️ Главное меню',
      description: 'Возврат в главное меню.',
      hint: 'Вернуться в главное меню и выбрать другой раздел',
    },
  },
  exits: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню с экрана прогресса.',
    },
  },
  examples: {
    full: {
      label: 'Идёт учёба',
      description:
        'Шаг 4 из 5 текущий: проект и урок текущие, темп посчитан, дата записи.',
      params: { streamId: STREAM },
      data: {
        progress: {
          title: TITLE,
          module: { completed: 3, total: 5 },
          projects: { completed: 0, total: 2 },
          currentProject: {
            title: 'Основы JavaScript',
            completed: 3,
            total: 4,
          },
          currentLesson: { title: 'Функции' },
          medianMinutes: 4,
          categories: TIMED_CATEGORIES,
          enrolledAt: ENROLLED_AT,
          sessions: { count: 0, unclosedPercent: null },
        },
      },
    },
    noCurrent: {
      label: 'Программа пройдена',
      description: 'Все шаги пройдены: ни текущего проекта, ни текущего урока.',
      params: { streamId: STREAM },
      data: {
        progress: {
          title: TITLE,
          module: { completed: 5, total: 5 },
          projects: { completed: 2, total: 2 },
          medianMinutes: 4,
          categories: TIMED_CATEGORIES,
          enrolledAt: ENROLLED_AT,
          sessions: { count: 0, unclosedPercent: null },
        },
      },
    },
    noTime: {
      label: 'Шагов ещё не пройдено',
      description:
        'Только начал: текущие проект и урок есть, медианы нет, категории нулевые.',
      params: { streamId: STREAM },
      data: {
        progress: {
          title: TITLE,
          module: { completed: 0, total: 5 },
          projects: { completed: 0, total: 2 },
          currentProject: {
            title: 'Основы JavaScript',
            completed: 0,
            total: 4,
          },
          currentLesson: { title: 'Переменные' },
          categories: EMPTY_CATEGORIES,
          enrolledAt: ENROLLED_AT,
          sessions: { count: 0, unclosedPercent: null },
        },
      },
    },
    withSessions: {
      label: 'Занятия есть',
      description:
        'Двенадцать занятий, четверть закрыта не самим: «Не закрыто самим: 25%».',
      params: { streamId: STREAM },
      data: {
        progress: {
          title: TITLE,
          module: { completed: 3, total: 5 },
          projects: { completed: 0, total: 2 },
          currentProject: {
            title: 'Основы JavaScript',
            completed: 3,
            total: 4,
          },
          currentLesson: { title: 'Функции' },
          medianMinutes: 4,
          categories: TIMED_CATEGORIES,
          enrolledAt: ENROLLED_AT,
          sessions: { count: 12, unclosedPercent: 25 },
        },
      },
    },
    noClosed: {
      label: 'Закрытых занятий нет',
      description:
        'Занятия есть, но все восстановлены по отметкам: доля не считается.',
      params: { streamId: STREAM },
      data: {
        progress: {
          title: TITLE,
          module: { completed: 3, total: 5 },
          projects: { completed: 0, total: 2 },
          currentProject: {
            title: 'Основы JavaScript',
            completed: 3,
            total: 4,
          },
          currentLesson: { title: 'Функции' },
          medianMinutes: 4,
          categories: TIMED_CATEGORIES,
          enrolledAt: ENROLLED_AT,
          sessions: { count: 3, unclosedPercent: null },
        },
      },
    },
    noSessions: {
      label: 'Занятий ещё не было',
      description: 'Шаг пройден, а занятий нет: «Занятий: 0», доли нет.',
      params: { streamId: STREAM },
      data: {
        progress: {
          title: TITLE,
          module: { completed: 1, total: 5 },
          projects: { completed: 0, total: 2 },
          currentProject: {
            title: 'Основы JavaScript',
            completed: 1,
            total: 4,
          },
          currentLesson: { title: 'Переменные' },
          categories: EMPTY_CATEGORIES,
          enrolledAt: ENROLLED_AT,
          sessions: { count: 0, unclosedPercent: null },
        },
      },
    },
    foreign: {
      label: 'Не студент потока',
      description: 'Ментор или гость потока: данных нет.',
      params: { streamId: STREAM },
      data: {},
    },
  },
});

import {
  GetStreamUcDef,
  GetStudentHistoryUcDef,
  GetStudentProgressUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StudyProgressScreenDef } from '../../learning/shared/study-progress.screen';

/** Поток примеров: поток хаба. */
const STREAM = '00000000-0000-4000-8000-0000000b0001';

/** Запись студента примеров: её id — адрес экрана. */
const RECORD = '00000000-0000-4000-8000-0000000e0001';

/** Название потока и имя студента в примерах. */
const TITLE = 'Fullstack JavaScript — осень';
const NAME = 'Алия Сеитова';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/** Момент выдачи шага примеров: 01.12.2026 08:00 UTC плюс `n` часов. */
const issued = (n: number): number => Date.UTC(2026, 11, 1, 8) + n * HOUR;

/** Шаг примеров: пройден через час после выдачи, на шаг ушло 20 минут. */
const passed = (n: number, place: string) => ({
  place,
  issuedAt: issued(n),
  completedAt: issued(n) + HOUR,
  studyMs: 20 * MINUTE,
  credited: false,
});

/** Строки одной страницы: от свежего шага к давнему. */
const FIRST_PAGE = [
  {
    place: 'Основы JavaScript · Функции — шаг 2/4',
    issuedAt: issued(5),
    credited: false,
  },
  passed(4, 'Основы JavaScript · Функции — шаг 1/4'),
  {
    place: 'Основы JavaScript · Переменные — шаг 3/3',
    issuedAt: issued(3),
    completedAt: issued(3) + HOUR,
    credited: true,
  },
  passed(2, 'Основы JavaScript · Переменные — шаг 2/3'),
  passed(1, 'Основы JavaScript · Переменные — шаг 1/3'),
];

/** Число с нуля: номер страницы и подобное. */
const index = (about: string) =>
  v.pipe(v.number(), v.integer(), v.minValue(0), v.description(about));

/**
 * «История шагов»: шаги студента от свежего к давнему по 10 на странице —
 * когда выдан, когда пройден, сколько времени ушло в занятиях. Публична, как
 * прогресс студента: читает любой, кнопок управления нет. Шаги, их порядок и
 * числа отдаёт домен (`GetStudentHistoryUcDef`), экран только переворачивает
 * порядок, режет на страницы и подписывает место шага (DOM-18).
 */
export const StudentHistoryScreenDef = ScreenDef.define({
  name: 'studentHistory',
  label: '📜 История шагов',
  description:
    'История шагов студента потока: место шага («Проект · Урок — шаг k/M»), когда выдан и когда пройден, время на шаг; зачтённый синхронизацией помечен, шаг без места — «убран из программы», непройденный — «ещё не пройден». Свежие шаги сверху, листание по 10. История публична: её видят все, кнопок управления нет. Запись должна быть из потока адреса, иначе — «студент не найден».',
  hint: 'Когда и какие шаги прошёл студент',
  params: v.strictObject({
    streamId: F.uuid('потока записи'),
    studentId: F.uuid('записи студента'),
    page: v.optional(
      v.pipe(
        v.number(),
        v.integer(),
        v.minValue(0),
        v.description('Номер страницы, с нуля; нет — первая'),
      ),
    ),
  }),
  reads: [
    GetStudentHistoryUcDef,
    GetStreamUcDef,
    GetStudentProgressUcDef,
    GetUsersByIdsUcDef,
  ],
  data: v.object({
    streamTitle: v.pipe(v.string(), v.description('Название потока')),
    studentName: v.optional(
      v.pipe(
        v.string(),
        v.description('Имя студента; нет — профиль не найден'),
      ),
    ),
    steps: v.pipe(
      v.array(
        v.object({
          place: v.optional(
            v.pipe(
              v.string(),
              v.description(
                'Место шага: «Проект · Урок — шаг k/M»; нет — шага больше нет в программе',
              ),
            ),
          ),
          issuedAt: v.pipe(
            v.number(),
            v.description(
              'Когда шаг выдан, мс; оформляет представление по зоне места',
            ),
          ),
          completedAt: v.optional(
            v.pipe(
              v.number(),
              v.description('Когда шаг пройден, мс; нет — ещё не пройден'),
            ),
          ),
          studyMs: v.optional(
            v.pipe(
              v.number(),
              v.description(
                'Время на шаг в занятиях, мс; нет — не пройден, зачтён синхронизацией или пройден вне занятий',
              ),
            ),
          ),
          credited: v.pipe(
            v.boolean(),
            v.description('Шаг зачтён синхронизацией, а не пройден студентом'),
          ),
        }),
      ),
      v.description('Шаги показанной страницы: свежие сверху'),
    ),
    page: index('Фактический номер страницы, с нуля'),
    pages: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(1),
      v.description('Число страниц истории; не меньше одной'),
    ),
  }),
  actions: {
    prev: {
      label: '◀️ Пред.',
      description: 'Предыдущая страница истории: более свежие шаги.',
      hint: 'Показать более свежие шаги',
    },
    next: {
      label: 'След. ▶️',
      description: 'Следующая страница истории: более давние шаги.',
      hint: 'Показать более давние шаги',
    },
    toStudent: {
      label: '⬅️ К студенту',
      description: 'Возврат к прогрессу студента.',
      hint: 'Вернуться к прогрессу студента',
      to: (): readonly AnyScreenDef[] => [StudyProgressScreenDef],
    },
  },
  examples: {
    full: {
      label: 'Первая страница',
      description:
        'Пять шагов от свежего к давнему: не пройденный, пройденные, зачтённый синхронизацией.',
      params: { streamId: STREAM, studentId: RECORD },
      data: {
        streamTitle: TITLE,
        studentName: NAME,
        steps: FIRST_PAGE,
        page: 0,
        pages: 1,
      },
    },
    paged: {
      label: 'Вторая страница',
      description:
        'Шагов больше двадцати: вторая страница из трёх, оба листания.',
      params: { streamId: STREAM, studentId: RECORD, page: 1 },
      data: {
        streamTitle: TITLE,
        studentName: NAME,
        steps: [
          passed(2, 'Основы JavaScript · Переменные — шаг 2/3'),
          passed(1, 'Основы JavaScript · Переменные — шаг 1/3'),
        ],
        page: 1,
        pages: 3,
      },
    },
    removed: {
      label: 'Шаг убран из программы',
      description:
        'Шага больше нет в программе потока: места нет, время и даты остаются.',
      params: { streamId: STREAM, studentId: RECORD },
      data: {
        streamTitle: TITLE,
        studentName: NAME,
        steps: [
          {
            issuedAt: issued(1),
            completedAt: issued(1) + HOUR,
            studyMs: 20 * MINUTE,
            credited: false,
          },
        ],
        page: 0,
        pages: 1,
      },
    },
    noName: {
      label: 'Без имени',
      description: 'Профиль студента не найден: вместо имени — «Студент».',
      params: { streamId: STREAM, studentId: RECORD },
      data: {
        streamTitle: TITLE,
        steps: [passed(1, 'Основы JavaScript · Переменные — шаг 1/3')],
        page: 0,
        pages: 1,
      },
    },
    empty: {
      label: 'Шагов ещё нет',
      description: 'Студенту пока не выдан ни один шаг: только «К студенту».',
      params: { streamId: STREAM, studentId: RECORD },
      data: {
        streamTitle: TITLE,
        studentName: NAME,
        steps: [],
        page: 0,
        pages: 1,
      },
    },
  },
});

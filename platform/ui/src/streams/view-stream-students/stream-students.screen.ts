import {
  GetStreamProgressUcDef,
  GetStreamUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StudyProgressScreenDef } from '../../learning/shared/study-progress.screen';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';

/** Поток примеров. */
const STREAM = '00000000-0000-4000-8000-0000000b0001';

/** Название потока примеров. */
const TITLE = 'Fullstack JavaScript — осень';

/** Запись студента примеров по номеру. */
const record = (i: number): string =>
  `00000000-0000-4000-8000-0000000e${String(i).padStart(4, '0')}`;

/** Счётчик сводки: целое от нуля. */
const count = (about: string) =>
  v.pipe(v.number(), v.integer(), v.minValue(0), v.description(about));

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

/** Значок легенды примеров: положение и его значок. */
const mark = (standing: string, symbol: string) => ({ mark: symbol, standing });

const CRITICAL = mark('critical', '🛑');
const AWAITING = mark('awaiting_outcome', '⏳');
const LAGGING = mark('lagging', '⚠️');
const ON_TRACK = mark('on_track', '🏃');
const PASSED = mark('passed', '✅');
const NOT_MASTERED = mark('not_mastered', '🟡');
const LEFT = mark('left', '🚫');

/** Имя в подписи строки примеров длиной 44 знака — худший случай. */
const LONGEST_LABEL = '🏃 Константин Александрович Вымышленн… — 100%';

/**
 * Список студентов потока: строка — студент со значком положения и процентом,
 * нажатие открывает его прогресс. Порядок, положение и сводку отдаёт домен
 * (`GetStreamProgressUcDef`), экран их не пересчитывает (DOM-18). Страница и
 * фильтр `showLeft` — в адресе; выбывшие по умолчанию скрыты. Список публичен.
 */
export const StreamStudentsScreenDef = ScreenDef.define({
  name: 'streamStudents',
  label: '👥 Студенты',
  description:
    'Студенты потока списком: значок положения, имя и процент прогресса в строке, шапка со сводкой по всему потоку и итогами, легенда значков показанной страницы, листание по 20 и переключатель выбывших. Строка ведёт к прогрессу студента, «К потоку» — в карточку. Список публичен.',
  hint: 'Кто учится в потоке и как продвигается',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    page: v.optional(
      v.pipe(
        v.number(),
        v.integer(),
        v.minValue(0),
        v.description('Номер страницы, с нуля; нет — первая'),
      ),
    ),
    showLeft: v.optional(
      v.pipe(
        v.boolean(),
        v.description('Показать выбывших студентов; нет — скрыты'),
      ),
    ),
  }),
  reads: [GetStreamUcDef, GetStreamProgressUcDef, GetUsersByIdsUcDef],
  data: v.object({
    streamTitle: v.pipe(v.string(), v.description('Название потока')),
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
      v.description('Сводка по всему потоку, не по странице и не по фильтру'),
    ),
    students: v.pipe(
      v.array(
        v.object({
          studentId: F.uuid('записи студента строки'),
          label: v.pipe(
            v.string(),
            v.description(
              'Готовая подпись: значок положения, имя и процент, до 44 знаков',
            ),
          ),
        }),
      ),
      v.description(
        'Строки показанной страницы в порядке домена; пусто — студентов нет или все выбывшие скрыты',
      ),
    ),
    legend: v.pipe(
      v.array(
        v.object({
          mark: v.pipe(v.string(), v.description('Значок строки')),
          standing: v.pipe(
            v.picklist([
              'critical',
              'awaiting_outcome',
              'lagging',
              'on_track',
              'passed',
              'not_mastered',
              'unfinished',
              'left',
            ]),
            v.description('Положение, которое обозначает значок'),
          ),
        }),
      ),
      v.description(
        'Значки показанной страницы без повторов, в порядке таблицы; слова к ним — представление; строк нет — пусто',
      ),
    ),
    page: count('Фактический номер страницы, с нуля'),
    pages: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(1),
      v.description('Число страниц показанного списка; не меньше одной'),
    ),
  }),
  actions: {
    open: {
      label: 'Прогресс студента',
      description: 'Прогресс студента из строки списка.',
      hint: 'Как идёт учёба выбранного студента',
      input: v.object({ studentId: F.uuid('записи студента из строки') }),
      row: { list: 'students', key: 'studentId', label: 'label' },
      to: (): readonly AnyScreenDef[] => [StudyProgressScreenDef],
    },
    prev: {
      label: '◀️ Пред.',
      description: 'Предыдущая страница списка с тем же фильтром.',
      hint: 'Вернуться к предыдущим студентам',
    },
    next: {
      label: 'След. ▶️',
      description: 'Следующая страница списка с тем же фильтром.',
      hint: 'Показать следующих студентов',
    },
    showLeft: {
      label: '🚪 Показать выбывших',
      description: 'Список вместе с выбывшими; страница сбрасывается.',
      hint: 'Посмотреть и тех, кто выбыл из потока',
    },
    hideLeft: {
      label: '🙈 Скрыть выбывших',
      description: 'Список без выбывших; страница сбрасывается.',
      hint: 'Убрать выбывших из списка',
    },
    toStream: {
      label: '⬅️ К потоку',
      description: 'Возврат в карточку потока.',
      hint: 'Вернуться к карточке потока',
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
  },
  examples: {
    studying: {
      label: 'Идёт учёба',
      description:
        'Поток учится: долгая пауза, пауза или медленный темп и идущий в темпе; выбывших нет, переключателя нет.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        summary: summary({ total: 3, studying: 3 }),
        students: [
          { studentId: record(1), label: '🛑 Берик Студентов — 12%' },
          { studentId: record(2), label: '⚠️ Дана Вымышленная — 35%' },
          { studentId: record(3), label: '🏃 Алия Сеитова — 70%' },
        ],
        legend: [CRITICAL, LAGGING, ON_TRACK],
        page: 0,
        pages: 1,
      },
    },
    awaiting: {
      label: 'Ждут итога и окончившие',
      description:
        'Ждущие итога и окончившие модуль видны всегда; в шапке итоги — только ненулевые.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        summary: summary({
          total: 6,
          studying: 3,
          passed: 2,
          notMastered: 1,
          awaitingOutcome: 2,
        }),
        students: [
          { studentId: record(1), label: '⏳ Алия Сеитова — 100%' },
          { studentId: record(2), label: '⏳ Берик Студентов — 100%' },
          { studentId: record(3), label: '🏃 Дана Вымышленная — 60%' },
          { studentId: record(4), label: '✅ Ерлан Примеров — 100%' },
          { studentId: record(5), label: '✅ Жанар Образцова — 100%' },
          { studentId: record(6), label: '🟡 Мирас Условный — 100%' },
        ],
        legend: [AWAITING, ON_TRACK, PASSED, NOT_MASTERED],
        page: 0,
        pages: 1,
      },
    },
    paged: {
      label: 'Вторая страница',
      description:
        'Студентов больше двадцати: вторая страница из трёх, доступны оба листания.',
      params: { streamId: STREAM, page: 1 },
      data: {
        streamTitle: TITLE,
        summary: summary({ total: 45, studying: 45 }),
        students: [
          { studentId: record(21), label: '🏃 Алия Сеитова — 55%' },
          { studentId: record(22), label: '🏃 Берик Студентов — 54%' },
          { studentId: record(23), label: '🏃 Дана Вымышленная — 53%' },
        ],
        legend: [ON_TRACK],
        page: 1,
        pages: 3,
      },
    },
    leftHidden: {
      label: 'Выбывшие скрыты',
      description:
        'Выбывшие есть, по умолчанию скрыты: в шапке они посчитаны, доступно «Показать выбывших».',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        summary: summary({ total: 4, studying: 3, left: 1 }),
        students: [
          { studentId: record(1), label: '🛑 Берик Студентов — 12%' },
          { studentId: record(2), label: '🏃 Алия Сеитова — 70%' },
          { studentId: record(3), label: '🏃 Дана Вымышленная — 65%' },
        ],
        legend: [CRITICAL, ON_TRACK],
        page: 0,
        pages: 1,
      },
    },
    leftShown: {
      label: 'Выбывшие показаны',
      description:
        'Фильтр включён: выбывшие в списке со значком 🚫, доступно «Скрыть выбывших».',
      params: { streamId: STREAM, showLeft: true },
      data: {
        streamTitle: TITLE,
        summary: summary({ total: 4, studying: 3, left: 1 }),
        students: [
          { studentId: record(1), label: '🛑 Берик Студентов — 12%' },
          { studentId: record(2), label: '🏃 Алия Сеитова — 70%' },
          { studentId: record(3), label: '🏃 Дана Вымышленная — 65%' },
          { studentId: record(4), label: '🚫 Ерлан Примеров — 40%' },
        ],
        legend: [CRITICAL, ON_TRACK, LEFT],
        page: 0,
        pages: 1,
      },
    },
    allLeft: {
      label: 'Все выбыли',
      description:
        'Все студенты выбыли и скрыты: строк нет, доступно «Показать выбывших».',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        summary: summary({ total: 3, left: 3 }),
        students: [],
        legend: [],
        page: 0,
        pages: 1,
      },
    },
    empty: {
      label: 'Студентов нет',
      description: 'В потоке пока нет студентов: только «К потоку».',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        summary: summary({}),
        students: [],
        legend: [],
        page: 0,
        pages: 1,
      },
    },
    noNames: {
      label: 'Профилей нет',
      description: 'У студентов нет профиля: вместо имени — «Студент».',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        summary: summary({ total: 2, studying: 2 }),
        students: [
          { studentId: record(1), label: '🏃 Студент — 70%' },
          { studentId: record(2), label: '🏃 Студент — 45%' },
        ],
        legend: [ON_TRACK],
        page: 0,
        pages: 1,
      },
    },
    longest: {
      label: 'Самое длинное',
      description:
        'Длинное имя усечено так, чтобы подпись уложилась в 44 знака и процент остался.',
      params: { streamId: STREAM },
      data: {
        streamTitle: TITLE,
        summary: summary({ total: 1, studying: 1 }),
        students: [{ studentId: record(1), label: LONGEST_LABEL }],
        legend: [ON_TRACK],
        page: 0,
        pages: 1,
      },
    },
  },
});

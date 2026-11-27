import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { StreamRow } from '../shared/stream-data';
import { StreamCardScreenDef } from '../view-stream/stream-card.screen';

const STREAM_ENROLLMENT = 'e1a2b3c4-1111-4a5b-8c6d-7e8f90a1b201';
const STREAM_ACTIVE = 'e1a2b3c4-2222-4a5b-8c6d-7e8f90a1b202';
const STREAM_COMPLETED = 'e1a2b3c4-3333-4a5b-8c6d-7e8f90a1b203';
const STREAM_ARCHIVED = 'e1a2b3c4-4444-4a5b-8c6d-7e8f90a1b204';

/** Легенда пометок статуса — одна строка под списком. */
const LEGEND =
  '🟡 — идёт набор   🔵 — идёт обучение   🟢 — завершён   ⚫ — в архиве';

/**
 * Каталог потоков школы: флаги адреса выбирают статусы, строка списка ведёт на
 * карточку. Все данные — ответ `ListStreamsUcDef` по четырём статусам: набор,
 * идущие, завершённые и архивные; статус и права экран не пересчитывает
 * (D-72). Флаги независимы, канонический адрес — без флагов (только набор и
 * идущие). Переключатель показывается, только если такие потоки есть и они
 * ещё не показаны.
 */
export const StreamCatalogScreenDef = ScreenDef.define({
  name: 'streamCatalog',
  label: '📚 Потоки курсов',
  description:
    'Потоки школы списком со значком статуса, переключатели завершённых и архивных, переход на карточку потока.',
  hint: 'Выбери поток школы и посмотри, что в нём учат',
  params: v.strictObject({
    completed: v.optional(
      v.pipe(
        v.boolean(),
        v.description('Показать завершённые потоки; нет — скрыты'),
      ),
    ),
    archived: v.optional(
      v.pipe(
        v.boolean(),
        v.description('Показать архивные потоки; нет — скрыты'),
      ),
    ),
  }),
  reads: [ListStreamsUcDef],
  data: v.object({
    streams: v.pipe(
      v.array(StreamRow),
      v.description(
        'Потоки каталога — строки и кнопки перехода; пусто — потоков нет',
      ),
    ),
    legend: v.pipe(
      v.string(),
      v.description('Легенда пометок статуса — строка под списком'),
    ),
    moreCompleted: v.pipe(
      v.boolean(),
      v.description(
        'Есть завершённые потоки, не показанные — доступно «🟢 Вкл. завершённые»',
      ),
    ),
    moreArchived: v.pipe(
      v.boolean(),
      v.description(
        'Есть архивные потоки, не показанные — доступно «⚫ Вкл. архивированные»',
      ),
    ),
    onlyActual: v.pipe(
      v.boolean(),
      v.description(
        'Показаны завершённые или архивные, включать больше нечего — доступно «🔵 Только активные»',
      ),
    ),
  }),
  actions: {
    open: {
      label: 'Открыть поток',
      description: 'Карточка потока из строки списка.',
      hint: 'Выбери поток — в карточке его программа и запись',
      input: v.object({ streamId: F.uuid('потока из строки каталога') }),
      row: { list: 'streams', key: 'streamId', label: 'label' },
      to: (): readonly AnyScreenDef[] => [StreamCardScreenDef],
    },
    showCompleted: {
      label: '🟢 Вкл. завершённые',
      description: 'Показывает каталог вместе с завершёнными потоками.',
      hint: 'Посмотреть и завершённые потоки',
    },
    showArchived: {
      label: '⚫ Вкл. архивированные',
      description: 'Показывает каталог вместе с архивными потоками.',
      hint: 'Посмотреть и архивные потоки',
    },
    onlyActual: {
      label: '🔵 Только активные',
      description: 'Возвращает каталог к набору и идущим потокам.',
      hint: 'Скрыть завершённые и архивные потоки',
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
      description: 'Человек вернулся в главное меню из каталога потоков.',
    },
  },
  examples: {
    actual: {
      label: 'Набор и идущие',
      description:
        'Два потока по умолчанию: идёт набор и идёт обучение; доступны оба переключателя.',
      params: {},
      data: {
        streams: [
          {
            streamId: STREAM_ENROLLMENT,
            label: '🟡 Fullstack JavaScript — осень',
          },
          { streamId: STREAM_ACTIVE, label: '🔵 Fullstack JavaScript — лето' },
        ],
        legend: LEGEND,
        moreCompleted: true,
        moreArchived: true,
        onlyActual: false,
      },
    },
    empty: {
      label: 'Пустой каталог',
      description: 'Потоков нет вовсе — ни строк, ни переключателей.',
      params: {},
      data: {
        streams: [],
        legend: LEGEND,
        moreCompleted: false,
        moreArchived: false,
        onlyActual: false,
      },
    },
    emptyHidden: {
      label: 'Нет активных',
      description:
        'Набора и идущих нет, есть только завершённые — доступен переключатель.',
      params: {},
      data: {
        streams: [],
        legend: LEGEND,
        moreCompleted: true,
        moreArchived: false,
        onlyActual: false,
      },
    },
    allShown: {
      label: 'Всё показано',
      description:
        'Завершённые и архивные уже в списке — вместо переключателей «Только активные».',
      params: { completed: true, archived: true },
      data: {
        streams: [
          {
            streamId: STREAM_ENROLLMENT,
            label: '🟡 Fullstack JavaScript — зима',
          },
          { streamId: STREAM_ACTIVE, label: '🔵 Fullstack JavaScript — лето' },
          {
            streamId: STREAM_COMPLETED,
            label: '🟢 Fullstack JavaScript — весна',
          },
          {
            streamId: STREAM_ARCHIVED,
            label: '⚫ Fullstack JavaScript — 2025',
          },
        ],
        legend: LEGEND,
        moreCompleted: false,
        moreArchived: false,
        onlyActual: true,
      },
    },
  },
});

import {
  DismissAlumniUcDef,
  KeepAlumniUcDef,
  ListAlumniReviewUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { LONG_STUDENT_NAME } from '../shared/inactivity-data';
import {
  ALUMNI_EXAMPLE_ROWS,
  ALUMNI_REVIEW_MONTHS_EXAMPLE,
  AlumniRow,
  alumniExampleRows,
} from './alumni-review-data';

/**
 * «Пересмотр выпускников»: организатор видит выпускников, которым пора решить
 * судьбу в группе студентов, отмечает людей и убирает их или оставляет. Строки —
 * из `ListAlumniReviewUcDef` в порядке домена (давние первыми), имя — из
 * `GetUsersByIdsUcDef`; кому пора и право решает домен. Выбор — состояние
 * экрана и локальные `toggle` и `selectAll`; действия берут выбранных из
 * состояния, присутствующих в данных. Оба UC идемпотентны: решённые другим
 * организатором тихо исчезают после перечитывания.
 */
export const AlumniReviewScreenDef = ScreenDef.define({
  name: 'alumniReview',
  label: 'Пересмотр выпускников',
  description:
    'Выпускники, которые не учатся дольше срока пересмотра школы: список с выбором, «Убрать выбранных» снимает основание, «Оставить выбранных» откладывает следующий вопрос.',
  hint: 'Реши, кто остаётся в группе студентов',
  params: v.strictObject({}),
  reads: [ListAlumniReviewUcDef, GetUsersByIdsUcDef],
  data: v.object({
    reviewMonths: F.int('Срок пересмотра школы, месяцев'),
    alumni: v.pipe(
      v.array(AlumniRow),
      v.description('Выпускники на пересмотр, давние первыми'),
    ),
  }),
  state: v.strictObject({
    selected: v.pipe(
      v.array(F.uuid('отмеченного выпускника')),
      v.description('Отмеченные выпускники'),
    ),
  }),
  actions: {
    dismiss: {
      label: '🚪 Убрать выбранных',
      description:
        'Убирает отмеченных выпускников из группы студентов; вернуться они смогут по ссылке с заявкой.',
      hint: 'Вывести отмеченных выпускников из группы студентов',
      uc: DismissAlumniUcDef,
      confirm: {
        label: 'Убрать выбранных из группы студентов?',
        description:
          'Если других оснований остаться нет, бот исключит их из группы: вернуться они смогут по ссылке с заявкой.',
      },
    },
    keep: {
      label: '✅ Оставить выбранных',
      description:
        'Оставляет отмеченных выпускников в группе: следующий вопрос о них — через срок пересмотра.',
      hint: 'Оставить отмеченных выпускников в группе студентов',
      uc: KeepAlumniUcDef,
    },
    mainMenu: {
      label: '↩️ Главное меню',
      description: 'Возврат в главное меню.',
      hint: 'Вернуться к общему входу',
    },
  },
  locals: {
    toggle: {
      label: '☑️ Отметить выпускника',
      description: 'Добавляет выпускника в выбор или убирает из него.',
      input: v.object({ userId: F.uuid('выпускника') }),
    },
    selectAll: {
      label: '☑️ Отметить всех',
      description: 'Отмечает всех выпускников списка.',
    },
  },
  exits: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Организатор вернулся в главное меню.',
    },
  },
  examples: {
    list: {
      label: 'Два выпускника',
      description: 'Давний первым; ничего не отмечено.',
      params: {},
      data: {
        reviewMonths: ALUMNI_REVIEW_MONTHS_EXAMPLE,
        alumni: ALUMNI_EXAMPLE_ROWS.slice(0, 2),
      },
      state: { selected: [] },
    },
    selected: {
      label: 'Часть отмечена',
      description: 'Три выпускника, двое отмечены: действия над выбранными.',
      params: {},
      data: {
        reviewMonths: ALUMNI_REVIEW_MONTHS_EXAMPLE,
        alumni: ALUMNI_EXAMPLE_ROWS,
      },
      state: {
        selected: [
          ALUMNI_EXAMPLE_ROWS[0].userId,
          ALUMNI_EXAMPLE_ROWS[2].userId,
        ],
      },
    },
    empty: {
      label: 'Список пуст',
      description:
        'Выпускников для пересмотра нет: действий над выбранными нет.',
      params: {},
      data: { reviewMonths: ALUMNI_REVIEW_MONTHS_EXAMPLE, alumni: [] },
      state: { selected: [] },
    },
    full: {
      label: 'Полная пачка',
      description:
        'Двадцать выпускников — предел одной пачки; отмечены первые пять.',
      params: {},
      data: {
        reviewMonths: ALUMNI_REVIEW_MONTHS_EXAMPLE,
        alumni: alumniExampleRows(20),
      },
      state: {
        selected: alumniExampleRows(20)
          .slice(0, 5)
          .map((row) => row.userId),
      },
    },
    long: {
      label: 'Длинные имя и название потока',
      description:
        'Длинные имя и название потока — проверка лимитов сообщения мессенджера.',
      params: {},
      data: {
        reviewMonths: ALUMNI_REVIEW_MONTHS_EXAMPLE,
        alumni: [
          {
            ...ALUMNI_EXAMPLE_ROWS[0],
            name: LONG_STUDENT_NAME,
            streamTitle:
              'Fullstack JavaScript — очень длинное название потока для проверки переноса строки в сообщении',
          },
        ],
      },
      state: { selected: [] },
    },
  },
});

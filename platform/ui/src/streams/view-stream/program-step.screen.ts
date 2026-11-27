import {
  GetActiveStudentUcDef,
  GetStreamStepUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
} from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import {
  ProgramCrumbs,
  ProgramLevelFields,
  ProgramStepBody,
} from '../shared/program-data';
import {
  LESSON_CRUMB,
  LESSON_MODULES,
  PROGRAM_STREAM,
  PROJECT_CRUMB,
  PROJECT_INTRO,
  STEP_CONTRACT,
  STEP_EMPTY,
  STEP_FILE,
  STEP_LAYERS,
  STEP_PLACE,
  STEP_PLACE_LAST,
  STEP_REMOVED,
  STEP_TITLE,
  STEP_UNITS,
} from '../shared/program-examples';
import { StreamProgramScreenDef } from './stream-program.screen';

/**
 * Карточка шага программы: крошки, место шага в уроке и тело. Тело читает
 * `GetStreamStepUcDef`: ментору — любой шаг снимка, студенту — только шаг со
 * статусом не `locked` (гость и закрытый шаг UC не зовут — «⚠️ Шаг не найден
 * или недоступен»). Обрезку тела по лимиту сообщения и разметку делает
 * представление (CH-01).
 */
export const ProgramStepScreenDef = ScreenDef.define({
  name: 'programStep',
  label: 'Шаг программы',
  description:
    'Шаг программы: крошки до урока, место шага в уроке, листание шагов и тело — текст, код или файл. Данные — `contentSnapshot` из `GetStreamUcDef`, прогресс — `GetStudentProgressUcDef`, тело — `GetStreamStepUcDef` (только ментору и студенту на доступном шаге); аудитория — `canManage` и живая запись `GetActiveStudentUcDef`.',
  hint: 'Шаг урока: его тело, место в уроке и соседние шаги',
  params: v.strictObject({
    streamId: F.uuid('потока'),
    projectId: F.uuid('проекта'),
    lessonId: F.uuid('урока'),
    stepId: F.uuid('шага'),
  }),
  reads: [
    GetStreamUcDef,
    GetActiveStudentUcDef,
    GetStudentProgressUcDef,
    GetStreamStepUcDef,
  ],
  data: v.object({
    step: v.optional(
      v.pipe(
        v.object({
          crumbs: ProgramCrumbs,
          title: ProgramLevelFields.title,
          place: ProgramLevelFields.place,
          body: ProgramStepBody,
        }),
        v.description(
          'Шаг программы; нет — шага нет в снимке потока или он недоступен',
        ),
      ),
    ),
  }),
  actions: {
    prev: {
      label: '◀️ Пред. шаг',
      description: 'Предыдущий шаг урока.',
      hint: 'Соседний шаг урока — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [ProgramStepScreenDef],
    },
    next: {
      label: 'След. шаг ▶️',
      description: 'Следующий шаг урока.',
      hint: 'Соседний шаг урока — экран остаётся тем же',
      to: (): readonly AnyScreenDef[] => [ProgramStepScreenDef],
    },
    toProgram: {
      label: '📖 К программе',
      description: 'Программа модуля — проекты потока списком.',
      hint: 'К списку проектов модуля',
      to: (): readonly AnyScreenDef[] => [StreamProgramScreenDef],
    },
  },
  examples: {
    mentor: {
      label: 'Ментор потока: короткий текст',
      description:
        'Права управления: тело шага приходит из снимка потока, статусов нет.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
        stepId: STEP_LAYERS,
      },
      data: {
        step: {
          crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
          title: STEP_TITLE,
          place: STEP_PLACE,
          body: {
            kind: 'text',
            text: 'Слои приложения разделяют ответственность: домен не знает UI, UI не знает хранилища.',
          },
        },
      },
    },
    student: {
      label: 'Студент потока: текст с разметкой',
      description:
        'Живая запись и доступный шаг: тело с заголовком, жирным и строчным кодом — представление разбирает разметку.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
        stepId: STEP_CONTRACT,
      },
      data: {
        step: {
          crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
          title: 'Контракт модуля',
          place: STEP_PLACE_LAST,
          body: {
            kind: 'text',
            text: '# Контракт модуля\n\nМодуль отдаёт наружу **только** то, что объявлено в `contract.ts`. Всё остальное — внутреннее дело модуля.',
          },
        },
      },
    },
    code: {
      label: 'Шаг с кодом',
      description: 'Вид шага `code`: тело — блок кода с языком подсветки.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
        stepId: STEP_UNITS,
      },
      data: {
        step: {
          crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
          title: 'Единицы выноса',
          place: { position: { index: 0, total: 1 } },
          body: {
            kind: 'code',
            code: "import { DomainError } from 'dmg-core';\n\nexport const STEP_ERRORS = {\n  NOT_FOUND: new DomainError('STEP_NOT_FOUND', 'Шаг не найден'),\n};",
            language: 'ts',
          },
        },
      },
    },
    file: {
      label: 'Шаг-файл',
      description:
        'Вид шага `file`: тело шага — только имя файла, содержимое живёт на платформе.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
        stepId: STEP_FILE,
      },
      data: {
        step: {
          crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
          title: 'Макет урока',
          place: STEP_PLACE_LAST,
          body: { kind: 'file', fileName: 'макет-урока.pdf' },
        },
      },
    },
    emptyBody: {
      label: 'Пустое тело',
      description:
        'У шага нет содержимого: текст пуст, крошки и листание остаются.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
        stepId: STEP_EMPTY,
      },
      data: {
        step: {
          crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
          title: 'Шаг без тела',
          place: { position: { index: 0, total: 1 } },
          body: { kind: 'text', text: '' },
        },
      },
    },
    longText: {
      label: 'Длинный текст',
      description:
        'Худший случай длины: тело в 10000 знаков — представление обрезает его по лимиту и дописывает пометку.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
        stepId: STEP_LAYERS,
      },
      data: {
        step: {
          crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
          title: STEP_TITLE,
          place: STEP_PLACE,
          body: {
            kind: 'text',
            text: `${'Слой знает только свой контракт и не знает соседа. '.repeat(300)}`.slice(
              0,
              10_000,
            ),
          },
        },
      },
    },
    longCode: {
      label: 'Длинный код',
      description:
        'Худший случай кода: 10000 знаков — представление обрезает код, закрывает блок и ставит пометку после него.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
        stepId: STEP_UNITS,
      },
      data: {
        step: {
          crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
          title: 'Единицы выноса',
          place: { position: { index: 0, total: 1 } },
          body: {
            kind: 'code',
            code: `${'function step(value) {\n  return value + 1;\n}\n'.repeat(300)}`.slice(
              0,
              10_000,
            ),
            language: 'ts',
          },
        },
      },
    },
    longLines: {
      label: 'Длинный текст из строк',
      description:
        'Много коротких строк: перевод строки — тоже знак тела, за лимитом не пишется ни строк, ни пустых строк — сразу пометка.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
        stepId: STEP_LAYERS,
      },
      data: {
        step: {
          crumbs: [PROJECT_CRUMB, LESSON_CRUMB],
          title: STEP_TITLE,
          place: STEP_PLACE,
          body: {
            kind: 'text',
            text: Array.from(
              { length: 2000 },
              (_, index) => `Строка ${index + 1}`,
            ).join('\n'),
          },
        },
      },
    },
    missing: {
      label: 'Шага нет',
      description:
        'Шага нет в снимке потока или он закрыт студенту — данных карточки нет.',
      params: {
        streamId: PROGRAM_STREAM,
        projectId: PROJECT_INTRO,
        lessonId: LESSON_MODULES,
        stepId: STEP_REMOVED,
      },
      data: {},
    },
  },
});

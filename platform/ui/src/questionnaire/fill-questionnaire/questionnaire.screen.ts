import {
  AbandonUcDef,
  AnswerUcDef,
  DeclineInviteUcDef,
  GetRespondentViewUcDef,
  QuestionnaireErrors,
  StartByInviteUcDef,
} from '@u7-scl/domain/questionnaire/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { QuestionnaireData } from '../shared/questionnaire-data';
import {
  EXPERIENCE_OPTIONS,
  LONG_OPTIONS,
  LONG_QUESTION_TEXT,
  QuestionnaireExamples,
  SCALE_OPTIONS,
  TOPIC_OPTIONS,
} from '../shared/questionnaire-examples';

const inProgress = {
  kind: 'standard',
  status: 'in_progress',
} as const;

/**
 * «Анкета»: одно состояние выбирают данные, а не отдельные экраны —
 * приглашение (Лайкерт или параметр `intro`), вопрос трёх видов, итог,
 * закрыта. Отметки множественного вопроса копятся в адресе (`picked`),
 * ответ уходит одним вызовом «След.»; «Начать анкету» и отметка не растят
 * путь беседы — это тот же экран с другим адресом.
 */
export const QuestionnaireScreenDef = ScreenDef.define({
  name: 'questionnaire',
  label: 'Анкета',
  description:
    'Анкета респондента: приглашение, вопросы по одному, итог и закрытая анкета.',
  hint: 'Отвечай на вопросы по одному — когда анкета закончится, желание закрепится',
  params: v.strictObject({
    questionnaireId: F.uuid('анкеты'),
    intro: v.optional(
      v.pipe(
        v.boolean(),
        v.description(
          'Показать приглашение стандартной анкеты перед первым вопросом',
        ),
      ),
    ),
    picked: v.optional(
      F.sensitive(
        v.pipe(
          v.array(v.string()),
          v.description('Коды отмеченных вариантов множественного вопроса'),
        ),
      ),
    ),
  }),
  reads: [GetRespondentViewUcDef],
  data: QuestionnaireData,
  actions: {
    begin: {
      label: '▶️ Начать анкету',
      description: 'Открывает первый вопрос анкеты вместо приглашения.',
      hint: 'Открыть первый вопрос',
      to: (): readonly AnyScreenDef[] => [QuestionnaireScreenDef],
    },
    reconsider: {
      label: '🙅 Я передумал',
      description:
        'Закрывает анкету до первого вопроса: желание не записывается.',
      hint: 'Отказаться от анкеты: желание не запишется',
      uc: AbandonUcDef,
      confirm: {
        label: 'Передумать?',
        description: 'Желание пройти курс не запишется.',
      },
    },
    accept: {
      label: '▶️ Начать',
      description: 'Принимает приглашение и открывает первый вопрос.',
      hint: 'Принять приглашение и открыть первый вопрос',
      uc: StartByInviteUcDef,
    },
    decline: {
      label: '⏭️ Пропустить',
      description: 'Отказывается от приглашения: анкета закрывается.',
      hint: 'Отказаться от приглашения',
      uc: DeclineInviteUcDef,
      confirm: {
        label: 'Пропустить анкету?',
        description: 'Анкета закроется.',
      },
    },
    pick: {
      label: 'Выбрать ответ',
      description: 'Записывает выбранный вариант как ответ на текущий вопрос.',
      hint: 'Нажми на подходящий вариант — ответ запишется сразу',
      uc: AnswerUcDef,
      input: v.object({
        code: v.pipe(
          v.string(),
          v.nonEmpty(),
          v.description('Код выбранного варианта'),
        ),
      }),
      row: { list: 'question.options', key: 'code', label: 'label' },
    },
    mark: {
      label: 'Отметить вариант',
      description:
        'Добавляет вариант к отмеченным или снимает отметку; ответ не записывается.',
      hint: 'Отметь подходящие варианты; повторное нажатие снимает отметку',
      input: v.object({
        code: v.pipe(
          v.string(),
          v.nonEmpty(),
          v.description('Код отмечаемого варианта'),
        ),
      }),
      row: { list: 'marks', key: 'code', label: 'label' },
      to: (): readonly AnyScreenDef[] => [QuestionnaireScreenDef],
    },
    write: {
      label: '✍️ Ответить',
      description: 'Записывает текст как ответ на текущий вопрос.',
      hint: 'Просто отправь ответ сообщением',
      uc: AnswerUcDef,
      // Своя схема входа без `F.sensitive`: маска oplog — на входе UC `answer`.
      input: v.object({
        text: v.pipe(v.string(), v.description('Текст ответа')),
      }),
    },
    abandon: {
      label: '⏹ Прервать анкету',
      description: 'Прерывает анкету: желание пройти курс не закрепится.',
      hint: 'Прервать анкету: желание не закрепится',
      uc: AbandonUcDef,
      confirm: {
        label: 'Прервать анкету?',
        description: 'Желание пройти курс не закрепится.',
      },
    },
    next: {
      label: 'След. ▶️',
      description:
        'Записывает отмеченные варианты и открывает следующий вопрос.',
      hint: 'Записать отмеченное и открыть следующий вопрос',
      uc: AnswerUcDef,
    },
    finish: {
      label: '🎓 К курсу',
      description: 'Закрывает итог анкеты и возвращает к курсу.',
      hint: 'Вернуться к курсу',
    },
    leave: {
      label: '↩️ Закрыть',
      description: 'Закрывает сообщение о закрытой анкете.',
      hint: 'Выйти из закрытой анкеты',
    },
  },
  primary: 'write',
  catches: [
    QuestionnaireErrors.QUESTION_NOT_CURRENT,
    QuestionnaireErrors.NOT_IN_PROGRESS,
    QuestionnaireErrors.NOT_ACTIVE,
    QuestionnaireErrors.NOT_INVITED,
    { error: QuestionnaireErrors.INVALID_ANSWER, field: 'text' },
  ],
  exits: {
    completed: {
      label: '✅ Анкета пройдена',
      description: 'Желание пройти курс закреплено.',
    },
    reconsidered: {
      label: '🙅 Анкета закрыта',
      description: 'Захочешь — нажми «Хочу» в карточке курса снова.',
    },
    abandoned: {
      label: '⏹ Анкета прервана',
      description: 'Начать заново можно в карточке курса.',
    },
    skipped: {
      label: '⏭️ Анкета пропущена',
      description: 'Приглашение закрыто.',
    },
  },
  examples: {
    intro: {
      label: 'Приглашение',
      description:
        'Стандартная анкета: текст приглашения перед первым вопросом.',
      params: QuestionnaireExamples.params({ intro: true }),
      data: {
        ...inProgress,
        intro: true,
        inviteText: 'Ответь на несколько вопросов — это займёт пару минут.',
        question: QuestionnaireExamples.question(
          'single',
          'Какой у тебя опыт?',
          EXPERIENCE_OPTIONS,
        ),
      },
    },
    single: {
      label: 'Одиночный выбор',
      description: 'Вопрос с одним вариантом ответа: нажатие записывает ответ.',
      params: QuestionnaireExamples.params(),
      data: {
        ...inProgress,
        question: QuestionnaireExamples.question(
          'single',
          'Какой у тебя опыт?',
          EXPERIENCE_OPTIONS,
        ),
      },
    },
    multiple: {
      label: 'Множественный выбор',
      description: 'Вопрос с несколькими вариантами: отметок ещё нет.',
      params: QuestionnaireExamples.params(),
      data: {
        ...inProgress,
        question: QuestionnaireExamples.question(
          'multiple',
          'Что тебе интересно?',
          TOPIC_OPTIONS,
          {
            index: 2,
            total: 3,
          },
        ),
        marks: QuestionnaireExamples.marks([]),
      },
    },
    multipleMarked: {
      label: 'Множественный выбор, есть отметки',
      description: 'Два варианта отмечены: «След.» записывает их ответом.',
      params: QuestionnaireExamples.params({ picked: ['fe', 'ops'] }),
      data: {
        ...inProgress,
        question: QuestionnaireExamples.question(
          'multiple',
          'Что тебе интересно?',
          TOPIC_OPTIONS,
          {
            index: 2,
            total: 3,
          },
        ),
        marks: QuestionnaireExamples.marks(['fe', 'ops']),
      },
    },
    text: {
      label: 'Текстовый вопрос',
      description: 'Свободный ответ: человек отправляет текст сообщением.',
      params: QuestionnaireExamples.params(),
      data: {
        ...inProgress,
        question: QuestionnaireExamples.question(
          'text',
          'Расскажи о себе',
          [],
          {
            index: 3,
            total: 3,
          },
        ),
      },
    },
    scale: {
      label: 'Шкала Лайкерта',
      description: 'Вопрос Лайкерта: пять вариантов шкалы колонкой.',
      params: QuestionnaireExamples.params(),
      data: {
        kind: 'likert',
        status: 'in_progress',
        question: QuestionnaireExamples.question(
          'single',
          'Пишет код чисто',
          SCALE_OPTIONS,
          {
            index: 1,
            total: 4,
          },
        ),
      },
    },
    likertInvite: {
      label: 'Приглашение Лайкерта',
      description:
        'Анкета Лайкерта ждёт ответа на приглашение: «Начать» или «Пропустить».',
      params: QuestionnaireExamples.params(),
      data: {
        kind: 'likert',
        status: 'invited',
        inviteText: 'Оцени работу коллеги, пожалуйста.',
        whyText: 'Это помогает ему расти.',
      },
    },
    completed: {
      label: 'Итог',
      description: 'Анкета завершена: текст завершения и возврат к курсу.',
      params: QuestionnaireExamples.params(),
      data: {
        kind: 'standard',
        status: 'completed',
        completionText: 'Спасибо, что ответил!',
      },
    },
    abandoned: {
      label: 'Закрыта',
      description: 'Анкета прервана: человеком или по простою.',
      params: QuestionnaireExamples.params(),
      data: { kind: 'standard', status: 'abandoned' },
    },
    longQuestion: {
      label: 'Длинный вопрос',
      description:
        'Длинный текст вопроса и восемь длинных вариантов: проверка лимитов сообщения.',
      params: QuestionnaireExamples.params(),
      data: {
        ...inProgress,
        question: QuestionnaireExamples.question(
          'single',
          LONG_QUESTION_TEXT,
          LONG_OPTIONS,
        ),
      },
    },
  },
});

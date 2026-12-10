import {
  GetRespondentViewUcDef,
  type RespondentView,
} from '@u7-scl/domain/questionnaire/contract';
import { QuestionnaireScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  type ParamsOf,
  ScreenCode,
} from 'dmg-ui';
import { OptionLine } from '../shared/option-line';
import { PickedMarks } from '../shared/picked-marks';

type Screen = typeof QuestionnaireScreenDef;
type Data = DataOf<Screen>;
type Params = ParamsOf<Screen>;

/**
 * Код экрана «Анкета»: один `getRespondentView` на открытие, состояние
 * выбирают статус анкеты, параметр `intro` и вид вопроса — доступны только
 * действия своего состояния. Ответ уходит с кодом вопроса из данных, а не из
 * адреса: устаревшая кнопка упирается в `QUESTION_NOT_CURRENT`, экран
 * перечитывается. Отметки множественного вопроса копятся в параметре `picked`
 * без вызова UC: нет ключа — «не правили» (действует прежний ответ), пустой
 * массив — «сняли все». Повтор нажатия отсекает ревизия экрана.
 */
export class QuestionnaireScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    begin: { done: ({ params }) => this.opened(params) },
    reconsider: {
      command: ({ params }) => ({ questionnaireId: params.questionnaireId }),
      done: () => QuestionnaireScreenDef.exits.reconsidered.with(),
      caught: ({ params }) => QuestionnaireScreenDef.at(params),
    },
    accept: {
      command: ({ params }) => ({ questionnaireId: params.questionnaireId }),
      done: ({ params }) => QuestionnaireScreenDef.at(params),
      caught: ({ params }) => QuestionnaireScreenDef.at(params),
    },
    decline: {
      command: ({ params }) => ({ questionnaireId: params.questionnaireId }),
      done: () => QuestionnaireScreenDef.exits.skipped.with(),
      caught: ({ params }) => QuestionnaireScreenDef.at(params),
    },
    pick: {
      command: ({ params, data, input }) => ({
        questionnaireId: params.questionnaireId,
        questionCode: this.question(data).code,
        answer: input.code,
      }),
      done: ({ params }) => QuestionnaireScreenDef.at(params),
      caught: ({ params }) => QuestionnaireScreenDef.at(params),
    },
    mark: {
      done: ({ params, data, input }) => {
        const question = this.question(data);
        const picked = PickedMarks.toggle(
          question.options,
          params.picked ?? question.answer?.codes ?? [],
          input.code,
        );
        return QuestionnaireScreenDef.at({
          questionnaireId: params.questionnaireId,
          picked,
        });
      },
    },
    next: {
      command: ({ params, data }) => ({
        questionnaireId: params.questionnaireId,
        questionCode: this.question(data).code,
        answer: params.picked ?? [],
      }),
      done: ({ params }) => this.opened(params),
      caught: ({ params }) => this.opened(params),
    },
    write: {
      command: ({ params, data, input }) => ({
        questionnaireId: params.questionnaireId,
        questionCode: this.question(data).code,
        answer: input.text,
      }),
      done: ({ params }) => QuestionnaireScreenDef.at(params),
      caught: ({ params }) => QuestionnaireScreenDef.at(params),
    },
    prev: {
      command: ({ params, data }) => ({
        questionnaireId: params.questionnaireId,
        questionCode: this.question(data).code,
      }),
      done: ({ params }) => this.opened(params),
      caught: ({ params }) => this.opened(params),
    },
    keep: {
      command: ({ params, data }) => ({
        questionnaireId: params.questionnaireId,
        questionCode: this.question(data).code,
      }),
      done: ({ params }) => this.opened(params),
      caught: ({ params }) => this.opened(params),
    },
    skip: {
      command: ({ params, data }) => ({
        questionnaireId: params.questionnaireId,
        questionCode: this.question(data).code,
      }),
      done: ({ params }) => this.opened(params),
      caught: ({ params }) => this.opened(params),
    },
    abandon: {
      command: ({ params }) => ({ questionnaireId: params.questionnaireId }),
      done: () => QuestionnaireScreenDef.exits.abandoned.with(),
      caught: ({ params }) => QuestionnaireScreenDef.at(params),
    },
    finish: { done: () => QuestionnaireScreenDef.exits.completed.with() },
    leave: { done: () => QuestionnaireScreenDef.exits.abandoned.with() },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    begin: ({ params, data }) => this.when(this.intro(params, data)),
    reconsider: ({ params, data }) => this.when(this.intro(params, data)),
    accept: ({ data }) => this.when(data.status === 'invited'),
    decline: ({ data }) => this.when(data.status === 'invited'),
    pick: ({ params, data }) =>
      this.when(this.asks(params, data, 'single') && !this.clarifying(data)),
    mark: ({ params, data }) =>
      this.when(this.asks(params, data, 'multiple') && !this.clarifying(data)),
    prev: ({ params, data }) =>
      this.when(
        this.inQuestion(params, data) && data.question?.hasPrevious === true,
      ),
    next: ({ params, data }) =>
      this.when(
        this.asks(params, data, 'multiple') &&
          !this.clarifying(data) &&
          params.picked !== undefined &&
          params.picked.length > 0 &&
          !PickedMarks.same(params.picked, data.question?.answer?.codes ?? []),
      ),
    keep: ({ params, data }) =>
      this.when(
        this.inQuestion(params, data) &&
          !this.clarifying(data) &&
          data.question?.answer !== undefined &&
          (params.picked === undefined ||
            PickedMarks.same(params.picked, data.question.answer.codes)),
      ),
    skip: ({ params, data }) =>
      this.when(this.inQuestion(params, data) && this.clarifying(data)),
    write: ({ params, data }) =>
      this.when(
        this.inQuestion(params, data) &&
          (this.clarifying(data) || data.question?.kind === 'text'),
      ),
    abandon: ({ params, data }) =>
      this.when(data.status === 'in_progress' && params.intro !== true),
    finish: ({ data }) => this.when(data.status === 'completed'),
    leave: ({ data }) => this.when(data.status === 'abandoned'),
  };

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<Data, DomainError>> {
    const result = await read(GetRespondentViewUcDef, {
      questionnaireId: params.questionnaireId,
    });
    if (!result.ok) return result;
    return ok(this.dataOf(result.value, params));
  }

  /**
   * Данные экрана из вида анкеты: предупреждение отмены не берётся; строки
   * вариантов с отметкой — `picks` у одиночного, `marks` у множественного.
   */
  private dataOf(view: RespondentView, params: Params): Data {
    const { question } = view;
    const chosen = this.chosenOf(question, params) ?? [];
    const answer = question?.answer;
    const rows = question?.options.map(({ code, label, withText }) => {
      const picked = chosen.includes(code);
      const clarified =
        picked && withText === true && answer?.codes.includes(code) === true
          ? answer.text
          : undefined;
      return {
        code,
        label,
        line: OptionLine.of(label, clarified),
        chosen: picked,
      };
    });
    return {
      kind: view.kind,
      status: view.status,
      ...(params.intro === true ? { intro: true } : {}),
      ...(view.inviteText === undefined ? {} : { inviteText: view.inviteText }),
      ...(view.whyText === undefined ? {} : { whyText: view.whyText }),
      ...(view.completionText === undefined
        ? {}
        : { completionText: view.completionText }),
      ...(question === undefined ? {} : { question }),
      ...(question?.kind === 'single' ? { picks: rows ?? [] } : {}),
      ...(question?.kind === 'multiple' ? { marks: rows ?? [] } : {}),
    };
  }

  /** Отмеченные коды: у одиночного — прежний ответ, у множественного — отметки адреса, а без них прежний ответ; на шаге уточнения — записанный ответ. */
  private chosenOf(
    question: RespondentView['question'],
    params: Params,
  ): string[] | undefined {
    if (question === undefined || question.kind === 'text') return undefined;
    const recorded = question.answer?.codes;
    if (question.kind === 'single' || question.clarifying === true)
      return recorded;
    return params.picked ?? recorded;
  }

  /** Тот же экран без `intro` и без отметок: «Вопрос» вместо приглашения или следующий вопрос. */
  private opened(params: Params) {
    return QuestionnaireScreenDef.at({
      questionnaireId: params.questionnaireId,
    });
  }

  /** Текущий вопрос: доступность действий с вопросом уже гарантирует, что он есть. */
  private question(data: Data) {
    if (data.question === undefined)
      throw new Error('questionnaire без вопроса');
    return data.question;
  }

  /** Приглашение стандартной анкеты: в работе, и адрес просит приглашение. */
  private intro(params: Params, data: Data): boolean {
    return data.status === 'in_progress' && params.intro === true;
  }

  /** Анкета в работе, не приглашение, вопрос есть. */
  private inQuestion(params: Params, data: Data): boolean {
    return (
      data.status === 'in_progress' &&
      params.intro !== true &&
      data.question !== undefined
    );
  }

  /** Анкета в работе, не приглашение, вопрос этого вида. */
  private asks(
    params: Params,
    data: Data,
    kind: 'single' | 'multiple' | 'text',
  ): boolean {
    return this.inQuestion(params, data) && data.question?.kind === kind;
  }

  /** Шаг уточнения: выбор записан, ждётся текст. */
  private clarifying(data: Data): boolean {
    return data.question?.clarifying === true;
  }

  private when(shown: boolean) {
    return shown ? Availability.yes() : Availability.hidden();
  }
}

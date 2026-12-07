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
import { PickedMarks } from '../shared/picked-marks';

type Screen = typeof QuestionnaireScreenDef;
type Data = DataOf<Screen>;
type Params = ParamsOf<Screen>;

/** Заметка отключённого «След.»: отметок ещё нет. */
const NOTHING_MARKED = 'Отметь хотя бы один вариант';

/**
 * Код экрана «Анкета»: один `getRespondentView` на открытие, состояние
 * выбирают статус анкеты, параметр `intro` и вид вопроса — доступны только
 * действия своего состояния. Ответ уходит с кодом вопроса из данных, а не из
 * адреса: устаревшая кнопка упирается в `QUESTION_NOT_CURRENT`, экран
 * перечитывается. Отметки множественного вопроса копятся в параметре `picked`
 * без вызова UC; повтор нажатия отсекает ревизия экрана.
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
        const picked = PickedMarks.toggle(
          this.question(data).options,
          params.picked ?? [],
          input.code,
        );
        return QuestionnaireScreenDef.at({
          questionnaireId: params.questionnaireId,
          ...(picked.length === 0 ? {} : { picked }),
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
    pick: ({ params, data }) => this.when(this.asks(params, data, 'single')),
    mark: ({ params, data }) => this.when(this.asks(params, data, 'multiple')),
    next: ({ params, data }) => {
      if (!this.asks(params, data, 'multiple')) return Availability.hidden();
      return Availability.when(
        (params.picked ?? []).length > 0,
        NOTHING_MARKED,
      );
    },
    write: ({ params, data }) => this.when(this.asks(params, data, 'text')),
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

  /** Данные экрана из вида анкеты: предупреждение отмены не берётся, строки отметок — только у множественного вопроса. */
  private dataOf(view: RespondentView, params: Params): Data {
    const { question } = view;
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
      ...(question?.kind === 'multiple'
        ? { marks: PickedMarks.rows(question.options, params.picked ?? []) }
        : {}),
    };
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

  /** Анкета в работе, не приглашение, вопрос этого вида. */
  private asks(
    params: Params,
    data: Data,
    kind: 'single' | 'multiple' | 'text',
  ): boolean {
    return (
      data.status === 'in_progress' &&
      params.intro !== true &&
      data.question?.kind === kind
    );
  }

  private when(shown: boolean) {
    return shown ? Availability.yes() : Availability.hidden();
  }
}

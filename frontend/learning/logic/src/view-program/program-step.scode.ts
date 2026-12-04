import type { StepView } from '@u7-scl/domain/course/contract';
import { GetStreamStepUcDef } from '@u7-scl/domain/stream/contract';
import { CardGuard, Visible } from '@u7-scl/fe-app';
import type { ProgramPlaceData } from '@u7-scl/ui';
import { ProgramStepScreenDef, StreamProgramScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { LearningSubject } from '../shared/learning-subject';
import { ProgramSource } from '../shared/program-source';
import { ProgramTitle } from '../shared/program-title';
import type { ProgramTree } from '../shared/program-tree';

type Step = typeof ProgramStepScreenDef;
type StepData = DataOf<Step>;
type StepCard = NonNullable<StepData['step']>;
type StepPlace = StepCard['place'];
type StepBody = StepCard['body'];

/** Предел названия предка в крошках: длиннее — обрезано по слову. */
const MAX_CRUMB_LENGTH = 34;

/**
 * Код карточки шага: крошки до урока, место шага в уроке и тело. Шаг ищется в
 * снимке потока до чтения тела: гостю и шагу не из снимка данных нет вовсе
 * («⚠️ Шаг не найден или недоступен»). Студенту закрытый деревом шаг тоже
 * данных не даёт — тело читает `getStreamStep`, а листание не ведёт на
 * закрытый сосед; статусы экран не пересчитывает (DOM-18).
 *
 * @see ./program-step.scode.test.ts
 */
export class ProgramStepScreenCode extends ScreenCode<Step, LearningSubject> {
  override readonly actions: Partial<ActionSteps<Step, LearningSubject>> = {
    prev: {
      done: ({ params, data }) =>
        ProgramStepScreenDef.at({
          streamId: params.streamId,
          projectId: params.projectId,
          lessonId: params.lessonId,
          stepId: CardGuard.neighbor(
            ProgramStepScreenCode.card(data).place.prevId,
            'programStep',
          ),
        }),
    },
    next: {
      done: ({ params, data }) =>
        ProgramStepScreenDef.at({
          streamId: params.streamId,
          projectId: params.projectId,
          lessonId: params.lessonId,
          stepId: CardGuard.neighbor(
            ProgramStepScreenCode.card(data).place.nextId,
            'programStep',
          ),
        }),
    },
    toProgram: {
      done: ({ params }) =>
        StreamProgramScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Step, LearningSubject>
  > = {
    prev: ({ data }) => Visible.when(data.step?.place.prevId !== undefined),
    next: ({ data }) => Visible.when(data.step?.place.nextId !== undefined),
    toProgram: ({ data }) => Visible.when(data.step === undefined),
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Step, LearningSubject>): Promise<
    Result<StepData, DomainError>
  > {
    const source = await ProgramSource.read(
      read,
      context.subject?.uuid,
      params.streamId,
    );
    if (!source.ok) return source;
    const at = source.value.step(
      params.projectId,
      params.lessonId,
      params.stepId,
    );
    if (at === undefined || source.value.audience === 'guest') return ok({});
    const place =
      source.value.audience === 'student'
        ? ProgramStepScreenCode.openPlace(
            CardGuard.required(
              source.value.tree,
              'programStep',
              'уровня программы',
            ),
            params,
            at.place,
          )
        : at.place;
    if (place === undefined) return ok({});
    const step = await read(GetStreamStepUcDef, {
      streamId: params.streamId,
      stepId: params.stepId,
    });
    if (!step.ok) return step;
    return ok({
      step: {
        crumbs: [
          {
            level: 'project',
            title: ProgramStepScreenCode.crumb(at.project.projectTitle),
            position: at.projectPlace.position,
          },
          {
            level: 'lesson',
            title: ProgramStepScreenCode.crumb(at.lesson.lessonTitle),
            position: at.lessonPlace.position,
          },
        ],
        title: ProgramTitle.clean(step.value.description),
        place,
        body: ProgramStepScreenCode.body(step.value),
      },
    });
  }

  /** Место шага для студента; `undefined` — шаг закрыт деревом. */
  private static openPlace(
    tree: ProgramTree,
    params: {
      readonly projectId: string;
      readonly lessonId: string;
      readonly stepId: string;
    },
    place: ProgramPlaceData,
  ): StepPlace | undefined {
    const node = tree.step(params.projectId, params.lessonId, params.stepId);
    if (node === undefined || node.status === 'locked') return undefined;
    const next =
      place.nextId === undefined
        ? undefined
        : tree.step(params.projectId, params.lessonId, place.nextId);
    return {
      position: place.position,
      ...(place.prevId === undefined ? {} : { prevId: place.prevId }),
      ...(next === undefined || next.status === 'locked'
        ? {}
        : { nextId: next.stepId }),
    };
  }

  /** Название предка в крошке: очищено и подогнано до 34 знаков. */
  private static crumb(title: string): string {
    return ProgramTitle.fit(ProgramTitle.clean(title), MAX_CRUMB_LENGTH);
  }

  /** Тело шага: текст как есть, код с языком, файл — только именем. */
  private static body(step: StepView): StepBody {
    switch (step.kind) {
      case 'text':
        return { kind: 'text', text: step.content ?? '' };
      case 'code':
        return {
          kind: 'code',
          code: step.code,
          ...(step.language === undefined ? {} : { language: step.language }),
        };
      case 'file':
        return { kind: 'file', fileName: step.file.name };
    }
  }

  private static card(data: StepData): StepCard {
    return CardGuard.required(data.step, 'programStep', 'уровня программы');
  }
}

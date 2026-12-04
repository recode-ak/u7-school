import { CardGuard, Visible } from '@u7-scl/fe-app';
import {
  ProgramStepScreenDef,
  type StepDoneScreenDef,
  StreamProgramScreenDef,
} from '@u7-scl/ui';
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

type Done = typeof StepDoneScreenDef;
type DoneData = DataOf<Done>;

/**
 * Код экрана «шаг завершён» (Р3-5): уровень завершения и адрес пришли в
 * параметрах, остальное экран считает заново. Уровень проверяется по снимку
 * потока: урока или проекта нет — данных нет (адрес устарел), а не ошибка;
 * прогресс — из дерева (DOM-18), поэтому старая ссылка открывается так же, как
 * свежая, а `next` — текущий шаг дерева. `next` есть только у живой записи
 * (Р3-2): ушедшему студенту итог виден, а идти ему некуда.
 *
 * @see ./step-done.scode.test.ts
 */
export class StepDoneScreenCode extends ScreenCode<Done, LearningSubject> {
  override readonly actions: Partial<ActionSteps<Done, LearningSubject>> = {
    nextLesson: {
      done: ({ params, data }) =>
        StepDoneScreenCode.toNext(params.streamId, data),
    },
    nextProject: {
      done: ({ params, data }) =>
        StepDoneScreenCode.toNext(params.streamId, data),
    },
    toProgram: {
      done: ({ params }) =>
        StreamProgramScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Done, LearningSubject>
  > = {
    nextLesson: ({ data }) =>
      Visible.when(
        data.done?.next !== undefined && data.done.level === 'lesson',
      ),
    nextProject: ({ data }) =>
      Visible.when(
        data.done?.next !== undefined && data.done.level === 'project',
      ),
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Done, LearningSubject>): Promise<
    Result<DoneData, DomainError>
  > {
    const source = await ProgramSource.read(
      read,
      context.subject?.uuid,
      params.streamId,
    );
    if (!source.ok) return source;
    if (source.value.audience !== 'student') return ok({});
    const tree = CardGuard.required(
      source.value.tree,
      'stepDone',
      'дерева прогресса',
    );
    const module = CardGuard.required(
      source.value.module,
      'stepDone',
      'прогресса модуля',
    );
    const next = source.value.currentStep();
    switch (params.level) {
      case 'lesson': {
        const lesson = source.value.lesson(params.projectId, params.lessonId);
        if (lesson === undefined) return ok({});
        if (
          tree.lesson(params.projectId, params.lessonId)?.status !== 'completed'
        ) {
          return ok({ stale: true });
        }
        return ok({
          done: {
            level: 'lesson',
            title: ProgramTitle.clean(lesson.lesson.lessonTitle),
            module,
            project: CardGuard.required(
              tree.projectSteps(params.projectId),
              'stepDone',
              'прогресса проекта',
            ),
            ...(next === undefined ? {} : { next }),
          },
        });
      }
      case 'project': {
        const project = source.value.project(params.projectId);
        if (project === undefined) return ok({});
        if (tree.project(params.projectId)?.status !== 'completed') {
          return ok({ stale: true });
        }
        return ok({
          done: {
            level: 'project',
            title: ProgramTitle.clean(project.project.projectTitle),
            module,
            ...(next === undefined ? {} : { next }),
          },
        });
      }
      case 'program':
        if (tree.current() !== undefined) return ok({ stale: true });
        return ok({ done: { level: 'program', module } });
    }
  }

  /** Переход «Начать следующий…»: текущий шаг дерева — он же `next` данных. */
  private static toNext(streamId: string, data: DoneData) {
    const next = CardGuard.required(
      data.done?.next,
      'stepDone',
      'следующего шага',
    );
    return ProgramStepScreenDef.at({
      streamId,
      projectId: next.projectId,
      lessonId: next.lessonId,
      stepId: next.stepId,
    });
  }
}

import { CardGuard, CountedNoun, Visible } from '@u7-scl/fe-app';
import {
  ProgramProjectScreenDef,
  ProgramStepScreenDef,
  StreamCardScreenDef,
  type StreamProgramScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { LearningSubject } from './learning-subject';
import { ProgramSource } from './program-source';
import { ProgramTitle } from './program-title';

type Program = typeof StreamProgramScreenDef;
type ProgramData = DataOf<Program>;
type ProgramRow = ProgramData['projects'][number];

/**
 * Код корня программы (D-72): проекты снимка потока по порядку и переход в
 * проект. Аудитория — из `ProgramSource` (DOM-18): ментору и гостю строки идут
 * с числом уроков, студенту — со статусом дерева прогресса и пройденными
 * уроками из общего числа; статусы экран не пересчитывает. Живой записи —
 * ещё «К текущему шагу»: адрес целиком из дерева, а не из снимка.
 *
 * @see ./stream-program.scode.test.ts
 */
export class StreamProgramScreenCode extends ScreenCode<
  Program,
  LearningSubject
> {
  override readonly actions: Partial<ActionSteps<Program, LearningSubject>> = {
    openProject: {
      done: ({ params, input }) =>
        ProgramProjectScreenDef.at({
          streamId: params.streamId,
          projectId: input.projectId,
        }),
    },
    toCurrent: {
      done: ({ params, data }) => {
        const current = CardGuard.required(
          data.currentStep,
          'streamProgram',
          'текущего шага',
        );
        return ProgramStepScreenDef.at({
          streamId: params.streamId,
          projectId: current.projectId,
          lessonId: current.lessonId,
          stepId: current.stepId,
        });
      },
    },
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Program, LearningSubject>
  > = {
    toCurrent: ({ data }) => Visible.when(data.currentStep !== undefined),
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Program, LearningSubject>): Promise<
    Result<ProgramData, DomainError>
  > {
    const source = await ProgramSource.read(
      read,
      context.subject?.uuid,
      params.streamId,
    );
    if (!source.ok) return source;
    const currentStep = source.value.currentStep();
    return ok({
      projects: StreamProgramScreenCode.rows(source.value),
      ...(currentStep === undefined ? {} : { currentStep }),
    });
  }

  /** Строки проектов: число уроков у ментора и гостя, прогресс у студента. */
  private static rows(source: ProgramSource): ProgramRow[] {
    const tree =
      source.audience === 'student'
        ? CardGuard.required(source.tree, 'streamProgram', 'уровня программы')
        : undefined;
    return source.snapshot.map((project, index) => {
      const title = ProgramTitle.clean(project.projectTitle);
      if (tree === undefined) {
        return {
          projectId: project.projectId,
          title,
          label: ProgramTitle.numbered(index + 1, project.projectTitle),
          meta: `(${CountedNoun.LESSONS.text(project.lessons.length)})`,
        };
      }
      const node = tree.project(project.projectId);
      if (node === undefined) {
        return {
          projectId: project.projectId,
          title,
          label: ProgramTitle.numbered(index + 1, project.projectTitle),
        };
      }
      return {
        projectId: project.projectId,
        title,
        label: ProgramTitle.numbered(
          index + 1,
          project.projectTitle,
          ` (${node.completedLessons}/${node.totalLessons})`,
        ),
        status: node.status,
        ...(source.stopped(node.status) ? { stopped: true } : {}),
      };
    });
  }
}

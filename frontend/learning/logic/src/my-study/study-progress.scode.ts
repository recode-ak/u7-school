import { CardGuard, Visible } from '@u7-scl/fe-app';
import {
  StreamCardScreenDef,
  StreamProgramScreenDef,
  StudyHubScreenDef,
  StudyProgressScreenDef,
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

type Progress = typeof StudyProgressScreenDef;
type ProgressData = DataOf<Progress>;

/**
 * Код экрана «Мой прогресс» (S06): прогресс студента по потоку. Аудитория —
 * `ProgramSource`: своя запись любого статуса видит прогресс, ментору и
 * гостю данных нет. Числа переносит домен, экран чистит названия проекта и
 * урока; проценты и подписи категорий считает вид. Снимок потока не прочитан —
 * `ProgramSource` отказывает «поток не найден».
 *
 * @see ./study-progress.scode.test.ts
 */
export class StudyProgressScreenCode extends ScreenCode<
  Progress,
  LearningSubject
> {
  override readonly actions: Partial<ActionSteps<Progress, LearningSubject>> = {
    toStudy: {
      done: ({ params }) => StudyHubScreenDef.at({ streamId: params.streamId }),
    },
    toProgram: {
      done: ({ params }) =>
        StreamProgramScreenDef.at({ streamId: params.streamId }),
    },
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
    mainMenu: { done: () => StudyProgressScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<
    AvailabilityFns<Progress, LearningSubject>
  > = {
    toStudy: ({ data }) => Visible.when(data.progress !== undefined),
    toProgram: ({ data }) => Visible.when(data.progress !== undefined),
    toStream: ({ data }) => Visible.when(data.progress !== undefined),
    mainMenu: ({ data }) => Visible.when(data.progress !== undefined),
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Progress, LearningSubject>): Promise<
    Result<ProgressData, DomainError>
  > {
    const source = await ProgramSource.read(
      read,
      context.subject?.uuid,
      params.streamId,
    );
    if (!source.ok) return source;
    const program = source.value;
    if (program.audience !== 'student') return ok({});
    const module = CardGuard.required(
      program.module,
      'studyProgress',
      'прогресса модуля',
    );
    const projects = CardGuard.required(
      program.projects,
      'studyProgress',
      'прогресса проектов',
    );
    const card = CardGuard.required(
      program.card,
      'studyProgress',
      'карточки прогресса',
    );
    const student = CardGuard.required(
      program.student,
      'studyProgress',
      'записи студента',
    );
    const project = card.currentProject;
    return ok({
      progress: {
        title: program.title,
        module,
        projects,
        ...(project === undefined
          ? {}
          : {
              currentProject: {
                title: ProgramTitle.clean(project.title),
                completed: project.progress.completed,
                total: project.progress.total,
              },
            }),
        ...(card.currentLesson === undefined
          ? {}
          : {
              currentLesson: {
                title: ProgramTitle.clean(card.currentLesson.title),
              },
            }),
        ...(card.medianTimeMinutes === null
          ? {}
          : { medianMinutes: card.medianTimeMinutes }),
        categories: card.timeCategories,
        enrolledAt: student.enrolledAt,
        sessions: {
          count: card.sessions.count,
          unclosedPercent: card.sessions.unclosedPercent,
        },
      },
    });
  }
}

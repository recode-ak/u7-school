import { Visible } from '@u7-scl/fe-app';
import {
  StreamCardScreenDef,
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
import type { LearningSubject } from './learning-subject';
import { ProgramTitle } from './program-title';
import { ProgressSource } from './progress-source';
import { StudyRecordStates } from './study-record-states';
import { StudyStatus } from './study-status';

type Progress = typeof StudyProgressScreenDef;
type ProgressData = DataOf<Progress>;

/**
 * Код общего экрана прогресса студента (S06): адрес — запись студента,
 * поток берётся из её прогресса. Видят все; аудиторию и имя даёт
 * `ProgressSource`, состояние записи — `StudyRecordStates` (то же, что в
 * хабе). Числа переносит домен, экран чистит названия проекта и урока;
 * проценты и подписи категорий считает вид. «Итог» и «История шагов» — только
 * ментору потока, «Итог» не ставится выбывшему, «К учёбе» — только студенту.
 *
 * @see ./study-progress.scode.test.ts
 */
export class StudyProgressScreenCode extends ScreenCode<
  Progress,
  LearningSubject
> {
  override readonly actions: Partial<ActionSteps<Progress, LearningSubject>> = {
    toStudy: {
      done: ({ data }) => StudyHubScreenDef.at({ streamId: data.streamId }),
    },
    toStream: {
      done: ({ data }) => StreamCardScreenDef.at({ streamId: data.streamId }),
    },
    result: {
      done: ({ params }) =>
        StudyProgressScreenDef.exits.result.with({
          studentId: params.studentId,
        }),
    },
    history: {
      done: ({ params }) =>
        StudyProgressScreenDef.exits.history.with({
          studentId: params.studentId,
        }),
    },
    mainMenu: { done: () => StudyProgressScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<
    AvailabilityFns<Progress, LearningSubject>
  > = {
    toStudy: ({ data }) => Visible.when(data.audience === 'student'),
    result: ({ data }) =>
      Visible.when(data.audience === 'mentor' && data.student.state !== 'left'),
    history: ({ data }) => Visible.when(data.audience === 'mentor'),
  };

  override async load({
    params,
    read,
  }: LoadContext<Progress, LearningSubject>): Promise<
    Result<ProgressData, DomainError>
  > {
    const source = await ProgressSource.read(read, params.studentId);
    if (!source.ok) return source;
    const { audience, streamId, student, calc, title, name } = source.value;
    const card = calc.card;
    const state = StudyRecordStates.of(student, calc.awaitsOutcome);
    const project = card.currentProject;
    return ok({
      audience,
      streamId,
      student: {
        ...(name === undefined ? {} : { name }),
        state,
      },
      ...StudyStatus.of(state, card),
      progress: {
        title,
        module: { completed: calc.module.completed, total: calc.module.total },
        projects: {
          completed: calc.projects.completed,
          total: calc.projects.total,
        },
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

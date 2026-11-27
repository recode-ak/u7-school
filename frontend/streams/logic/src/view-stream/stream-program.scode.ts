import {
  ProgramProjectScreenDef,
  StreamCardScreenDef,
  type StreamProgramScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import { CardGuard } from '../shared/card-guard';
import { CountedNoun } from '../shared/counted-noun';
import { ProgramSource } from '../shared/program-source';
import { ProgramTitle } from '../shared/program-title';
import type { StreamsSubject } from '../shared/streams-subject';

type Program = typeof StreamProgramScreenDef;
type ProgramData = DataOf<Program>;
type ProgramRow = ProgramData['projects'][number];

/**
 * Код корня программы (D-72): проекты снимка потока по порядку и переход в
 * проект. Аудитория — из `ProgramSource` (DOM-18): ментору и гостю строки идут
 * с числом уроков, студенту — со статусом дерева прогресса и пройденными
 * уроками из общего числа; статусы экран не пересчитывает.
 *
 * @see ./stream-program.scode.test.ts
 */
export class StreamProgramScreenCode extends ScreenCode<
  Program,
  StreamsSubject
> {
  override readonly actions: Partial<ActionSteps<Program, StreamsSubject>> = {
    openProject: {
      done: ({ params, input }) =>
        ProgramProjectScreenDef.at({
          streamId: params.streamId,
          projectId: input.projectId,
        }),
    },
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Program, StreamsSubject>): Promise<
    Result<ProgramData, DomainError>
  > {
    const source = await ProgramSource.read(
      read,
      context.subject?.uuid,
      params.streamId,
    );
    if (!source.ok) return source;
    return ok({ projects: StreamProgramScreenCode.rows(source.value) });
  }

  /** Строки проектов: число уроков у ментора и гостя, прогресс у студента. */
  private static rows(source: ProgramSource): ProgramRow[] {
    const tree =
      source.audience === 'student'
        ? CardGuard.level(source.tree, 'streamProgram')
        : undefined;
    return source.snapshot.map((project, index) => {
      const title = ProgramTitle.clean(project.projectTitle);
      if (tree === undefined) {
        return {
          projectId: project.projectId,
          title,
          label: ProgramTitle.numbered(index + 1, project.projectTitle),
          meta: `(${CountedNoun.lessons(project.lessons.length)})`,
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
      };
    });
  }
}

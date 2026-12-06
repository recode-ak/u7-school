import {
  GetStreamUcDef,
  GetStudentInStreamUcDef,
} from '@u7-scl/domain/stream/contract';
import {
  StreamCardScreenDef,
  type StreamNextChosenScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { StreamsSubject } from '../shared/streams-subject';
import { NextChoiceReads } from './next-choice-reads';

type Chosen = typeof StreamNextChosenScreenDef;
type Choice = NonNullable<DataOf<Chosen>['choice']>;

/**
 * Код итога выбора «Что дальше?»: записанный выбор своей записи
 * (`GetStudentInStreamUcDef`) и что из него следует — следующий модуль курса
 * для «дальше», день удаления темы для «не решил». Без записанного выбора — только название потока.
 *
 * @see ./stream-next-chosen.scode.test.ts
 */
export class StreamNextChosenScreenCode extends ScreenCode<
  Chosen,
  StreamsSubject
> {
  override readonly actions: Partial<ActionSteps<Chosen, StreamsSubject>> = {
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
  };

  override async load({
    params,
    read,
  }: LoadContext<Chosen, StreamsSubject>): Promise<
    Result<DataOf<Chosen>, DomainError>
  > {
    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const own = await read(GetStudentInStreamUcDef, {
      streamId: params.streamId,
    });
    if (!own.ok) return own;
    const streamTitle = stream.value.title;
    const preference = own.value.student?.completionDetails?.nextPreference;
    if (preference === undefined) return ok({ streamTitle });

    const { topicRemovalDay } = stream.value;
    let choice: Choice = { preference };
    if (preference === 'undecided' && topicRemovalDay !== undefined) {
      choice = { preference, topicRemovalDay };
    } else if (preference === 'wants_next') {
      const next = await new NextChoiceReads(read).nextModule(
        stream.value.moduleId,
      );
      choice = { preference, ...next };
    }
    return ok({ streamTitle, choice });
  }
}

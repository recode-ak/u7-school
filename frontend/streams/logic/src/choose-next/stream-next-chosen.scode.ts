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
 * для «дальше», день удаления темы для «не решил», ссылка в группу для
 * «дальше» и «повторить». Без записанного выбора — только название потока.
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

    const reads = new NextChoiceReads(read);
    const { topicRemovalDay } = stream.value;
    let choice: Choice;
    if (preference === 'undecided') {
      choice = {
        preference,
        ...(topicRemovalDay === undefined ? {} : { topicRemovalDay }),
      };
    } else {
      const groupInviteUrl = await reads.inviteUrl();
      choice = {
        preference,
        ...(preference === 'wants_next'
          ? await reads.nextModule(stream.value.moduleId)
          : {}),
        ...(groupInviteUrl === undefined ? {} : { groupInviteUrl }),
      };
    }
    return ok({ streamTitle, choice });
  }
}

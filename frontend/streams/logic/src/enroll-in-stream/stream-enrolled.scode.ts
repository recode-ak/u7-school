import {
  GetActiveStudentUcDef,
  GetStreamUcDef,
} from '@u7-scl/domain/stream/contract';
import { StreamCardScreenDef, StreamEnrolledScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { StreamsSubject } from '../shared/streams-subject';

type Enrolled = typeof StreamEnrolledScreenDef;

/**
 * Код «Вы записаны»: адрес открывается по ссылке, из снимка беседы и руками у
 * любого, а `getStream` отдаёт ссылку на группу каждому читателю. Поэтому
 * название, дата и ссылка собираются только когда живая запись человека
 * принадлежит этому потоку; иначе данных нет — и ссылка не раскрыта.
 *
 * @see ./stream-enrolled.scode.test.ts
 */
export class StreamEnrolledScreenCode extends ScreenCode<
  Enrolled,
  StreamsSubject
> {
  override readonly actions: Partial<ActionSteps<Enrolled, StreamsSubject>> = {
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
    mainMenu: {
      done: () => StreamEnrolledScreenDef.exits.mainMenu.with(),
    },
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Enrolled, StreamsSubject>): Promise<
    Result<DataOf<Enrolled>, DomainError>
  > {
    const subject = context.subject;
    if (subject === undefined) throw new Error('streamEnrolled без субъекта');

    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const active = await read(GetActiveStudentUcDef, { userId: subject.uuid });
    const own =
      active.ok && active.value.student?.streamId === params.streamId
        ? active.value.student
        : undefined;
    if (own === undefined) return ok({});

    const groupInvite = stream.value.telegramGroupInvite;
    return ok({
      enrolled: {
        title: stream.value.title,
        startDate: stream.value.startDate,
        ...(groupInvite === undefined ? {} : { groupInvite }),
      },
    });
  }
}

import {
  GetActiveStudentUcDef,
  GetGroupInviteUcDef,
  GetStreamUcDef,
} from '@u7-scl/domain/stream/contract';
import { Visible } from '@u7-scl/fe-app';
import { StreamCardScreenDef, StreamEnrolledScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { StreamsSubject } from '../shared/streams-subject';

type Enrolled = typeof StreamEnrolledScreenDef;

/**
 * Код «Вы записаны»: адрес открывается по ссылке, из снимка беседы и руками у
 * любого. Поэтому название, дата и ссылка школы в группу студентов
 * (`getGroupInvite`: её отдают только при основании) собираются, только когда
 * живая запись человека принадлежит этому потоку; иначе данных нет.
 *
 * @see ./stream-enrolled.scode.test.ts
 */
export class StreamEnrolledScreenCode extends ScreenCode<
  Enrolled,
  StreamsSubject
> {
  override readonly actions: Partial<ActionSteps<Enrolled, StreamsSubject>> = {
    toStudy: {
      done: () => StreamEnrolledScreenDef.exits.study.with(),
    },
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
    mainMenu: {
      done: () => StreamEnrolledScreenDef.exits.mainMenu.with(),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Enrolled, StreamsSubject>
  > = {
    toStudy: ({ data }) => Visible.when(data.enrolled !== undefined),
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

    const invite = await read(GetGroupInviteUcDef, {});
    const groupInviteUrl = invite.ok ? invite.value.inviteUrl : undefined;
    return ok({
      enrolled: {
        title: stream.value.title,
        startDate: stream.value.startDate,
        ...(stream.value.venue === undefined
          ? {}
          : { venue: stream.value.venue }),
        ...(groupInviteUrl === undefined ? {} : { groupInviteUrl }),
      },
    });
  }
}

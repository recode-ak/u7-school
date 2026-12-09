import {
  GetStreamUcDef,
  ListEnrollmentRequestsUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { CardGuard, ProfilePerson, Visible } from '@u7-scl/fe-app';
import {
  EnrollmentRequestScreenDef,
  EnrollmentRequestsScreenDef,
  ProfileScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
  type Transition,
} from 'dmg-ui';

type Request = typeof EnrollmentRequestScreenDef;
type Params = { readonly streamId: string; readonly studentId: string };

/** Тот же адрес — экран остаётся и перечитывает заявку. */
const stay = ({ params }: { readonly params: Params }): Transition =>
  EnrollmentRequestScreenDef.at({
    streamId: params.streamId,
    studentId: params.studentId,
  });

/** После решения — список заявок этого потока. */
const backToList = ({ params }: { readonly params: Params }): Transition =>
  EnrollmentRequestsScreenDef.at({ streamId: params.streamId });

/**
 * Код экрана заявки в идущий поток: заявка — в списке `listEnrollmentRequests`
 * потока из адреса (есть — ждёт, нет — решена или адрес чужой), подавший —
 * `getUsersByIds`, название потока — `getStream`. Подавший идёт в данные
 * вместе с адресом сообщества: по ним вид строит связь с ним. Не-ментору
 * чтение заявок отказывает — экран закрыт отказом домена. У решённой заявки
 * подавшего и момента подачи нет, действия скрыты; «Профиль» открывает
 * профиль подавшего (его `uuid`, а не запись заявки) и скрыт, пока профиль
 * не прочитан. Гонка двух решающих (`REQUEST_NOT_PENDING`,
 * `NOT_FOUND`) перехвачена — экран перечитывается; отказы правил одобрения
 * не перехвачены: человек видит текст правила.
 *
 * @see ./enrollment-request.scode.test.ts
 */
export class EnrollmentRequestScreenCode extends ScreenCode<Request> {
  /** @param communityUrl Группа сообщества школы: связь с подавшим без ника. */
  constructor(private readonly communityUrl: string) {
    super();
  }

  override readonly actions: Partial<ActionSteps<Request>> = {
    approve: {
      command: ({ params }) => ({
        streamId: params.streamId,
        studentId: params.studentId,
      }),
      done: backToList,
      caught: stay,
    },
    decline: {
      command: ({ params, input }) => ({
        streamId: params.streamId,
        studentId: params.studentId,
        reason: input.reason,
      }),
      done: backToList,
      caught: stay,
    },
    profile: {
      done: ({ data }) =>
        ProfileScreenDef.at({
          userId: CardGuard.required(
            data.applicant,
            'enrollmentRequest',
            'подавшего',
          ).person.uuid,
        }),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Request>> = {
    approve: ({ data }) => Visible.when(data.pending),
    decline: ({ data }) => Visible.when(data.pending),
    profile: ({ data }) => Visible.when(data.applicant !== undefined),
  };

  override async load({
    params,
    read,
  }: LoadContext<Request>): Promise<Result<DataOf<Request>, DomainError>> {
    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const requests = await read(ListEnrollmentRequestsUcDef, {
      streamId: params.streamId,
    });
    if (!requests.ok) return requests;
    const waiting = requests.value.requests.find(
      (one) => one.studentId === params.studentId,
    );
    if (waiting === undefined) {
      return ok({
        streamTitle: stream.value.title,
        pending: false,
        decisionLabel: StudentErrors.REQUEST_NOT_PENDING.label,
      });
    }
    const users = await read(GetUsersByIdsUcDef, { userIds: [waiting.userId] });
    const user = users.ok
      ? users.value.find((one) => one.uuid === waiting.userId)
      : undefined;
    return ok({
      streamTitle: stream.value.title,
      ...(user === undefined
        ? {}
        : {
            applicant: {
              person: ProfilePerson.of(user),
              communityUrl: this.communityUrl,
            },
          }),
      requestedAt: waiting.requestedAt,
      pending: true,
    });
  }
}

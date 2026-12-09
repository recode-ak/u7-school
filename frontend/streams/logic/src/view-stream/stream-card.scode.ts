import { GetModuleUcDef } from '@u7-scl/domain/course/contract';
import { ListScopeFactsUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetGroupInviteUcDef,
  GetStreamEnrollmentKeyUcDef,
  GetStreamMembersUcDef,
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  ListEnrollmentRequestsUcDef,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import {
  CardGuard,
  ProfilePerson,
  StreamStatusMarks,
  Visible,
} from '@u7-scl/fe-app';
import {
  EnrollmentRequestsScreenDef,
  MentorStreamsScreenDef,
  ProfileScreenDef,
  ScopeReviewsScreenDef,
  StreamCardScreenDef,
  StreamDetailsScreenDef,
  StreamEditScreenDef,
  StreamEnrollScreenDef,
  StreamLeftScreenDef,
  StreamNextScreenDef,
  StreamProgramScreenDef,
  StreamStudentsScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
  type Transition,
} from 'dmg-ui';
import type { StreamsSubject } from '../shared/streams-subject';

type Card = typeof StreamCardScreenDef;

/** Ответ управления: тот же адрес — экран остаётся и перечитывает данные. */
const stay = ({
  params,
}: {
  readonly params: { readonly streamId: string };
}): Transition => StreamCardScreenDef.at({ streamId: params.streamId });

/**
 * Код карточки потока: права, признаки и статус — из ответа `GetStreamUcDef`,
 * живая запись зрителя — из `GetStudentInStreamUcDef` (запись этого потока);
 * экран их не пересчитывает (D-72).
 * Отказ `GetStreamUcDef` закрывает экран, отказ декоративных чтений — нет.
 * Недоступное человеку скрыто; правка потока — отдельный экран `streamEdit`.
 * Заявки читаются только при `canDecideRequests`: их число — на кнопке
 * «📨 Заявки», отказ чтения прячет только её. Ментор идёт в данные вместе с
 * адресом сообщества (связь с ним строит вид); «Профиль» открывает профиль
 * ментора и скрыт, пока тот не прочитан.
 *
 * @see ./stream-card.scode.test.ts
 */
export class StreamCardScreenCode extends ScreenCode<Card, StreamsSubject> {
  /** @param communityUrl Группа сообщества школы: связь с ментором без ника. */
  constructor(private readonly communityUrl: string) {
    super();
  }

  override readonly actions: Partial<ActionSteps<Card, StreamsSubject>> = {
    program: {
      done: ({ params }) =>
        StreamProgramScreenDef.at({ streamId: params.streamId }),
    },
    details: {
      done: ({ params }) =>
        StreamDetailsScreenDef.at({ streamId: params.streamId }),
    },
    students: {
      done: ({ params }) =>
        StreamStudentsScreenDef.at({ streamId: params.streamId }),
    },
    requests: {
      done: ({ params }) =>
        EnrollmentRequestsScreenDef.at({ streamId: params.streamId }),
    },
    profile: {
      done: ({ data }) =>
        ProfileScreenDef.at({
          userId: CardGuard.required(data.mentor, 'streamCard', 'ментора')
            .person.uuid,
        }),
    },
    reviews: {
      done: ({ params }) =>
        ScopeReviewsScreenDef.at({ streamId: params.streamId, page: 0 }),
    },
    chooseNext: {
      done: ({ params }) =>
        StreamNextScreenDef.at({ streamId: params.streamId }),
    },
    enroll: {
      done: ({ params }) =>
        StreamEnrollScreenDef.at({ streamId: params.streamId }),
    },
    drop: {
      command: ({ params, data }) => ({
        streamId: params.streamId,
        studentId: CardGuard.required(
          data.activeStudentId,
          'streamCard',
          'живой записи',
        ),
      }),
      done: ({ params }) =>
        StreamLeftScreenDef.at({ streamId: params.streamId }),
      caught: stay,
    },
    activate: {
      command: ({ params }) => ({ streamId: params.streamId }),
      done: stay,
    },
    complete: {
      command: ({ params }) => ({ streamId: params.streamId }),
      done: stay,
    },
    archive: {
      command: ({ params }) => ({ streamId: params.streamId }),
      done: stay,
    },
    edit: {
      done: ({ params }) =>
        StreamEditScreenDef.at({ streamId: params.streamId }),
    },
    myStreams: { done: () => MentorStreamsScreenDef.at({}) },
    mainMenu: { done: () => StreamCardScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<
    AvailabilityFns<Card, StreamsSubject>
  > = {
    profile: ({ data }) => Visible.when(data.mentor !== undefined),
    reviews: ({ data }) =>
      data.hasReviews ? Availability.yes() : Availability.hidden(),
    requests: ({ data }) => Visible.when(data.requestsCount !== undefined),
    // Недоступное человеку скрыто, а не отключено: кнопка видна, только когда
    // её можно нажать — карточка короче (статус и набор видны в тексте).
    chooseNext: ({ data }) => Visible.when(data.canChooseNext),
    enroll: ({ data }) =>
      Visible.when(
        !data.canManage &&
          data.acceptsEntry &&
          data.activeStudentId === undefined,
      ),
    drop: ({ data }) => Visible.when(data.activeStudentId !== undefined),
    activate: ({ data }) =>
      data.canActivate ? Availability.yes() : Availability.hidden(),
    complete: ({ data }) =>
      data.canComplete ? Availability.yes() : Availability.hidden(),
    archive: ({ data }) =>
      data.canArchive ? Availability.yes() : Availability.hidden(),
    edit: ({ data }) =>
      Visible.when(data.canEditDescription || data.canEditEnrollment),
    myStreams: ({ data }) =>
      data.canManage ? Availability.yes() : Availability.hidden(),
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Card, StreamsSubject>): Promise<
    Result<DataOf<Card>, DomainError>
  > {
    if (context.subject === undefined)
      throw new Error('streamCard без субъекта');

    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const value = stream.value;

    const members = await read(GetStreamMembersUcDef, {
      streamId: params.streamId,
    });
    const mentor = await read(GetUsersByIdsUcDef, {
      userIds: [value.mentorId],
    });
    const module = await read(GetModuleUcDef, { moduleId: value.moduleId });
    const facts = await read(ListScopeFactsUcDef, { scopeId: params.streamId });
    const own = await read(GetStudentInStreamUcDef, {
      streamId: params.streamId,
    });

    const canSeeKey = value.canEditDescription || value.canEditEnrollment;
    const key = canSeeKey
      ? await read(GetStreamEnrollmentKeyUcDef, { streamId: params.streamId })
      : undefined;
    const enrollmentKey = key?.ok ? key.value.enrollmentKey : undefined;

    const mentorUser = mentor.ok ? mentor.value[0] : undefined;
    // Уход доступен только за своей живой записью этого потока: её id едет в данные.
    const activeStudentId =
      own.ok && own.value.student?.inProgress
        ? own.value.student.uuid
        : undefined;

    // «Войти в группу» — только своей живой записи этого потока; ссылку отдаёт домен при основании.
    const invite =
      activeStudentId === undefined
        ? undefined
        : await read(GetGroupInviteUcDef, {});
    const groupInviteUrl = invite?.ok ? invite.value.inviteUrl : undefined;

    // Выбор «что дальше» — у завершённой записи этого потока; отказ чтения — как «записи нет».
    const canChooseNext =
      own.ok && own.value.student?.outcome.category === 'completed';

    // Число ждущих заявок — только ментору потока; пусто или отказ чтения — кнопки нет.
    const requests = value.canDecideRequests
      ? await read(ListEnrollmentRequestsUcDef, { streamId: params.streamId })
      : undefined;
    const requestsCount =
      requests?.ok && requests.value.requests.length > 0
        ? requests.value.requests.length
        : undefined;

    return ok({
      title: value.title,
      description: value.description,
      ...(mentorUser === undefined
        ? {}
        : {
            mentor: {
              person: ProfilePerson.of(mentorUser),
              communityUrl: this.communityUrl,
            },
          }),
      startDate: value.startDate,
      ...(value.venue === undefined ? {} : { venue: value.venue }),
      studentsCount: members.ok ? (members.value?.students.length ?? 0) : 0,
      statusLabel: StreamStatusMarks.label(value.status),
      ...(module.ok ? { moduleTitle: module.value.title } : {}),
      hasReviews: facts.ok && facts.value.hasReviews,
      isEnrolling: value.isEnrolling,
      acceptsEntry: value.acceptsEntry,
      requiresEnrollmentKey: value.requiresEnrollmentKey,
      version: value.version,
      ...(value.goal === undefined ? {} : { goal: value.goal }),
      ...(value.result === undefined ? {} : { result: value.result }),
      ...(value.rules === undefined ? {} : { rules: value.rules }),
      ...(value.targetAudience === undefined
        ? {}
        : { targetAudience: value.targetAudience }),
      ...(value.additional === undefined
        ? {}
        : { additional: value.additional }),
      ...(enrollmentKey === undefined ? {} : { enrollmentKey }),
      canEditDescription: value.canEditDescription,
      canEditEnrollment: value.canEditEnrollment,
      canManage: value.canManage,
      canActivate: value.canActivate,
      canComplete: value.canComplete,
      canArchive: value.canArchive,
      canChooseNext,
      ...(activeStudentId === undefined ? {} : { activeStudentId }),
      ...(groupInviteUrl === undefined ? {} : { groupInviteUrl }),
      ...(requestsCount === undefined ? {} : { requestsCount }),
    });
  }
}

import { GetModuleUcDef } from '@u7-scl/domain/course/contract';
import { ListScopeFactsUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetActiveStudentUcDef,
  GetGroupInviteUcDef,
  GetStreamEnrollmentKeyUcDef,
  GetStreamMembersUcDef,
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  StreamErrors,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { CardGuard, Visible } from '@u7-scl/fe-app';
import {
  ScopeReviewsScreenDef,
  StreamCardScreenDef,
  StreamDetailsScreenDef,
  StreamEnrollScreenDef,
  StreamLeftScreenDef,
  StreamNextScreenDef,
  StreamProgramScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionEditing,
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type FieldValues,
  type LoadContext,
  ScreenCode,
  type Transition,
} from 'dmg-ui';
import { StreamStatusMarks } from '../shared/stream-status';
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
 * живая запись — `GetActiveStudentUcDef`; экран их не пересчитывает (D-72).
 * Отказ `GetStreamUcDef` закрывает экран, отказ декоративных чтений — нет.
 *
 * @see ./stream-card.scode.test.ts
 */
export class StreamCardScreenCode extends ScreenCode<Card, StreamsSubject> {
  /** Присланные поля правки: «не прислано» — не менять, `null` — очистить, ключ остаётся. */
  private static present<T extends object>(values: T): Partial<T> {
    return Object.fromEntries(
      Object.entries(values).filter(([, value]) => value !== undefined),
    ) as Partial<T>;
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
        StreamCardScreenDef.exits.students.with({
          streamId: params.streamId,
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
    editDescription: {
      command: ({ params, input, expectedVersion }) => ({
        streamId: params.streamId,
        ...StreamCardScreenCode.present(input),
        ...(expectedVersion === undefined ? {} : { expectedVersion }),
      }),
      done: stay,
      caught: stay,
    },
    editEnrollment: {
      command: ({ params, input, expectedVersion }) => ({
        streamId: params.streamId,
        ...(input.startDate === undefined
          ? {}
          : { startDate: Date.parse(input.startDate) }),
        ...(input.enrollmentKey === undefined
          ? {}
          : { enrollmentKey: input.enrollmentKey }),
        ...(expectedVersion === undefined ? {} : { expectedVersion }),
      }),
      done: stay,
      caught: stay,
    },
    myStreams: { done: () => StreamCardScreenDef.exits.myStreams.with() },
    mainMenu: { done: () => StreamCardScreenDef.exits.mainMenu.with() },
  };

  override readonly availability: Partial<
    AvailabilityFns<Card, StreamsSubject>
  > = {
    reviews: ({ data }) =>
      data.hasReviews ? Availability.yes() : Availability.hidden(),
    chooseNext: ({ data }) => {
      if (!data.hasOwnRecord) return Availability.hidden();
      return data.canChooseNext
        ? Availability.yes()
        : Availability.disabled(StudentErrors.NOT_COMPLETED.label);
    },
    enroll: ({ params, data }) => {
      if (data.canManage || data.activeStreamId === params.streamId) {
        return Availability.hidden();
      }
      if (!data.isEnrolling) {
        return Availability.disabled(StudentErrors.ENROLLMENT_CLOSED.label);
      }
      if (data.activeStreamId !== undefined) {
        return Availability.disabled(StudentErrors.ALREADY_STUDYING.label);
      }
      return Availability.yes();
    },
    drop: ({ data }) => Visible.when(data.activeStudentId !== undefined),
    activate: ({ data }) =>
      data.canActivate ? Availability.yes() : Availability.hidden(),
    complete: ({ data }) =>
      data.canComplete ? Availability.yes() : Availability.hidden(),
    archive: ({ data }) =>
      data.canArchive ? Availability.yes() : Availability.hidden(),
    editDescription: ({ data }) =>
      data.canEditDescription ? Availability.yes() : Availability.hidden(),
    editEnrollment: ({ data }) => {
      if (data.canEditEnrollment) return Availability.yes();
      return data.canEditDescription
        ? Availability.disabled(StreamErrors.ENROLLMENT_FIELDS_LOCKED.label)
        : Availability.hidden();
    },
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
    const subject = context.subject;
    if (subject === undefined) throw new Error('streamCard без субъекта');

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
    const active = await read(GetActiveStudentUcDef, { userId: subject.uuid });
    const own = await read(GetStudentInStreamUcDef, {
      streamId: params.streamId,
    });

    const canSeeKey = value.canEditDescription || value.canEditEnrollment;
    const key = canSeeKey
      ? await read(GetStreamEnrollmentKeyUcDef, { streamId: params.streamId })
      : undefined;
    const enrollmentKey = key?.ok ? key.value.enrollmentKey : undefined;

    const mentorName = mentor.ok ? mentor.value[0]?.name : undefined;
    const activeStreamId = active.ok
      ? active.value.student?.streamId
      : undefined;
    // Уход доступен только за своей записью: её id едет в данные, если она в этом потоке.
    const activeStudentId =
      active.ok && active.value.student?.streamId === params.streamId
        ? active.value.student.uuid
        : undefined;

    // «Войти в группу» — только своей живой записи этого потока; ссылку отдаёт домен при основании.
    const invite =
      activeStudentId === undefined
        ? undefined
        : await read(GetGroupInviteUcDef, {});
    const groupInviteUrl = invite?.ok ? invite.value.inviteUrl : undefined;

    // Выбор «что дальше» — у завершённой записи этого потока; отказ чтения — как «записи нет».
    const hasOwnRecord = own.ok && own.value.student !== undefined;
    const canChooseNext =
      own.ok && own.value.student?.outcome.category === 'completed';

    return ok({
      title: value.title,
      description: value.description,
      ...(mentorName === undefined ? {} : { mentorName }),
      startDate: value.startDate,
      ...(value.venue === undefined ? {} : { venue: value.venue }),
      studentsCount: members.ok ? (members.value?.students.length ?? 0) : 0,
      statusLabel: StreamStatusMarks.label(value.status),
      ...(module.ok ? { moduleTitle: module.value.title } : {}),
      hasReviews: facts.ok && facts.value.hasReviews,
      isEnrolling: value.isEnrolling,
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
      hasOwnRecord,
      ...(activeStreamId === undefined ? {} : { activeStreamId }),
      ...(activeStudentId === undefined ? {} : { activeStudentId }),
      ...(groupInviteUrl === undefined ? {} : { groupInviteUrl }),
    });
  }

  /** Начальные значения форм правки — из данных карточки; нет значения — нет ключа. */
  override defaults(name: string, data: DataOf<Card>): FieldValues {
    if (name === 'editDescription') {
      return StreamCardScreenCode.present({
        title: data.title,
        venue: data.venue,
        description: data.description,
        goal: data.goal,
        result: data.result,
        rules: data.rules,
        targetAudience: data.targetAudience,
        additional: data.additional,
      });
    }
    if (name === 'editEnrollment') {
      return StreamCardScreenCode.present({
        startDate: new Date(data.startDate).toISOString(),
        enrollmentKey: data.enrollmentKey,
      });
    }
    return {};
  }

  /** Версия потока, которую человек видел: её несут обе формы правки (D-57). */
  override editing(
    name: string,
    data: DataOf<Card>,
  ): ActionEditing | undefined {
    return name === 'editDescription' || name === 'editEnrollment'
      ? { version: data.version }
      : undefined;
  }
}

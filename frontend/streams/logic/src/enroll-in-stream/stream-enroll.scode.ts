import {
  GetActiveStudentUcDef,
  GetStreamUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import {
  ENROLL_ATTEMPTS_LIMIT,
  StreamCardScreenDef,
  StreamEnrolledScreenDef,
  StreamEnrollScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { StreamsSubject } from '../shared/streams-subject';

type Enroll = typeof StreamEnrollScreenDef;
type EnrollData = DataOf<Enroll>;

/** Причина отключения поля слова: попытки кончились, остаётся только «К потоку». */
const EXHAUSTED_REASON = 'Попытки исчерпаны.';

/**
 * Код экрана записи: набор, слово и живая запись — из ответов `getStream` и
 * `getActiveStudent`, экран их не пересчитывает (D-72). Живая запись этого
 * потока — своё состояние: оба способа записи скрыты. Способ записи выбирает
 * `requiresEnrollmentKey`: со словом — поле `enterKey`, без слова — кнопка
 * `join`. Неверное слово перехвачено и переводит на этот же экран со счётчиком
 * больше; счётчик ведёт адрес, поэтому слово не попадает ни в адрес, ни в снимок.
 *
 * @see ./stream-enroll.scode.test.ts
 */
export class StreamEnrollScreenCode extends ScreenCode<Enroll, StreamsSubject> {
  /**
   * Причина «сейчас нельзя» у кнопки записи: закрытый набор важнее живой
   * записи — так же, как на карточке потока. Живая запись в этом потоке —
   * отдельное состояние экрана, сюда не доходит.
   */
  private static busyNote(data: EnrollData): string | undefined {
    if (!data.isEnrolling) return StudentErrors.ENROLLMENT_CLOSED.label;
    if (data.hasLiveEnrollment) return StudentErrors.ALREADY_STUDYING.label;
    return undefined;
  }

  override readonly actions: Partial<ActionSteps<Enroll, StreamsSubject>> = {
    enterKey: {
      command: ({ params, input }) => ({
        streamId: params.streamId,
        enrollmentKey: input.key,
      }),
      done: ({ params }) =>
        StreamEnrolledScreenDef.at({ streamId: params.streamId }),
      caught: ({ params }) =>
        StreamEnrollScreenDef.at({
          streamId: params.streamId,
          attempts: Math.min(params.attempts + 1, ENROLL_ATTEMPTS_LIMIT),
        }),
    },
    join: {
      command: ({ params }) => ({ streamId: params.streamId }),
      done: ({ params }) =>
        StreamEnrolledScreenDef.at({ streamId: params.streamId }),
    },
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Enroll, StreamsSubject>
  > = {
    enterKey: ({ params, data }) => {
      if (!data.requiresEnrollmentKey) return Availability.hidden();
      if (data.enrolledHere) return Availability.hidden();
      const busy = StreamEnrollScreenCode.busyNote(data);
      if (busy !== undefined) return Availability.disabled(busy);
      return params.attempts >= ENROLL_ATTEMPTS_LIMIT
        ? Availability.disabled(EXHAUSTED_REASON)
        : Availability.yes();
    },
    join: ({ data }) => {
      if (data.requiresEnrollmentKey) return Availability.hidden();
      if (data.enrolledHere) return Availability.hidden();
      const busy = StreamEnrollScreenCode.busyNote(data);
      return busy === undefined
        ? Availability.yes()
        : Availability.disabled(busy);
    },
  };

  override async load({
    params,
    read,
    context,
  }: LoadContext<Enroll, StreamsSubject>): Promise<
    Result<EnrollData, DomainError>
  > {
    const subject = context.subject;
    if (subject === undefined) throw new Error('streamEnroll без субъекта');

    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const active = await read(GetActiveStudentUcDef, { userId: subject.uuid });
    const live = active.ok ? active.value.student : undefined;

    return ok({
      title: stream.value.title,
      requiresEnrollmentKey: stream.value.requiresEnrollmentKey,
      isEnrolling: stream.value.isEnrolling,
      hasLiveEnrollment: live !== undefined,
      enrolledHere: live !== undefined && live.streamId === params.streamId,
      attempts: params.attempts,
    });
  }
}

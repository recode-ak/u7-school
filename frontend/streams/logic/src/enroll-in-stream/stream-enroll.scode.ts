import {
  ENROLLMENT_ATTEMPTS_LIMIT,
  GetActiveStudentUcDef,
  GetEnrollmentAttemptsUcDef,
  GetStreamUcDef,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import {
  STREAM_ENROLL_TEXTS,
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

/**
 * Код экрана записи: набор, слово и живая запись — из ответов `getStream` и
 * `getActiveStudent`, экран их не пересчитывает (D-72). Живая запись этого
 * потока — своё состояние: оба способа записи скрыты. Способ записи выбирает
 * `requiresEnrollmentKey`: со словом — поле `enterKey`, без слова — кнопка
 * `join`. Счёт неверных слов ведёт домен: исход `wrong_key` оставляет на этом же
 * адресе, экран перечитывает остаток и блокировку; слово не попадает ни в адрес,
 * ни в снимок. Признак «в серии уже ошибался» (`failedInSeries`) экран выводит
 * из остатка: вид только печатает, предела попыток у него нет.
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
        enrollmentKey: input.enrollmentKey,
      }),
      done: ({ params }, output) =>
        output.outcome === 'enrolled'
          ? StreamEnrolledScreenDef.at({ streamId: params.streamId })
          : StreamEnrollScreenDef.at({ streamId: params.streamId }),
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
    enterKey: ({ data }) => {
      if (!data.requiresEnrollmentKey) return Availability.hidden();
      if (data.enrolledHere) return Availability.hidden();
      const busy = StreamEnrollScreenCode.busyNote(data);
      if (busy !== undefined) return Availability.disabled(busy);
      return data.lockedUntil === undefined
        ? Availability.yes()
        : Availability.disabled(STREAM_ENROLL_TEXTS.lockedReason);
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
    const attempts = await read(GetEnrollmentAttemptsUcDef, {
      streamId: params.streamId,
    });
    if (!attempts.ok) return attempts;

    return ok({
      title: stream.value.title,
      requiresEnrollmentKey: stream.value.requiresEnrollmentKey,
      isEnrolling: stream.value.isEnrolling,
      hasLiveEnrollment: live !== undefined,
      enrolledHere: live !== undefined && live.streamId === params.streamId,
      attemptsLeft: attempts.value.attemptsLeft,
      failedInSeries:
        attempts.value.attemptsLeft < ENROLLMENT_ATTEMPTS_LIMIT &&
        attempts.value.lockedUntil === undefined,
      ...(attempts.value.lockedUntil === undefined
        ? {}
        : { lockedUntil: attempts.value.lockedUntil }),
    });
  }
}

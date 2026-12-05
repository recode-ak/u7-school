import {
  GetStreamEnrollmentKeyUcDef,
  GetStreamUcDef,
  StreamErrors,
} from '@u7-scl/domain/stream/contract';
import { StreamCardScreenDef, StreamEditScreenDef } from '@u7-scl/ui';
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
import type { StreamsSubject } from '../shared/streams-subject';

type Edit = typeof StreamEditScreenDef;

type Params = { readonly params: { readonly streamId: string } };

/** Карточка этого потока: после правки — смотреть результат. */
const toCard = ({ params }: Params): Transition =>
  StreamCardScreenDef.at({ streamId: params.streamId });

/** Отказ статуса: тот же адрес — экран перечитывается и показывает, что можно. */
const stay = ({ params }: Params): Transition =>
  StreamEditScreenDef.at({ streamId: params.streamId });

/**
 * Код правки потока (D-72, D-57): поля, права и версия — из ответа
 * `GetStreamUcDef`, слово — отдельный query у того, кто вправе править; версия
 * потока едет в UC. Две формы: «Описание» и «Набор» (только до старта, после —
 * отключена с причиной). Успех — карточка потока; отказ статуса — экран
 * перечитывается и показывает, что править уже нельзя.
 *
 * @see ./stream-edit.scode.test.ts
 */
export class StreamEditScreenCode extends ScreenCode<Edit, StreamsSubject> {
  /** Присланные поля правки: «не прислано» — не менять, `null` — очистить, ключ остаётся. */
  private static present<T extends object>(values: T): Partial<T> {
    return Object.fromEntries(
      Object.entries(values).filter(([, value]) => value !== undefined),
    ) as Partial<T>;
  }

  override readonly actions: Partial<ActionSteps<Edit, StreamsSubject>> = {
    editDescription: {
      command: ({ params, input, expectedVersion }) => ({
        streamId: params.streamId,
        ...StreamEditScreenCode.present(input),
        ...(expectedVersion === undefined ? {} : { expectedVersion }),
      }),
      done: toCard,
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
      done: toCard,
      caught: stay,
    },
    toCard: { done: toCard },
  };

  override readonly availability: Partial<
    AvailabilityFns<Edit, StreamsSubject>
  > = {
    editDescription: ({ data }) =>
      data.canEditDescription ? Availability.yes() : Availability.hidden(),
    editEnrollment: ({ data }) => {
      if (data.canEditEnrollment) return Availability.yes();
      return data.canEditDescription
        ? Availability.disabled(StreamErrors.ENROLLMENT_FIELDS_LOCKED.label)
        : Availability.hidden();
    },
  };

  override async load({
    params,
    read,
  }: LoadContext<Edit, StreamsSubject>): Promise<
    Result<DataOf<Edit>, DomainError>
  > {
    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const value = stream.value;
    const canEdit = value.canEditDescription || value.canEditEnrollment;
    const key = canEdit
      ? await read(GetStreamEnrollmentKeyUcDef, { streamId: params.streamId })
      : undefined;
    const enrollmentKey = key?.ok ? key.value.enrollmentKey : undefined;
    return ok({
      title: value.title,
      description: value.description,
      startDate: value.startDate,
      ...StreamEditScreenCode.present({
        venue: value.venue,
        goal: value.goal,
        result: value.result,
        rules: value.rules,
        targetAudience: value.targetAudience,
        additional: value.additional,
        enrollmentKey,
      }),
      canEditDescription: value.canEditDescription,
      canEditEnrollment: value.canEditEnrollment,
      version: value.version,
    });
  }

  /** Начальные значения форм правки — из данных экрана; нет значения — нет ключа. */
  override defaults(name: string, data: DataOf<Edit>): FieldValues {
    if (name === 'editDescription') {
      return StreamEditScreenCode.present({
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
      return StreamEditScreenCode.present({
        startDate: new Date(data.startDate).toISOString(),
        enrollmentKey: data.enrollmentKey,
      });
    }
    return {};
  }

  /** Версия потока, которую человек видел: её несут обе формы правки (D-57). */
  override editing(
    name: string,
    data: DataOf<Edit>,
  ): ActionEditing | undefined {
    return name === 'editDescription' || name === 'editEnrollment'
      ? { version: data.version }
      : undefined;
  }
}

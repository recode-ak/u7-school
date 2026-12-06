import { GetModuleUcDef } from '@u7-scl/domain/course/contract';
import { GetNextStreamNumberUcDef } from '@u7-scl/domain/stream/contract';
import {
  MentorStreamsScreenDef,
  StreamCardScreenDef,
  type StreamCreateScreenDef,
  StreamModulePickScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type DataOf,
  type FieldValues,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { StreamsSubject } from '../shared/streams-subject';

type Create = typeof StreamCreateScreenDef;

/**
 * Код формы нового потока: модуль читается по `moduleId`, следующий номер
 * потока — у школы; умолчание названия — «{название модуля} - {номер}».
 * Остальные поля модуля `command` берёт из данных экрана без вопроса
 * человеку; необязательные, которых у модуля нет, во
 * вход не попадают. Старт — значение поля (момент UTC строкой ISO, введён по
 * зоне места) — уходит числом; место — как есть, пустое не уходит.
 *
 * @see ./stream-create.scode.test.ts
 */
export class StreamCreateScreenCode extends ScreenCode<Create, StreamsSubject> {
  override readonly actions: Partial<ActionSteps<Create, StreamsSubject>> = {
    create: {
      command: ({ params, data, input }) => ({
        title: input.title,
        description: data.description,
        moduleId: params.moduleId,
        startDate: Date.parse(input.startDate),
        ...(input.venue === undefined ? {} : { venue: input.venue }),
        ...(data.goal === undefined ? {} : { goal: data.goal }),
        ...(data.result === undefined ? {} : { result: data.result }),
        ...(data.rules === undefined ? {} : { rules: data.rules }),
        ...(data.targetAudience === undefined
          ? {}
          : { targetAudience: data.targetAudience }),
        ...(data.additional === undefined
          ? {}
          : { additional: data.additional }),
        ...(input.enrollmentKey === undefined
          ? {}
          : { enrollmentKey: input.enrollmentKey }),
      }),
      done: (_, output) =>
        StreamCardScreenDef.at({ streamId: output.streamId }),
    },
    otherModule: { done: () => StreamModulePickScreenDef.at({}) },
    myStreams: { done: () => MentorStreamsScreenDef.at({}) },
  };

  override async load({
    params,
    read,
  }: LoadContext<Create, StreamsSubject>): Promise<
    Result<DataOf<Create>, DomainError>
  > {
    const module = await read(GetModuleUcDef, { moduleId: params.moduleId });
    if (!module.ok) return module;
    const next = await read(GetNextStreamNumberUcDef, {});
    if (!next.ok) return next;
    const value = module.value;
    return ok({
      nextNumber: next.value.number,
      moduleTitle: value.title,
      description: value.description,
      ...(value.goal === undefined ? {} : { goal: value.goal }),
      ...(value.result === undefined ? {} : { result: value.result }),
      ...(value.rules === undefined ? {} : { rules: value.rules }),
      ...(value.targetAudience === undefined
        ? {}
        : { targetAudience: value.targetAudience }),
      ...(value.additional === undefined
        ? {}
        : { additional: value.additional }),
    });
  }

  /** Название потока по умолчанию — «модуль - номер»; режима правки у мастера нет. */
  override defaults(name: string, data: DataOf<Create>): FieldValues {
    return name === 'create' ? { title: this.defaultTitle(data) } : {};
  }

  private defaultTitle(data: DataOf<Create>): string {
    return `${data.moduleTitle} - ${data.nextNumber}`;
  }
}

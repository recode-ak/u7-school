import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import type { StreamDetailsScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import { type DataOf, type LoadContext, ScreenCode } from 'dmg-ui';
import type { StreamsSubject } from '../shared/streams-subject';

type Details = typeof StreamDetailsScreenDef;

/** Заполненное поле деталей: пустая строка — как отсутствие. */
const filled = (value: string | undefined) =>
  value === undefined || value === '' ? undefined : value;

/**
 * Код деталей потока: все поля — готовый ответ `GetStreamUcDef`, в данные
 * идут только заполненные. Заглушку «пока не добавлено» рисует
 * представление по их отсутствию.
 */
export class StreamDetailsScreenCode extends ScreenCode<
  Details,
  StreamsSubject
> {
  override async load({
    params,
    read,
  }: LoadContext<Details, StreamsSubject>): Promise<
    Result<DataOf<Details>, DomainError>
  > {
    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const value = stream.value;

    const goal = filled(value.goal);
    const result = filled(value.result);
    const rules = filled(value.rules);
    const targetAudience = filled(value.targetAudience);
    const additional = filled(value.additional);

    return ok({
      title: value.title,
      ...(goal === undefined ? {} : { goal }),
      ...(result === undefined ? {} : { result }),
      ...(rules === undefined ? {} : { rules }),
      ...(targetAudience === undefined ? {} : { targetAudience }),
      ...(additional === undefined ? {} : { additional }),
    });
  }
}

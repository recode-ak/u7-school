import {
  GetStreamEnrollmentKeyUcDef,
  type StreamAr,
  StreamErrors,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { err, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Loaded = { readonly stream: StreamAr };
type Input = ParsedInputOf<typeof GetStreamEnrollmentKeyUcDef>;

/**
 * Кодовое слово потока: единственное место чтения, право — `canEdit`.
 * Загружаем как `getStream`, но только в своей школе; право проверяет Policy,
 * данные для ответа собирает `StreamAr.enrollmentKeyView` (DOM-04).
 */
export class GetStreamEnrollmentKeyUc extends UseCaseFromDef<
  typeof GetStreamEnrollmentKeyUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetStreamEnrollmentKeyUcDef, deps, module);
  }

  protected async load({ streamId }: Input) {
    const stream = await this.resolve.streams.findById(streamId);
    if (!stream || stream.view().schoolId !== this.resolve.schoolId) {
      return err(StreamErrors.NOT_FOUND.make({ streamId }));
    }
    return ok({ stream });
  }

  protected async execute(_: Input, { stream }: Loaded, __: UnitOfWork) {
    return ok(stream.enrollmentKeyView());
  }
}

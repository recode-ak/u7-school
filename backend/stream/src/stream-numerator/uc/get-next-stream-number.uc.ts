import {
  GetNextStreamNumberUcDef,
  type StreamModuleDef,
  type StreamNumeratorAr,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import { type ParsedInputOf, UseCaseFromDef } from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';
import { StreamNumeratorSource } from '../stream-numerator.source';

type Input = ParsedInputOf<typeof GetNextStreamNumberUcDef>;

type Loaded = { readonly numerator: StreamNumeratorAr };

/**
 * Номер следующего потока школы (Ф7а, В4): ответ для умолчания названия в
 * мастере. Номер не расходует — его двигает только выдача при создании потока;
 * политика `allowAll`: право создавать поток исполняет `createStream` на
 * отправке.
 */
export class GetNextStreamNumberUc extends UseCaseFromDef<
  typeof GetNextStreamNumberUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetNextStreamNumberUcDef, deps, module);
  }

  protected async load() {
    const numerator = await new StreamNumeratorSource(this.resolve).load(
      this.now(),
    );
    if (!numerator.ok) return numerator;
    return ok({ numerator: numerator.value });
  }

  protected async execute(_: Input, { numerator }: Loaded) {
    return ok({ number: numerator.nextNumber(this.resolve.streamNumberBase) });
  }
}

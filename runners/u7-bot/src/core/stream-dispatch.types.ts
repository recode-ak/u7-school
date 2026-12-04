import type { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Command, OutputOf, Result, UseCaseErrorOf } from 'dmg-core';

/**
 * Исполнитель команд модуля `stream` от имени актора: стори отдаёт замыкание
 * над `dispatchUc` (метод защищён, хелперы разделов его не видят).
 */
export type StreamDispatch = <
  D extends (typeof StreamModuleDef)['useCases'][number],
>(
  command: Command<D>,
) => Promise<Result<OutputOf<D>, UseCaseErrorOf<D>>>;

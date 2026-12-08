import {
  GetModulePlaceUcDef,
  GetModuleUcDef,
} from '@u7-scl/domain/course/contract';
import type { ReadPort } from 'dmg-ui';

/** Чтения, нужные выбору: место модуля в курсе и модуль. */
type Reads = ReadPort<{
  readonly reads: readonly [typeof GetModulePlaceUcDef, typeof GetModuleUcDef];
}>;

/**
 * Что следует из выбора «Что дальше?» — общие чтения экрана выбора и его
 * итога: следующий модуль курса для «дальше». Отказ чтения — как «нет данных»:
 * экран открывается без них.
 */
export class NextChoiceReads {
  constructor(private readonly read: Reads) {}

  /**
   * Следующий модуль курса: название — на него придёт приглашение, или
   * признак последнего модуля. Отказ чтения или неизвестное место модуля
   * (`ok(undefined)`) — ни того, ни другого.
   */
  async nextModule(
    moduleId: string,
  ): Promise<{ nextModuleTitle?: string; isLastModule?: true }> {
    const place = await this.read(GetModulePlaceUcDef, { moduleId });
    if (!place.ok || place.value === undefined) return {};
    const nextModuleId = place.value.nextModuleId;
    if (nextModuleId === undefined) return { isLastModule: true };
    const next = await this.read(GetModuleUcDef, { moduleId: nextModuleId });
    return next.ok ? { nextModuleTitle: next.value.title } : {};
  }
}

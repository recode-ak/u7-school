import {
  GetModulePlaceUcDef,
  GetModuleUcDef,
} from '@u7-scl/domain/course/contract';
import { GetGroupInviteUcDef } from '@u7-scl/domain/stream/contract';
import type { ReadPort } from 'dmg-ui';

/** Чтения, нужные выбору: место модуля в курсе, модуль, ссылка в группу. */
type Reads = ReadPort<{
  readonly reads: readonly [
    typeof GetModulePlaceUcDef,
    typeof GetModuleUcDef,
    typeof GetGroupInviteUcDef,
  ];
}>;

/**
 * Что следует из выбора «Что дальше?» — общие чтения экрана выбора и его
 * итога: следующий модуль курса для «дальше» и ссылка школы в группу
 * студентов для «дальше» и «повторить». Отказ чтения — как «нет данных»:
 * экран открывается без них.
 */
export class NextChoiceReads {
  constructor(private readonly read: Reads) {}

  /**
   * Следующий модуль курса: название — на него придёт приглашение, или
   * признак последнего модуля. Отказ чтения — ни того, ни другого.
   */
  async nextModule(
    moduleId: string,
  ): Promise<{ nextModuleTitle?: string; isLastModule?: true }> {
    const place = await this.read(GetModulePlaceUcDef, { moduleId });
    if (!place.ok) return {};
    const nextModuleId = place.value?.nextModuleId;
    if (nextModuleId === undefined) return { isLastModule: true };
    const next = await this.read(GetModuleUcDef, { moduleId: nextModuleId });
    return next.ok ? { nextModuleTitle: next.value.title } : {};
  }

  /** Ссылка школы в группу студентов; отказ чтения — как «ссылки нет». */
  async inviteUrl(): Promise<string | undefined> {
    const invite = await this.read(GetGroupInviteUcDef, {});
    return invite.ok ? invite.value.inviteUrl : undefined;
  }
}

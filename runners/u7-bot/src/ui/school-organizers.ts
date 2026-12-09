import {
  ListSchoolOrganizersUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import { type OperationRef, SystemCaller } from 'dmg-core';
import { Trace } from 'dmg-core/app';
import type { SchoolOrganizersSpec } from './school-organizers.types';

/** Откуда оболочка спрашивает организаторов: сторож группы студентов. */
const FROM: OperationRef = {
  kind: 'app',
  module: OpenSchoolUiSetDef.name,
  name: 'studentGroupGuard',
};

/**
 * Организаторы школы как адресаты Telegram: список из сборки (query
 * `listSchoolOrganizers` от системы, тот же источник, что у уведомлений)
 * в id личных чатов. Организатор без профиля или без Telegram пропускается,
 * повторы убираются, порядок — как в сборке. Отказ запроса — пусто.
 */
export class SchoolOrganizers {
  private readonly system = new SystemCaller(FROM);

  constructor(private readonly spec: SchoolOrganizersSpec) {}

  /** id личных чатов организаторов строками. */
  async peers(): Promise<string[]> {
    const { api, people, channel } = this.spec;
    const result = await api.dispatch(
      StreamModuleDef,
      ListSchoolOrganizersUcDef.command({}),
      this.system,
      Trace.fromRequest({
        requestId: crypto.randomUUID(),
        channel: { name: channel },
      }),
    );
    if (!result.ok) return [];
    const peers = new Set<string>();
    for (const { userId } of result.value) {
      const peer = await people.peerOf(userId);
      if (peer !== undefined) peers.add(peer);
    }
    return [...peers];
  }
}

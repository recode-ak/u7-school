import {
  GetStreamUcDef,
  GetStudentInStreamUcDef,
} from '@u7-scl/domain/stream/contract';
import type {
  StreamCompletedNotificationDef,
  TopicRemovalSoonNotificationDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import type { ReadPort } from 'dmg-ui';

/** Уведомления выпускнику о выборе «Что дальше?»: одни чтения, одни данные. */
type GraduateNote =
  | typeof StreamCompletedNotificationDef
  | typeof TopicRemovalSoonNotificationDef;

/** Данные выпускника для текста о выборе: поток, день удаления темы, исход. */
export type GraduateChoiceData = {
  readonly streamTitle: string;
  readonly topicRemovalDay?: string;
  readonly canChooseNext: boolean;
};

/**
 * Данные уведомлений выпускнику о выборе («Поток завершён», «Тема скоро
 * удалится»): название и день удаления темы — из `getStream`, исход записи —
 * из `getStudentInStream`, оба от имени получателя. `canChooseNext` — модуль
 * пройден (как на экране «Что дальше?»); записи нет — «дальше» недоступно.
 * Дня нет — у потока нет живой темы, поля в данных нет.
 */
export class GraduateChoice {
  constructor(private readonly read: ReadPort<GraduateNote>) {}

  async load(
    streamId: string,
  ): Promise<Result<GraduateChoiceData, DomainError>> {
    const stream = await this.read(GetStreamUcDef, { streamId });
    if (!stream.ok) return stream;
    const record = await this.read(GetStudentInStreamUcDef, { streamId });
    if (!record.ok) return record;
    const { title, topicRemovalDay } = stream.value;
    return ok({
      streamTitle: title,
      ...(topicRemovalDay === undefined ? {} : { topicRemovalDay }),
      canChooseNext: record.value.student?.passed === true,
    });
  }
}

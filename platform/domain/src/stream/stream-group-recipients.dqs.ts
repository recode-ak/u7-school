import type { ReadonlyAr } from 'dmg-core';
import type { StreamAr } from './stream/stream.ar';
import type { StreamGroupRecipient } from './stream-group-recipients.types';

/**
 * DQS «кому слать групповые уведомления потока» (D-40, DOM-15):
 * организаторы школы и ментор потока, без повторов. Потока нет — только
 * организаторы. Уникальность даёт сам DQS: ментор потока может быть
 * организатором.
 */
export class StreamGroupRecipientsDqs {
  constructor(
    private readonly stream: ReadonlyAr<StreamAr> | undefined,
    private readonly organizerIds: readonly string[],
  ) {}

  /** Получатели группового уведомления; порядок — организаторы, затем ментор. */
  recipients(): StreamGroupRecipient[] {
    const ids: string[] = [];
    for (const id of [
      ...this.organizerIds,
      ...(this.stream ? [this.stream.mentorId()] : []),
    ]) {
      if (!ids.includes(id)) ids.push(id);
    }
    return ids.map((userId) => ({ userId }));
  }
}

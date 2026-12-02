import { describe, expect, it } from 'bun:test';
import { StreamAr } from './stream/stream.ar';
import { stored } from './stream/stream.fixture';
import { StreamGroupRecipientsDqs } from './stream-group-recipients.dqs';

// Кому слать групповые уведомления потока (D-40, DOM-15): организаторы школы
// и ментор потока, без повторов. Потока нет — только организаторы.

const MENTOR = '66666666-6666-4666-8666-666666666666';
const ORG_1 = '11111111-1111-4111-8111-111111111111';
const ORG_2 = '22222222-2222-4222-8222-222222222222';

const stream = StreamAr.restore(stored('active', { mentorId: MENTOR }));

describe('StreamGroupRecipientsDqs', () => {
  it('организатор и ментор потока — оба, организаторы первыми', () => {
    expect(new StreamGroupRecipientsDqs(stream, [ORG_1]).recipients()).toEqual([
      { userId: ORG_1 },
      { userId: MENTOR },
    ]);
  });

  it('несколько организаторов и ментор — все по разу', () => {
    expect(
      new StreamGroupRecipientsDqs(stream, [ORG_1, ORG_2]).recipients(),
    ).toEqual([{ userId: ORG_1 }, { userId: ORG_2 }, { userId: MENTOR }]);
  });

  it('ментор потока — он же организатор: один получатель', () => {
    expect(new StreamGroupRecipientsDqs(stream, [MENTOR]).recipients()).toEqual(
      [{ userId: MENTOR }],
    );
  });

  it('организатор в списке повторён — один получатель', () => {
    expect(
      new StreamGroupRecipientsDqs(stream, [ORG_1, ORG_1]).recipients(),
    ).toEqual([{ userId: ORG_1 }, { userId: MENTOR }]);
  });

  it('организаторов нет — только ментор потока', () => {
    expect(new StreamGroupRecipientsDqs(stream, []).recipients()).toEqual([
      { userId: MENTOR },
    ]);
  });

  it('потока нет — только организаторы', () => {
    expect(
      new StreamGroupRecipientsDqs(undefined, [ORG_1, ORG_2]).recipients(),
    ).toEqual([{ userId: ORG_1 }, { userId: ORG_2 }]);
  });

  it('потока и организаторов нет — пусто', () => {
    expect(new StreamGroupRecipientsDqs(undefined, []).recipients()).toEqual(
      [],
    );
  });
});

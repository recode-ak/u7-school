import { describe, expect, it } from 'bun:test';
import { AbandonmentRecipientsDqs } from './abandonment-recipients.dqs';
import { StreamAr } from './stream/stream.ar';
import { stored } from './stream/stream.fixture';

// Кого известить об уходе студента: правило пропуска по инициатору и причине
// ухода (П-16). Пустой ответ — сообщение не нужно никому.

const MENTOR = '66666666-6666-4666-8666-666666666666';
const STUDENT_USER = '5e3d1c2b-7a6f-4e8d-b9c0-a1f2e3d4c5b6';

const stream = StreamAr.restore(stored('active', { mentorId: MENTOR }));
const asking = (
  who: 'self' | 'mentor',
  cause: 'voluntary' | 'inactivity' | 'by_mentor',
) =>
  new AbandonmentRecipientsDqs(stream).recipients({
    userId: STUDENT_USER,
    who,
    cause,
  });

describe('AbandonmentRecipientsDqs', () => {
  it('self + voluntary — адресат ментор потока, идентификатор студента не выдаётся', () => {
    expect(asking('self', 'voluntary')).toEqual([{ mentorId: MENTOR }]);
  });

  it('mentor + inactivity — адресат сам студент из входа', () => {
    expect(asking('mentor', 'inactivity')).toEqual([{ userId: STUDENT_USER }]);
  });

  it('mentor + by_mentor — адресат сам студент из входа, как при бездействии', () => {
    expect(asking('mentor', 'by_mentor')).toEqual([{ userId: STUDENT_USER }]);
  });

  it.each([
    ['self', 'inactivity'],
    ['self', 'by_mentor'],
    ['mentor', 'voluntary'],
  ] as const)('%s + %s — сообщать некому', (who, cause) => {
    expect(asking(who, cause)).toEqual([]);
  });

  it('потока нет — пусто, даже когда по таблице адресат был бы ментор', () => {
    expect(
      new AbandonmentRecipientsDqs(undefined).recipients({
        userId: STUDENT_USER,
        who: 'self',
        cause: 'voluntary',
      }),
    ).toEqual([]);
  });
});

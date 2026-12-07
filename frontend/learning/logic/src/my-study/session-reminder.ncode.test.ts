import { describe, expect, test } from 'bun:test';
import { StudentErrors } from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { SessionReminderNotificationDef, StudyHubScreenDef } from '@u7-scl/ui';
import { SessionReminderNotificationCode } from './session-reminder.ncode';

// Код уведомления студенту «Занятие скоро закроется»: минуты до закрытия — из
// payload события (на момент прогона Job), чтений нет. Ссылка — хаб учёбы потока
// из payload. Кнопки «Продолжаю» и «Завершить занятие» — манифест (`actions`):
// вход UC ядро собирает из payload по `input`, ответ — `reply`.

const STREAM = '00000000-0000-4000-8000-0000000b0001';
const STUDENT = '00000000-0000-4000-8000-0000000e1001';
const USER = '00000000-0000-4000-8000-0000000a0003';

const payloadOf = (minutesLeft: number) => ({
  studentId: STUDENT,
  userId: USER,
  streamId: STREAM,
  minutesLeft,
});

const code = new SessionReminderNotificationCode();

describe('sessionReminder — данные', () => {
  test.each([20, 10])(
    'за %i минут: данные — minutesLeft из payload, чтений нет',
    async (minutesLeft) => {
      const stub = new ReadStub();

      const result = await code.load({
        payload: payloadOf(minutesLeft),
        read: stub.read,
      });

      expect(result).toEqual({ ok: true, value: { minutesLeft } });
      expect(stub.calls).toEqual([]);
    },
  );
});

describe('sessionReminder — ссылка', () => {
  test('хаб учёбы потока из payload', () => {
    expect(code.links({ minutesLeft: 20 }, payloadOf(20))).toEqual([
      StudyHubScreenDef.at({ streamId: STREAM }),
    ]);
  });
});

describe('sessionReminder — манифест: примеры, ссылки, действия', () => {
  const def = SessionReminderNotificationDef;
  const ACTION_INPUT = { studentId: 'studentId', streamId: 'streamId' };
  const CLOSED = [
    StudentErrors.SESSION_NOT_OPEN.code,
    StudentErrors.STUDY_CLOSED.code,
  ].sort();
  const actionOf = (name: string) =>
    def.normalize().actions.find((action) => action.name === name);

  test('примеры — at20 и at10; получатель — userId из payload; ссылка — хаб учёбы', () => {
    expect(Object.keys(def.examples)).toEqual(['at20', 'at10']);
    expect(def.normalize().recipients).toEqual({
      from: 'payload',
      fields: ['userId'],
    });
    expect(def.normalize().links).toEqual([StudyHubScreenDef.name]);
  });

  test('действия — «Продолжаю» и «Завершить занятие», в этом порядке', () => {
    expect(def.normalize().actions.map((action) => action.name)).toEqual([
      'continue',
      'end',
    ]);
  });

  test('continue: «▶️ Продолжаю» — продолжение занятия, вход из payload, ожидаемые отказы', () => {
    const action = actionOf('continue');

    expect(action).toMatchObject({
      label: '▶️ Продолжаю',
      uc: 'continueSession',
      input: ACTION_INPUT,
      reply: '▶️ Занятие продолжается. Таймер начался заново.',
    });
    expect([...(action?.catches ?? [])].sort()).toEqual(CLOSED);
  });

  test('end: «⏹ Завершить занятие» — закрытие занятия, вход из payload, ожидаемые отказы', () => {
    const action = actionOf('end');

    expect(action).toMatchObject({
      label: '⏹ Завершить занятие',
      uc: 'endSession',
      input: ACTION_INPUT,
      reply: '⏹ Занятие завершено. Итог — в «🎓 Моя учёба».',
    });
    expect([...(action?.catches ?? [])].sort()).toEqual(CLOSED);
  });

  test('ответы на нажатие — тост до 200 знаков, без числа таймера «60» (константа домена)', () => {
    const replies = def.normalize().actions.map((action) => action.reply);

    expect(replies).toHaveLength(2);
    for (const reply of replies) {
      expect(reply.length).toBeGreaterThan(0);
      expect(reply.length).toBeLessThanOrEqual(200);
      expect(reply).not.toContain('60');
    }
  });
});

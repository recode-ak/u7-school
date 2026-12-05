import { describe, expect, test } from 'bun:test';
import { StudentErrors } from '@u7-scl/domain/stream/contract';
import { ReadStub } from '@u7-scl/fe-app/testing';
import { SessionTimedOutNotificationDef, StudyHubScreenDef } from '@u7-scl/ui';
import { SessionTimedOutNotificationCode } from './session-timed-out.ncode';

// Код уведомления студенту «Занятие закрыто»: итог, таймер и срок возврата — из
// payload события, чтений нет. `returnMinutes` код считает сам: окно возврата
// считается от автозакрытия, поэтому из `returnableUntil` вычитаются конец
// занятия и таймер (константу домена код не импортирует). Ссылка — хаб потока.

const STREAM = '00000000-0000-4000-8000-0000000b0001';
const STUDENT = '00000000-0000-4000-8000-0000000e1001';
const USER = '00000000-0000-4000-8000-0000000a0003';
const MINUTE = 60_000;
const ENDED_AT = Date.UTC(2026, 11, 5, 13, 40);

const payloadOf = (idleMinutes: number, windowMinutes: number) => ({
  studentId: STUDENT,
  userId: USER,
  streamId: STREAM,
  startedAt: ENDED_AT - 85 * MINUTE,
  endedAt: ENDED_AT,
  durationMinutes: 85,
  steps: 4,
  idleMinutes,
  returnableUntil: ENDED_AT + (idleMinutes + windowMinutes) * MINUTE,
});

const code = new SessionTimedOutNotificationCode();

describe('sessionTimedOut — данные', () => {
  test('итог, таймер и окно возврата из payload: returnMinutes = (returnableUntil − endedAt) − idleMinutes = 180, чтений нет', async () => {
    const stub = new ReadStub();

    const result = await code.load({
      payload: payloadOf(60, 180),
      read: stub.read,
    });

    expect(result).toEqual({
      ok: true,
      value: {
        durationMinutes: 85,
        steps: 4,
        idleMinutes: 60,
        returnMinutes: 180,
      },
    });
    expect(stub.calls).toEqual([]);
  });

  test('другой таймер занятия: returnMinutes не зависит от idleMinutes, а idleMinutes берётся из снимка занятия', async () => {
    const result = await code.load({
      payload: payloadOf(30, 180),
      read: new ReadStub().read,
    });

    expect(result).toEqual({
      ok: true,
      value: {
        durationMinutes: 85,
        steps: 4,
        idleMinutes: 30,
        returnMinutes: 180,
      },
    });
  });
});

describe('sessionTimedOut — ссылка', () => {
  test('хаб учёбы потока из payload', () => {
    const payload = payloadOf(60, 180);

    expect(
      code.links(
        {
          durationMinutes: 85,
          steps: 4,
          idleMinutes: 60,
          returnMinutes: 180,
        },
        payload,
      ),
    ).toEqual([StudyHubScreenDef.at({ streamId: STREAM })]);
  });
});

describe('sessionTimedOut — манифест: примеры, ссылки, действие', () => {
  const def = SessionTimedOutNotificationDef;

  test('пример один — default; получатель — userId из payload; ссылка — хаб учёбы', () => {
    expect(Object.keys(def.examples)).toEqual(['default']);
    expect(def.normalize().recipients).toEqual({
      from: 'payload',
      fields: ['userId'],
    });
    expect(def.normalize().links).toEqual([StudyHubScreenDef.name]);
  });

  test('одно действие return: «↩️ Я занимался — вернуть» — возврат занятия, вход из payload, ожидаемые отказы, тост до 200 знаков без «60»', () => {
    const actions = def.normalize().actions;

    expect(actions.map((action) => action.name)).toEqual(['return']);
    const action = actions[0];
    expect(action).toMatchObject({
      label: '↩️ Я занимался — вернуть',
      uc: 'returnSession',
      input: { studentId: 'studentId', streamId: 'streamId' },
      reply: '↩️ Занятие возвращено: перерыв засчитан. Таймер начался заново.',
    });
    expect([...(action?.catches ?? [])].sort()).toEqual(
      [
        StudentErrors.NOTHING_TO_RETURN.code,
        StudentErrors.RETURN_EXPIRED.code,
        StudentErrors.SESSION_SUPERSEDED.code,
        StudentErrors.STUDY_CLOSED.code,
      ].sort(),
    );
    expect(action?.reply.length).toBeLessThanOrEqual(200);
    expect(action?.reply).not.toContain('60');
  });
});

import { describe, expect, test } from 'bun:test';
import { QuestionnaireErrors } from '@u7-scl/domain/questionnaire/contract';
import { CourseWishScreenDef } from '@u7-scl/ui';
import { err, ok } from 'dmg-core';
import {
  abandonedPayloadOf,
  COURSE_ID,
  COURSE_TITLE,
  readsOf,
} from '../questionnaire-world.test-kit';
import { QuestionnaireClosedNotificationCode } from './questionnaire-closed.ncode';

// Код уведомления «анкета закрыта»: событие `abandoned` приходит на любую
// причину, а человеку нужна только простоя (`timeout`) — на остальные код
// отказывает `NOT_ACTIVE` (обход: фильтра по payload у уведомления нет).
// Анкета закрыта, читать её незачем: из чтений — только название курса.
// Ссылка — «Хочу» курса, чтобы начать заново; без курса ссылок нет.

const code = new QuestionnaireClosedNotificationCode();

describe('questionnaireClosed — причина прерывания', () => {
  test('timeout и курс владельца — данные с названием курса, читается только курс', async () => {
    const stub = readsOf();

    const result = await code.load({
      payload: abandonedPayloadOf('timeout'),
      read: stub.read,
    });

    expect(result).toStrictEqual(ok({ course: COURSE_TITLE }));
    expect(stub.calls).toEqual([
      { uc: 'getCourse', input: { courseId: COURSE_ID } },
    ]);
  });

  test.each(['by_user', 'declined'] as const)(
    'причина %s — отказ NOT_ACTIVE, ничего не читается: уведомления нет',
    async (reason) => {
      const stub = readsOf();

      const result = await code.load({
        payload: abandonedPayloadOf(reason),
        read: stub.read,
      });

      expect(result).toEqual(err(QuestionnaireErrors.NOT_ACTIVE.make()));
      expect(stub.calls).toEqual([]);
    },
  );
});

describe('questionnaireClosed — курс', () => {
  test('в ownerInfo нет курса — данные пустые, курс не читается', async () => {
    const stub = readsOf();

    const result = await code.load({
      payload: abandonedPayloadOf('timeout', {}),
      read: stub.read,
    });

    expect(result).toStrictEqual(ok({}));
    expect(stub.calls).toEqual([]);
  });
});

describe('questionnaireClosed — ссылка', () => {
  test('курс есть — экран желания этого курса', () => {
    expect(
      code.links({ course: COURSE_TITLE }, abandonedPayloadOf('timeout')),
    ).toEqual([CourseWishScreenDef.at({ courseId: COURSE_ID })]);
  });

  test('курса в ownerInfo нет — ссылок нет', () => {
    expect(code.links({}, abandonedPayloadOf('timeout', {}))).toEqual([]);
  });
});

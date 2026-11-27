import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  ActivateStreamUcDef,
  CompleteStudentUcDef,
  CreateStreamUcDef,
  EnrollStudentUcDef,
  GetStudentByUserUcDef,
  StreamModuleDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import type { AnyEventDef } from 'dmg-core';
import { expectOk, testTrace } from 'dmg-core/testing';
import * as v from 'valibot';
import { AppController } from '../../src/controllers/app/app-controller';
import { CoursesController } from '../../src/controllers/courses/controller';
import { LearningController } from '../../src/controllers/learning/controller';
import { MentorController } from '../../src/controllers/mentor/controller';
import { StreamsController } from '../../src/controllers/streams/controller';
import type { U7BotActor } from '../../src/core/u7-bot-app-meta';
import { md } from '../../src/shared/markdown';
import { envelopeOf } from '../helpers/envelope-of';
import type { TestApp } from '../helpers/test-app';
import { createTestApp } from '../helpers/test-app';
import {
  createTestBotTransport,
  type TestBotTransport,
} from '../helpers/test-bot-transport';

/**
 * E2E механизма уведомлений:
 *   1) закрытие потока на последнем модуле → студенту «🎉 Курс завершён!»
 *      — UC complete-student, FR-6 #7c;
 *   2) закрытие на модуле с следующим → уведомления нет (кнопка 7a
 *      рендерится HubStory — покрыто юнит-тестами хаба).
 *
 * Доставку делает Def-подписка сторис `HubStory`. Стенд: TestApp +
 * TestBotTransport.
 */

const FIRST_MODULE = 'a0a0a0a0-a0a0-a0a0-a0a0-a0a0a0a0a0a0'; // JavaScript Основы
const LAST_MODULE = 'a1a1a1a1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'; // Алгоритмика (последняя фаза)

const MENTOR_TG = 1004;
const STUDENT_ADV_TG = 1007; // «Марина» (прошла a0a0a0a0)
const STUDENT_ACTIVE_TG = 1003; // «Студент» (active на e1e1e1e1, a0a0a0a0)

describe('E2E: адресные уведомления stories («Курс завершён»)', () => {
  let app: TestApp;
  let transport: TestBotTransport;
  let mentor: U7BotActor;
  let studentAdvanced: U7BotActor;
  let studentActive: U7BotActor;

  beforeAll(async () => {
    app = await createTestApp('user-notify-e2e');
    transport = createTestBotTransport(app, [
      new AppController('https://t.me/u7_school_group'),
      new StreamsController(),
      new LearningController(),
      new MentorController(),
      new CoursesController(),
    ]);
    mentor = await app.userByTelegramId(MENTOR_TG);
    studentAdvanced = await app.userByTelegramId(STUDENT_ADV_TG);
    studentActive = await app.userByTelegramId(STUDENT_ACTIVE_TG);
  });

  afterAll(async () => {
    await app.cleanup();
  });

  test('закрытие потока на последнем модуле → «🎉 Курс завершён!» (FR-6 #7c)', async () => {
    transport.reset();

    // 1. Ментор открывает поток на последнем модуле программы
    const stream = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        CreateStreamUcDef.command({
          title: 'Алгоритмика — Финальный поток',
          description: 'Последний модуль программы',
          moduleId: LAST_MODULE,
          startDate: Date.UTC(2026, 10, 1),
        }),
        mentor,
        testTrace(),
      ),
    );

    // 2. Студент, прошедший первый модуль, записывается (gate пройден)
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        EnrollStudentUcDef.command({ streamId: stream.streamId }),
        studentAdvanced,
        testTrace(),
      ),
    );
    const record = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentByUserUcDef.command({ userId: studentAdvanced.user.uuid }),
        mentor,
        testTrace(),
      ),
    );
    expect(record.streamId).toBe(stream.streamId);

    // 3. Ментор активирует поток — студент станет active с выданным шагом
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        ActivateStreamUcDef.command({ streamId: stream.streamId }),
        mentor,
        testTrace(),
      ),
    );

    // 4. Ментор завершает студента с исходом «прошёл»
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        CompleteStudentUcDef.command({
          streamId: stream.streamId,
          studentId: record.uuid,
          outcome: 'advanced',
        }),
        mentor,
        testTrace(),
      ),
    );

    // 5. Студенту доставлено поздравление с завершением курса
    const text = await transport.waitForMessage(STUDENT_ADV_TG);
    expect(text).toBeDefined();
    expect(text).toContain('Курс завершён');
    expect(text).toContain('Поздравляем');
  });

  test('закрытие на модуле с следующим → уведомления студенту нет (кнопка 7a)', async () => {
    transport.reset();

    // Студент f0f0f0f0 (e1e1e1e1, модуль a0a0a0a0) — есть следующий модуль
    const record = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentByUserUcDef.command({ userId: studentActive.user.uuid }),
        mentor,
        testTrace(),
      ),
    );

    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        CompleteStudentUcDef.command({
          streamId: record.streamId,
          studentId: record.uuid,
          outcome: 'advanced',
        }),
        mentor,
        testTrace(),
      ),
    );

    // Небольшая пауза: подписки шины синхронные, но доставка асинхронна
    await new Promise((r) => setTimeout(r, 200));

    // Текстового уведомления нет — оно приходит только при 7c/7d; HubStory
    // (стенд с LearningController) шлёт кнопочное приглашение 7a
    const toStudent = transport.api.sentMessages.filter(
      (m) => m.telegramId === STUDENT_ACTIVE_TG,
    );
    expect(toStudent.map((m) => m.text).join('\n')).toContain(
      'записаться на следующий',
    );
    expect(toStudent.some((m) => m.text.includes('Курс завершён'))).toBe(false);
  });

  // ── Прямые уведомления вместо `user.notified` ──

  test('P1-50: уведомление уходит через `proactiveSender.notify` — заголовок вида и без кнопок', async () => {
    const tgId = STUDENT_ACTIVE_TG;
    const expected: Array<['notify' | 'info' | 'warn', string]> = [
      ['notify', '🔔 *Уведомление:*'],
      ['info', 'ℹ️ *Информация:*'],
      ['warn', '⚠️ *Внимание:*'],
    ];

    for (const [kind, header] of expected) {
      transport.reset();
      await transport.transport.notify(tgId, {
        text: md`Текст вида ${kind}`,
        kind,
      });

      const sent = transport.api.sentMessages.at(-1);
      expect(sent?.telegramId).toBe(tgId);
      expect(sent?.text).toStartWith(header);
      expect(sent?.text).toContain(`Текст вида ${kind}`);
      // Ранее кнопки ставил NotifyStory — теперь их нет
      expect(sent?.keyboard).toBeUndefined();
    }
  });

  test('P1-51: событие на несуществующего адресата — тишина без исключения', async () => {
    transport.reset();

    publish(StudentEvents.completed, {
      studentId: 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0',
      userId: crypto.randomUUID(),
      streamId: 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1',
      moduleId: FIRST_MODULE,
      outcome: 'advanced',
    });

    await new Promise((r) => setTimeout(r, 200));
    expect(transport.api.sentMessages).toEqual([]);
  });

  test('P3-35: хаб подписан на student.completed — событие доходит до стори', async () => {
    transport.reset();

    publish(StudentEvents.completed, {
      studentId: 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0',
      userId: studentActive.user.uuid,
      streamId: 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1',
      moduleId: FIRST_MODULE,
      outcome: 'advanced',
    });

    const text = await transport.waitForMessage(STUDENT_ACTIVE_TG, {
      contains: 'Модуль завершён',
    });
    expect(text).toBeDefined();
    expect(text).toContain('Хочешь записаться на следующий');
  });

  test('P3-36: outcome=not_advanced — приглашение повторить тот же модуль', async () => {
    transport.reset();

    publish(StudentEvents.completed, {
      studentId: 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0',
      userId: studentActive.user.uuid,
      streamId: 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1',
      moduleId: FIRST_MODULE,
      outcome: 'not_advanced',
    });

    const text = await transport.waitForMessage(STUDENT_ACTIVE_TG, {
      contains: 'Модуль не пройден до конца',
    });
    expect(text).toBeDefined();

    // Кнопка ведёт в тот же модуль (wish → create-module-wish)
    const sent = transport.api.sentMessages.find(
      (m) => m.telegramId === STUDENT_ACTIVE_TG,
    );
    const retry = sent?.keyboard?.rows
      .flat()
      .find((b) => b.text.includes('Пройти модуль снова'));
    expect(retry).toBeDefined();
    expect(retry!.code).toStartWith('course:course-catalog:wish:');
    expect(retry!.code).toContain(FIRST_MODULE.slice(0, 8));
  });

  test('P3-37: advanced со следующим модулем → «🏁 Модуль завершён!» и кнопка на следующий', async () => {
    transport.reset();

    // Поток на первом модуле программы кидает событие completed(advanced) из UC
    const stream = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        CreateStreamUcDef.command({
          title: 'Основы JS — повторный запуск',
          description: 'Проверка ветки 7a',
          moduleId: FIRST_MODULE,
          startDate: Date.UTC(2026, 11, 1),
        }),
        mentor,
        testTrace(),
      ),
    );
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        EnrollStudentUcDef.command({ streamId: stream.streamId }),
        studentAdvanced,
        testTrace(),
      ),
    );
    const record = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentByUserUcDef.command({ userId: studentAdvanced.user.uuid }),
        mentor,
        testTrace(),
      ),
    );
    expect(record.streamId).toBe(stream.streamId);
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        ActivateStreamUcDef.command({ streamId: stream.streamId }),
        mentor,
        testTrace(),
      ),
    );
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        CompleteStudentUcDef.command({
          streamId: stream.streamId,
          studentId: record.uuid,
          outcome: 'advanced',
        }),
        mentor,
        testTrace(),
      ),
    );

    const text = await transport.waitForMessage(STUDENT_ADV_TG, {
      contains: 'Модуль завершён',
    });
    expect(text).toBeDefined();
    expect(text).toContain('Хочешь записаться на следующий');

    // Кнопка ведёт на следующий модуль программы (a1a1…)
    const sent = transport.api.sentMessages.find(
      (m) => m.telegramId === STUDENT_ADV_TG,
    );
    const next = sent?.keyboard?.rows.flat()[0];
    expect(next?.text).toBe('➡️ Следующий модуль');
    expect(next?.code).toStartWith('course:course-catalog:wish:');
    expect(next?.code).toContain(LAST_MODULE.slice(0, 8));
  });

  /** Публикует Def-событие под FQN (payload валидируется схемой Def). */
  function publish<E extends AnyEventDef>(
    event: E,
    payload: v.InferInput<E['payload']>,
  ): void {
    app.eventBus.publish(
      envelopeOf(event, v.parse(event.payload, payload) as never, {
        occurredAt: Date.now(),
        aggregateId: crypto.randomUUID(),
      }),
    );
  }
});

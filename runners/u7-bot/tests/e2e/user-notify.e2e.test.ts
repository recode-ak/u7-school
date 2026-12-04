import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { AppController } from '../../src/controllers/app/app-controller';
import { LearningController } from '../../src/controllers/learning/controller';
import { MentorController } from '../../src/controllers/mentor/controller';
import { md } from '../../src/shared/markdown';
import type { TestApp } from '../helpers/test-app';
import { createTestApp } from '../helpers/test-app';
import {
  createTestBotTransport,
  type TestBotTransport,
} from '../helpers/test-bot-transport';

/**
 * E2E механизма уведомлений: заголовки видов `notify`/`info`/`warn`
 * транспорта. Итог модуля студенту («Что дальше?», «Курс завершён») — теперь
 * уведомление `studyOutcome` модуля `streams`: его сценарии —
 * `study-outcome.e2e.test.ts`. Стенд: TestApp + TestBotTransport.
 */

const STUDENT_ACTIVE_TG = 1003; // «Студент» (active на e1e1e1e1, a0a0a0a0)

describe('E2E: заголовки видов уведомлений транспорта', () => {
  let app: TestApp;
  let transport: TestBotTransport;

  beforeAll(async () => {
    app = await createTestApp('user-notify-e2e');
    transport = createTestBotTransport(app, [
      new AppController('https://t.me/u7_school_group'),
      new LearningController(),
      new MentorController(),
    ]);
  });

  afterAll(async () => {
    await app.cleanup();
  });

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
});

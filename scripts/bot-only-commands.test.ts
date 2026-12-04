import { describe, expect, test } from 'bun:test';
import { CourseModuleDef } from '@u7-scl/domain/course/contract';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { AnyModuleDef, AnyUseCaseDef } from 'dmg-core';
import { BotOnlyCommands } from './bot-only-commands';

const uc = (module: AnyModuleDef, name: string): AnyUseCaseDef => {
  const def = module.useCases.find((d) => d.name === name);
  if (!def) throw new Error(`нет UC ${name}`);
  return def;
};

describe('BotOnlyCommands: команды, чей эффект в Telegram делает только бот', () => {
  const commands = BotOnlyCommands.openSchool();

  test('createStream — тема потока заводится только ботом', () => {
    expect(commands.botEventOf(uc(StreamModuleDef, 'createStream'))).toBe(
      'stream.stream.created',
    );
  });

  test('completeStream — 🏁, сообщение в тему и предупреждения выпускникам', () => {
    expect(commands.botEventOf(uc(StreamModuleDef, 'completeStream'))).toBe(
      'stream.stream.completed',
    );
  });

  test('completeStudent — через цепочку реакций доходит до приглашения peer-review, его доставляет бот', () => {
    expect(
      commands.botEventsOf(uc(StreamModuleDef, 'completeStudent')),
    ).toContain('peer-review.review-campaign.created');
  });

  test('чтение и команды без выхода в Telegram — разрешены', () => {
    for (const name of ['listStreams', 'getStream', 'editStream']) {
      expect(commands.botEventOf(uc(StreamModuleDef, name))).toBeUndefined();
    }
    expect(
      commands.botEventOf(uc(CourseModuleDef, 'listCourses')),
    ).toBeUndefined();
  });
});

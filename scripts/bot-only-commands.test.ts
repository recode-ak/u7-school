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

  test('completeStudent — через реакцию домена: приглашение peer-review доставляет бот', () => {
    // UC публикует и выбор «что дальше» (`nextPreferenceChosen`), а его первым
    // забирает реакция сообщества группы студентов — её эффект тоже только у бота.
    // Смысл проверки — «команда только для бота» — цел.
    expect(commands.botEventOf(uc(StreamModuleDef, 'completeStudent'))).toBe(
      'stream.student.nextPreferenceChosen',
    );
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

import { describe, expect, test } from 'bun:test';
import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import { UiIds } from 'dmg-ui';
import { OpenSchoolBotUiAppDef } from '../ui/open-school-bot.ui-app';
import {
  BRIDGE_PATHS,
  CONVERSATION_EXITS,
  LEGACY_EXIT_CODES,
} from './bridge.const';

// `LEGACY_EXIT_CODES` — порт выходов моста по D-UI-90: беседа отдаёт в старый
// механизм выходы исходов сторис приложения (школа, каталог курсов,
// приглашение, желания, отзывы), кроме тех, что исполняет сама
// (`CONVERSATION_EXITS`: «отзыв отправлен» и «обновлён»). Каждый выход
// исхода — ровно в одном из двух списков. Живёт в зоне моста: каналу
// `ui/` запрещено выходить относительным путём за свой каталог (D-OS-7).

const ids = new UiIds(OpenSchoolUiSetDef);

/** Выходы исходов сторис «экран → имена выходов»: ровно то, что должен знать порт. */
const exitsOfStories = (): Map<string, string[]> => {
  const exits = new Map<string, string[]>();
  for (const story of OpenSchoolBotUiAppDef.stories) {
    for (const outcome of Object.values(story.outcomes)) {
      for (const exit of outcome.exits) {
        const id = ids.screen(exit.screen);
        const names = exits.get(id) ?? [];
        if (!names.includes(exit.name)) names.push(exit.name);
        exits.set(id, names);
      }
    }
  }
  return exits;
};

/** Имена выходов экрана в обоих списках моста: старый механизм и беседа. */
const bridgeNames = (id: string): string[] => [
  ...(LEGACY_EXIT_CODES.get(id)?.keys() ?? []),
  ...(CONVERSATION_EXITS.get(id) ?? []),
];

describe('порт моста `LEGACY_EXIT_CODES` и `CONVERSATION_EXITS`', () => {
  test('вместе покрывают ровно экраны выходов исходов сторис приложения', () => {
    const exits = exitsOfStories();

    expect(
      [
        ...new Set([...LEGACY_EXIT_CODES.keys(), ...CONVERSATION_EXITS.keys()]),
      ].toSorted(),
    ).toEqual([...exits.keys()].toSorted());
  });

  test('объединение имён выходов по каждому экрану равно именам выходов исходов', () => {
    const exits = exitsOfStories();

    for (const [id, names] of exits) {
      expect(bridgeNames(id).toSorted()).toEqual(names.toSorted());
    }
  });

  test('выход не лежит в обоих списках: старому механизму или беседе, не обоим', () => {
    for (const [id, codes] of LEGACY_EXIT_CODES) {
      const own = CONVERSATION_EXITS.get(id) ?? new Set<string>();

      expect([...codes.keys()].filter((name) => own.has(name))).toEqual([]);
    }
  });
});

describe('пути-якоря моста `BRIDGE_PATHS`', () => {
  test('шесть якорей: школа, курсы, отзывы, потоки, учёба и менторинг — по одному пути на мост-контроллер', () => {
    expect([...BRIDGE_PATHS].toSorted()).toEqual([
      'course/bridge',
      'learning/bridge',
      'mentor/bridge',
      'peer-review/bridge',
      'school/bridge',
      'stream/bridge',
    ]);
  });
});

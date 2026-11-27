import { describe, expect, test } from 'bun:test';
import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import { UiIds } from 'dmg-ui';
import { OpenSchoolBotUiAppDef } from '../ui/open-school-bot.ui-app';
import { LEGACY_EXIT_CODES } from './bridge.const';

// `LEGACY_EXIT_CODES` — порт выходов моста по D-UI-90: беседа отдаёт в старый
// механизм ровно выходы исходов сторис приложения (школа, каталог курсов,
// приглашение, желания курса и модуля). Живёт в зоне моста: каналу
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

describe('порт моста `LEGACY_EXIT_CODES`', () => {
  test('покрывает ровно экраны выходов исходов сторис приложения', () => {
    const exits = exitsOfStories();

    expect([...LEGACY_EXIT_CODES.keys()].toSorted()).toEqual(
      [...exits.keys()].toSorted(),
    );
  });

  test('имена выходов по каждому экрану совпадают с именами выходов исходов', () => {
    const exits = exitsOfStories();

    for (const [id, codes] of LEGACY_EXIT_CODES) {
      expect([...codes.keys()].toSorted()).toEqual(
        (exits.get(id) ?? []).toSorted(),
      );
    }
  });
});

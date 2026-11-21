import { describe, expect, test } from 'bun:test';
import { ExploreSchoolStoryDef, OpenSchoolUiSetDef } from '@u7-scl/ui';
import { UiIds } from 'dmg-ui';
import { LEGACY_EXIT_CODES } from './bridge.const';

// `LEGACY_EXIT_CODES` — порт выходов моста по D-UI-90: беседа отдаёт в старый
// механизм ровно выходы исходов сторис школы. Живёт в зоне моста: каналу
// `ui/` запрещено выходить относительным путём за свой каталог (D-OS-1).

const ids = new UiIds(OpenSchoolUiSetDef);

/** Выходы исходов сторис «экран → имена выходов»: ровно то, что должен знать порт. */
const exitsOfStory = (): Map<string, string[]> => {
  const exits = new Map<string, string[]>();
  for (const outcome of Object.values(ExploreSchoolStoryDef.outcomes)) {
    for (const exit of outcome.exits) {
      const id = ids.screen(exit.screen);
      exits.set(id, [...(exits.get(id) ?? []), exit.name]);
    }
  }
  return exits;
};

describe('порт моста `LEGACY_EXIT_CODES`', () => {
  test('покрывает ровно экраны выходов исходов сторис школы', () => {
    const exits = exitsOfStory();

    expect([...LEGACY_EXIT_CODES.keys()].toSorted()).toEqual(
      [...exits.keys()].toSorted(),
    );
  });

  test('имена выходов по каждому экрану совпадают с именами выходов исходов', () => {
    const exits = exitsOfStory();

    for (const [id, codes] of LEGACY_EXIT_CODES) {
      expect([...codes.keys()].toSorted()).toEqual(
        (exits.get(id) ?? []).toSorted(),
      );
    }
  });
});

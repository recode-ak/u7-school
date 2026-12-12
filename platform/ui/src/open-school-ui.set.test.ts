import { describe, expect, test } from 'bun:test';
import type { ScreenExit } from 'dmg-ui';
import { OpenSchoolUiSetDef } from './open-school-ui.set';

// Выход «в главное меню» — навигация: меню само говорит, где человек, и
// заметка выхода перед ним лишняя (D-UI-162). Защищает и экраны, которые
// появятся: новый выход `mainMenu` без `note: false` вернёт строки «В главное
// меню / Открываю главное меню.» над меню.

describe('набор UI платформы', () => {
  test('выход mainMenu любого экрана — без заметки', () => {
    const exits = OpenSchoolUiSetDef.modules
      .flatMap((module) => module.screens)
      .flatMap((screen) =>
        Object.values<ScreenExit>(screen.exits)
          .filter((exit) => exit.name === 'mainMenu')
          .map((exit) => ({ screen: screen.name, note: exit.note })),
      );

    expect(exits.length).toBeGreaterThan(0);
    expect(exits.filter((exit) => exit.note)).toEqual([]);
  });
});

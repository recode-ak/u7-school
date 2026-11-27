import { expect, mock } from 'bun:test';
import { type Command, ok, UserCaller } from 'dmg-core';

/** Отказ UC в моке: ответ-значение, которое `dmgDispatch` превращает в `err`. */
export class Refusal {
  constructor(
    readonly error: {
      code: string;
      kind: string;
      label: string;
      payload?: unknown;
    },
  ) {}
}

/** Отказ домена с кодом (`Result.err`) вместо успешного ответа. */
export const refuse = (
  code: string,
  kind = 'conflict',
  payload?: unknown,
  label = code,
) => new Refusal({ code, kind, label, payload });

/** Ответы UC модулей DMG в моках stories: имя UC → (вход) → значение. */
export type UcAnswers = Record<
  string,
  (input: unknown, caller: { subject(): { uuid: string } }) => unknown
>;

/**
 * Мок `appApi.dispatch`: команда отвечает `ok(...)` по имени UC; UC без
 * ответа — ошибка теста. `modules` — допустимые модули.
 */
export function dispatchOver(answers: UcAnswers, modules: readonly unknown[]) {
  return mock(
    async (
      module: unknown,
      command: Command,
      caller: { subject(): { uuid: string } },
    ) => {
      expect(modules).toContain(module);
      const answer = answers[command.uc];
      if (!answer) throw new Error(`Нет ответа на UC DMG: ${command.uc}`);
      const value = answer(command.input, caller);
      return value instanceof Refusal
        ? { ok: false as const, error: value.error }
        : ok(value);
    },
  );
}

/** Резолвер `Caller` приложения (D-50) для `dispatchUc` stories. */
export const testCallers = {
  resolve: async (uuid: string | undefined) =>
    new UserCaller({ uuid } as never),
};

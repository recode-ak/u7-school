import * as v from 'valibot';
import type { LegacyExitCode } from './bridge.types';

/**
 * Код выхода беседы по полю-идентификатору данных выхода: данные проходят
 * схему выхода экрана, поле — строка. Данных нет или не по схеме — выход
 * не принят (`undefined`).
 */
export class ExitCodeById {
  private constructor(
    private readonly schema: v.GenericSchema | undefined,
    private readonly field: string,
    private readonly code: (id: string) => string,
  ) {}

  static of(
    schema: v.GenericSchema | undefined,
    field: string,
    code: (id: string) => string,
  ): LegacyExitCode {
    const exit = new ExitCodeById(schema, field, code);
    return (data) => exit.resolve(data);
  }

  private resolve(data: unknown): string | undefined {
    if (this.schema === undefined) return undefined;
    const parsed = v.safeParse(this.schema, data);
    if (!parsed.success) return undefined;
    const withId = v.safeParse(
      v.looseObject({ [this.field]: v.string() }),
      parsed.output,
    );
    return withId.success
      ? this.code(withId.output[this.field] ?? '')
      : undefined;
  }
}

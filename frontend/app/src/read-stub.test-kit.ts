import type { AnyUseCaseDef, DomainError, Result } from 'dmg-core';

/**
 * Подмена порта чтения уведомления: `load({ payload, read })` получает
 * заготовленный ответ по имени UC, вызовы запоминаются для проверки состава
 * чтений.
 */
export class ReadStub {
  readonly calls: { readonly uc: string; readonly input: unknown }[] = [];
  private readonly answers = new Map<string, Result<unknown, DomainError>>();

  answer(uc: AnyUseCaseDef, result: Result<unknown, DomainError>): this {
    this.answers.set(uc.name, result);
    return this;
  }

  /** Порт для `load({ payload, read })`. */
  readonly read = (async (uc: AnyUseCaseDef, input: unknown) => {
    this.calls.push({ uc: uc.name, input });
    const result = this.answers.get(uc.name);
    if (result === undefined)
      throw new Error(`ReadStub: нет ответа на ${uc.name}`);
    return result;
  }) as never;
}

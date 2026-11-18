import type { Logger } from 'dmg-core/app';

/**
 * Сетевой шаг старта: сбой не выносит наружу исходную ошибку — в ней бывает
 * адрес Bot API с токеном, а Bun печатает такие поля. В лог идёт только имя
 * ошибки, наружу — бросок с фиксированным текстом без причины.
 */
export class StartGuard {
  static async run<T>(
    logger: Logger,
    step: string,
    action: () => Promise<T>,
  ): Promise<T> {
    try {
      return await action();
    } catch (error) {
      const message = `сбой на старте: ${step}`;
      logger.error('main', message, {
        name: error instanceof Error ? error.name : typeof error,
      });
      throw new Error(message);
    }
  }
}

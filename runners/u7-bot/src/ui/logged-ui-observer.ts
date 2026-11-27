import type { Logger } from 'dmg-core/app';
import type { UiObserver, UiRecord } from 'dmg-ui';

/**
 * Наблюдатель UI бота: дефект кода экрана (бросок в загрузке, действии или
 * представлении) — в лог уровнем `error`. Человек видит «Внутренняя ошибка»,
 * а без записи причины не найти. Текст дефекта безопасен (`CodeDefect.textOf`
 * пакета): данных экрана в нём нет. Остальные записи — ход экрана, в лог не идут.
 */
export class LoggedUiObserver implements UiObserver {
  constructor(private readonly logger: Logger) {}

  record(entry: UiRecord): void {
    if (entry.kind !== 'defect') return;
    this.logger.error('dmg-ui', entry.text, {
      node: entry.node,
      ...(entry.instance === undefined ? {} : { instance: entry.instance }),
      correlationId: entry.trace.correlationId,
    });
  }
}

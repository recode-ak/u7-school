import { PersonLabel } from '@u7-scl/fe-app';
import type { PersonVo } from '@u7-scl/ui';
import { Availability } from 'dmg-ui';

/**
 * Можно ли писать человеку через бота — как это видит экран; единственное
 * место решения и фразы причины, виды берут их из доступности действия.
 * `blocked` отключает действие, `open` и неизвестный признак (старые записи,
 * гости) оставляют доступным.
 *
 * Отклонение от DOM-18: решение читает поле записи `directChannel`, а не
 * спрашивает агрегат. UI не создаёт `Ar`; правило хозяина — в домене, он же
 * перепроверяет каждую отправку, расхождение ловит `RECIPIENT_UNREACHABLE`.
 *
 * @see ./direct-channel-gate.test.ts
 */
export class DirectChannelGate {
  private constructor(private readonly person: PersonVo) {}

  /** Шлюз для человека `person` из данных экрана. */
  static of(person: PersonVo): DirectChannelGate {
    return new DirectChannelGate(person);
  }

  /** Доступность «Написать»: закрыл бота — отключено, в причине имя человека. */
  availability(): Availability {
    return this.person.directChannel === 'blocked'
      ? Availability.disabled(
          `${PersonLabel.of(this.person)} остановил(а) бота — сообщение не дойдёт`,
        )
      : Availability.yes();
  }
}

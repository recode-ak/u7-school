import { describe, expect, test } from 'bun:test';
import { toJsonSchema } from 'dmg-core';
import { StudentState } from './student.state';

// Служебные поля (`F.service`): значение человеку не показывается, нужно
// приложению для отсева повторов. Метки читаем из JSON Schema — её видят
// граф и `docs/state`.
type Node = {
  service?: boolean;
  properties?: Record<string, Node>;
  items?: Node;
};

describe('student: служебные поля F.service', () => {
  const props = (toJsonSchema(StudentState) as Node).properties ?? {};

  test('state: notices (маркеры уведомлений о бездействии)', () => {
    expect(props.notices?.service).toBe(true);
  });

  test('state: studySessions[].remindersSent (последнее напоминание)', () => {
    expect(props.studySessions?.items?.properties?.remindersSent?.service).toBe(
      true,
    );
  });
});

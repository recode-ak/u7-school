import { describe, expect, test } from 'bun:test';
import { toJsonSchema } from 'dmg-core';
import { StudentState } from './student.state';

// Вложенные служебные поля (`F.service`): снимок `docs/state` показывает
// «Служебные поля» только верхнего уровня (`notices` — там), вложенное
// (`studySessions[].remindersSent`) не показывает. Метки читаем из JSON Schema.
type Node = {
  service?: boolean;
  properties?: Record<string, Node>;
  items?: Node;
};

describe('student: служебные поля F.service', () => {
  const props = (toJsonSchema(StudentState) as Node).properties ?? {};

  test('state: studySessions[].remindersSent (последнее напоминание)', () => {
    expect(props.studySessions?.items?.properties?.remindersSent?.service).toBe(
      true,
    );
  });
});

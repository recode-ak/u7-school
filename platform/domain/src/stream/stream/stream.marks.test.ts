import { describe, expect, test } from 'bun:test';
import { toJsonSchema } from 'dmg-core';
import { StreamState } from './stream.state';

// Вложенное служебное поле (`F.service`): снимок `docs/state` показывает у
// `topic` лишь «внутри: служебное» без имени поля (верхние `enrollmentKeyChangedAt`
// и т. п. — в «Служебных полях» страницы агрегата, здесь не проверяются).
describe('stream: служебные поля F.service', () => {
  type Node = { service?: boolean; properties?: Record<string, Node> };
  const props = (toJsonSchema(StreamState) as Node).properties ?? {};

  test('служебное: topic.announcedAt (отсев повторного напоминания)', () => {
    expect(props.topic?.properties?.announcedAt?.service).toBe(true);
  });
});

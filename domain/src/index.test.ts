import { expect, test } from 'bun:test';
import { U7SchoolAppDef } from './u7-school.app';

test('пакет @u7-scl/domain загружается', async () => {
  const api = await import('@u7-scl/domain');
  expect(api).toBeDefined();
});

test('вход пакета отдаёт AppDef школы', async () => {
  const api = await import('@u7-scl/domain');
  expect(api.U7SchoolAppDef).toBe(U7SchoolAppDef);
});

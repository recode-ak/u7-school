import { describe, expect, test } from 'bun:test';
import { formatNavAddress, parseNavAddress } from './types';

describe('NavLevel & NavAddress (Ядро drill-down)', () => {
  describe('formatNavAddress & parseNavAddress', () => {
    test('root адрес без id', () => {
      const addr = formatNavAddress('nav-tree', 'root');
      expect(addr).toBe('nav-tree:root');

      const parsed = parseNavAddress(addr);
      expect(parsed).toEqual({
        prefix: 'nav-tree',
        level: 'root',
      });
    });

    test('адрес с id сущности (UUID)', () => {
      const uuid = 'b8c0a876-1234-4567-8901-abcdef123456';
      const addr = formatNavAddress('nav-tree', 'lesson', uuid);
      expect(addr).toBe(`nav-tree:lesson:${uuid}`);

      const parsed = parseNavAddress(addr);
      expect(parsed).toEqual({
        prefix: 'nav-tree',
        level: 'lesson',
        id: uuid,
      });
    });

    test('парсинг произвольного префикса со двоеточиями', () => {
      const uuid = '11111111-2222-3333-4444-555555555555';
      const addr = formatNavAddress('stream:view-stream:program', 'step', uuid);
      expect(addr).toBe(`stream:view-stream:program:step:${uuid}`);

      const parsed = parseNavAddress(addr);
      expect(parsed).toEqual({
        prefix: 'stream:view-stream:program',
        level: 'step',
        id: uuid,
      });
    });

    test('невалидный адрес возвращает null', () => {
      expect(parseNavAddress('')).toBeNull();
      expect(parseNavAddress('singleword')).toBeNull();
    });
  });
});

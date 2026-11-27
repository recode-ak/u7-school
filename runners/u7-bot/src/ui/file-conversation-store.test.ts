import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ConversationSnapshot } from 'dmg-ui/chat-ui';
import { FileConversationStore } from './file-conversation-store';

// Снимки бесед в файлах: имя — sha256 собеседника, запись через временный
// файл и rename, битый файл — `null` (пакет начнёт новую беседу).

const PEER = '7350001234';

const snapshot = (person: string): ConversationSnapshot => ({
  version: 1,
  person,
  serial: 3,
  refs: [],
  seen: ['r-1'],
});

describe('FileConversationStore', () => {
  let root: string;
  let dir: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'file-conversation-store-'));
    dir = join(root, 'conversations', 'open-school-bot');
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  test('save, затем load новым экземпляром на том же каталоге — тот же снимок', async () => {
    await new FileConversationStore(dir).save(PEER, snapshot('u-1'));

    const loaded = await new FileConversationStore(dir).load(PEER);

    expect(loaded).toEqual(snapshot('u-1'));
  });

  test('нет файла — undefined, каталог не создан', async () => {
    const loaded = await new FileConversationStore(dir).load(PEER);

    expect(loaded).toBeUndefined();
    expect(existsSync(dir)).toBe(false);
  });

  test('битый JSON — null, без броска', async () => {
    const store = new FileConversationStore(dir);
    await store.save(PEER, snapshot('u-1'));
    const [file] = await readdir(dir);
    await writeFile(join(dir, file ?? ''), '{ не json');

    expect(await store.load(PEER)).toBeNull();
  });

  test('собеседника нет в имени файла: одно имя из 64 hex и .json', async () => {
    await new FileConversationStore(dir).save(PEER, snapshot('u-1'));

    const names = await readdir(dir);

    expect(names).toHaveLength(1);
    expect(names[0]).toMatch(/^[0-9a-f]{64}\.json$/);
    expect(names[0]).not.toContain(PEER);
  });

  test('peer с обходом пути — файл остаётся внутри каталога', async () => {
    await new FileConversationStore(dir).save('../x', snapshot('u-1'));

    expect(await readdir(dir)).toHaveLength(1);
    expect(await readdir(join(root, 'conversations'))).toEqual([
      'open-school-bot',
    ]);
    expect(existsSync(join(root, 'x'))).toBe(false);
  });

  test('после save нет временных файлов, повторный save перезаписывает', async () => {
    const store = new FileConversationStore(dir);

    await store.save(PEER, snapshot('u-1'));
    await store.save(PEER, snapshot('u-2'));

    const names = await readdir(dir);
    expect(names).toHaveLength(1);
    expect(names.some((name) => name.endsWith('.tmp'))).toBe(false);
    const file = await readFile(join(dir, names[0] ?? ''), 'utf8');
    expect(JSON.parse(file)).toEqual(snapshot('u-2'));
  });

  test('снимок прежней версии dmg-ui (version 1, refs action, экран хаба школы) читается без потерь', async () => {
    const legacy = {
      version: 1,
      person: '44444444-4444-4444-4444-444444444444',
      serial: 1,
      refs: [
        {
          ref: 'ksmzf1',
          kind: 'action',
          screen: 1,
          revision: 1,
          action: 'streams',
          label: '📚 Потоки',
        },
        {
          ref: 'ksmzf4',
          kind: 'action',
          screen: 1,
          revision: 1,
          action: 'mainMenu',
          label: '↩️ Главное меню',
        },
      ],
      seen: ['270309090', 'bridge:270309092'],
      screen: {
        serial: 1,
        instance: {
          address: { screen: 'openSchoolUi/school/schoolHub', params: {} },
          revision: 1,
        },
        shown:
          'f2604bf0aea5996707d79cc49cd6bc8c80ed98dcb9a58ff46e0dbfd2cdf7515a',
        page: 0,
        handles: ['2728'],
        message: {
          kind: 'text',
          text: [
            { text: '🏫 U7 School', styles: ['bold'] },
            {
              text: '👥 Сообщество школы',
              styles: [],
              link: 'https://t.me/+31g_Pw1AWfQ1YjQy',
            },
          ],
          options: [
            { ref: 'ksmzf1', label: '📚 Потоки' },
            { ref: 'ksmzf4', label: '↩️ Главное меню' },
          ],
        },
      },
    };
    const store = new FileConversationStore(dir);
    await store.save(PEER, snapshot('u-1'));
    const [file] = await readdir(dir);
    await writeFile(join(dir, file ?? ''), JSON.stringify(legacy));

    expect(await store.load(PEER)).toEqual(legacy as ConversationSnapshot);
  });
});

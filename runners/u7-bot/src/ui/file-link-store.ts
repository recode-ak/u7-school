import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { AddressJson } from 'dmg-ui';
import { LINK_CODE, type LinkStore } from 'dmg-ui/chat-ui';

/**
 * Ссылки на экраны в файлах: `<код>.json` с адресом. Код — имя файла, поэтому
 * формат `LINK_CODE` проверяет и хранилище (его зовут и мимо беседы). Запись —
 * во временный файл с уникальным суффиксом и `rename`. Предела и срока нет: в хранилище попадает
 * только адрес живого экрана.
 */
export class FileLinkStore implements LinkStore {
  constructor(private readonly dir: string) {}

  /** Не по формату, нет файла и битый JSON — `undefined`; иной сбой чтения — бросок. */
  async get(code: string): Promise<AddressJson | undefined> {
    if (!LINK_CODE.test(code)) return undefined;
    let text: string;
    try {
      text = await readFile(this.file(code), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw error;
    }
    try {
      return JSON.parse(text) as AddressJson;
    } catch {
      return undefined;
    }
  }

  /** Код не по формату — бросок, ничего не записано. */
  async put(code: string, address: AddressJson): Promise<void> {
    if (!LINK_CODE.test(code)) {
      throw new Error('FileLinkStore: код не по формату LINK_CODE');
    }
    await mkdir(this.dir, { recursive: true });
    const file = this.file(code);
    const temp = `${file}.${process.pid}.${randomUUID()}.tmp`;
    await writeFile(temp, JSON.stringify(address));
    await rename(temp, file);
  }

  private file(code: string): string {
    return join(this.dir, `${code}.json`);
  }
}

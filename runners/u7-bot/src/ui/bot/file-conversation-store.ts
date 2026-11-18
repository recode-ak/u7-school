import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ConversationSnapshot, ConversationStore } from 'dmg-ui/chat-ui';

/**
 * Снимки бесед в файлах: один файл на собеседника, имя — sha256 собеседника
 * (путь безопасен при любом значении). Запись — во временный файл и `rename`.
 */
export class FileConversationStore implements ConversationStore {
  constructor(private readonly dir: string) {}

  /** Нет файла — `undefined`; битый JSON — `null`; иной сбой чтения — бросок. */
  async load(peer: string): Promise<unknown> {
    let text: string;
    try {
      text = await readFile(this.file(peer), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw error;
    }
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  async save(peer: string, snapshot: ConversationSnapshot): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    const file = this.file(peer);
    await writeFile(`${file}.tmp`, JSON.stringify(snapshot));
    await rename(`${file}.tmp`, file);
  }

  private file(peer: string): string {
    const hash = createHash('sha256').update(peer).digest('hex');
    return join(this.dir, `${hash}.json`);
  }
}

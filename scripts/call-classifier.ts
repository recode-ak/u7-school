import type { CallClass, ToolCall } from './agent-trails.types.ts';
import type { GraphIdSet } from './graph-id-set.ts';

/** `dmg-core` или `cli/main.ts` с подкомандой запроса к графу. */
const QUERY = /(?:dmg-core|cli\/main\.ts)\s+(?:show|impact|who-calls)(?:\s|$)/;
const GREP_START = /^(?:grep|egrep|fgrep|rg)(?:\s|$)/;
const WORD_SPLIT = /[^\w/.-]+/;
/** Каталог `docs/state`, а не файл с тем же началом (файл `state-docs.ts` в каталоге `docs/` кода `dmg-core`). */
const STATE_DIR = /docs\/state(?![\w.-])/;
/** Инструменты, чьи пути и команды считаются обходом. */
const OBSERVING = new Set(['Read', 'Grep', 'Glob', 'Bash']);

/**
 * Классификатор вызова: запрос к графу, обход (чтение `docs/state`, `graph.json`,
 * `grep` по id графа) или прочее. Приоритет: запрос выше обхода.
 * @see call-classifier.test.ts
 */
export class CallClassifier {
  constructor(private readonly ids: GraphIdSet) {}

  classify(call: ToolCall): CallClass {
    if (
      call.name === 'Bash' &&
      QUERY.test(CallClassifier.str(call, 'command'))
    ) {
      return { kind: 'запрос' };
    }
    if (!OBSERVING.has(call.name)) return { kind: 'прочее' };
    const haystack = ['file_path', 'path', 'glob', 'command']
      .map((key) => CallClassifier.str(call, key))
      .join('\n');
    if (call.name === 'Glob') {
      return this.byPath(`${haystack}\n${CallClassifier.str(call, 'pattern')}`);
    }
    const byPath = this.byPath(haystack);
    if (byPath.kind === 'обход') return byPath;
    return this.hasIdSearch(call) ? { kind: 'обход', via: 'id' } : byPath;
  }

  private byPath(text: string): CallClass {
    if (STATE_DIR.test(text)) return { kind: 'обход', via: 'state' };
    if (text.includes('graph.json')) return { kind: 'обход', via: 'graph' };
    return { kind: 'прочее' };
  }

  private hasIdSearch(call: ToolCall): boolean {
    if (call.name === 'Grep') {
      return this.hasIdWord(CallClassifier.str(call, 'pattern'));
    }
    if (call.name !== 'Bash') return false;
    return CallClassifier.segments(CallClassifier.str(call, 'command'))
      .map((segment) => segment.trim())
      .some((segment) => GREP_START.test(segment) && this.hasIdWord(segment));
  }

  private hasIdWord(text: string): boolean {
    return text
      .split(WORD_SPLIT)
      .some(
        (word) => this.ids.has(word) || this.ids.has(word.replace(/\.$/, '')),
      );
  }

  private static str(call: ToolCall, key: string): string {
    const value = call.input[key];
    return typeof value === 'string' ? value : '';
  }

  /**
   * Сегменты команды: делят `;`, `&&`, `||`, `|`, перевод строки; внутри '…' и "…"
   * и после `\` разделители не действуют.
   */
  private static segments(command: string): string[] {
    const result: string[] = [];
    let current = '';
    let quote = '';
    for (let i = 0; i < command.length; i++) {
      const ch = command[i] ?? '';
      if ((quote === '' && ch === '\\') || (quote === '"' && ch === '\\')) {
        current += ch + (command[++i] ?? '');
      } else if (quote !== '') {
        if (ch === quote) quote = '';
        current += ch;
      } else if (ch === "'" || ch === '"') {
        quote = ch;
        current += ch;
      } else if (ch === ';' || ch === '|' || ch === '\n') {
        result.push(current);
        current = '';
      } else if (ch === '&' && command[i + 1] === '&') {
        result.push(current);
        current = '';
        i++;
      } else {
        current += ch;
      }
    }
    result.push(current);
    return result.map((segment) => segment.trim());
  }
}

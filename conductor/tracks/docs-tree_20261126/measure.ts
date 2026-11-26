// Замер пути входа агента (ФР-8): файлы, которые агент обязан прочесть до нужного листа, и их объём.
// Метод один на трек: токены ≈ символы / 3,5. Файл читается целиком; запись реестра (`путь@ID`) — только сама запись.
// Запуск из корня u7-school: `bun conductor/tracks/docs-tree_20261126/measure.ts [tasks.json]`.
// Без аргумента — пути «до» (Ф1) ниже, но по сегодняшним файлам: число «до» (62 693) воспроизводится только на базовых
// файлах (u7-school `d70e209`, `dmg-core` `v0.9.1`, `dmg-ui` `v0.7.1`, `git archive`). «После» (Ф11) — `measure-after.json`.

type Task = { name: string; path: string[]; leaf: string[] };

const BEFORE: Task[] = [
  {
    name: 'Добавить UC (dmg-api-author)',
    path: [
      'AGENTS.md',
      '.claude/agents/dmg-api-author.md',
      '.claude/skills/architecture/SKILL.md',
      '.claude/skills/dmg-architecture/SKILL.md',
      'node_modules/dmg-core/docs/guides/index.md',
    ],
    leaf: ['node_modules/dmg-core/docs/guides/use-case.md'],
  },
  {
    name: 'Экран сторис (dmg-ui-author)',
    path: [
      'AGENTS.md',
      '.claude/agents/dmg-ui-author.md',
      '.claude/skills/architecture/SKILL.md',
      'node_modules/dmg-ui/llms.txt',
    ],
    leaf: ['node_modules/dmg-ui/docs/guides/story-screen-notification.md'],
  },
  {
    name: 'UX-сценарий постановки (оркестратор, conductor-newtrack)',
    path: [
      'AGENTS.md',
      '.claude/skills/conductor-newtrack/SKILL.md',
      'conductor/product-guidelines.md',
      'conductor/architecture/agents.md',
      'conductor/architecture/decisions.md@D-OS-8',
      'node_modules/dmg-ui/llms.txt',
    ],
    leaf: ['node_modules/dmg-ui/docs/guides/story-screen-notification.md'],
  },
  {
    name: 'Ревью среза UI (dmg-reviewer)',
    path: [
      'AGENTS.md',
      '.claude/agents/dmg-reviewer.md',
      '.claude/skills/architecture/SKILL.md',
      'node_modules/dmg-ui/llms.txt',
      'conductor/architecture/decisions.md@D-OS-7',
    ],
    leaf: ['node_modules/dmg-ui/docs/guides/story-screen-notification.md'],
  },
  {
    name: 'Новый канал (dmg-ui-author)',
    path: [
      'AGENTS.md',
      '.claude/agents/dmg-ui-author.md',
      '.claude/skills/architecture/SKILL.md',
      'node_modules/dmg-ui/llms.txt',
    ],
    leaf: ['node_modules/dmg-ui/docs/guides/channel-package.md'],
  },
];

const TOKENS_PER_CHAR = 1 / 3.5;

/** Запись реестра: абзац `**ID. …**` или заголовок с ID — до следующей записи или заголовка не глубже. */
function record(text: string, id: string): string {
  const lines = text.split('\n');
  const esc = id.replace(/[-.]/g, '\\$&');
  const start = lines.findIndex((l) =>
    new RegExp(`^(#+ |\\*\\*)${esc}[.:]`).test(l),
  );
  if (start < 0) throw new Error(`нет записи ${id}`);
  const level = /^(#+) /.exec(lines[start] ?? '')?.[1]?.length;
  let end = start + 1;
  for (; end < lines.length; end++) {
    const l = lines[end] ?? '';
    if (level) {
      const h = /^(#+) /.exec(l)?.[1]?.length;
      if (h && h <= level) break;
    } else if (/^\*\*[A-Z]+(-[A-Z]+)*-\d+[.:]/.test(l) || /^#+ /.test(l)) break;
  }
  return lines.slice(start, end).join('\n');
}

async function size(ref: string): Promise<{ lines: number; chars: number }> {
  const [file = ref, id] = ref.split('@');
  const full = await Bun.file(file).text();
  const text = id ? record(full, id) : full;
  return { lines: text.split('\n').length, chars: [...text].length };
}

const tok = (chars: number) => Math.round(chars * TOKENS_PER_CHAR);

const arg = Bun.argv[2];
const tasks: Task[] = arg ? await Bun.file(arg).json() : BEFORE;
let total = 0;
for (const t of tasks) {
  console.log(`\n## ${t.name}`);
  let sum = 0;
  for (const ref of t.path) {
    const s = await size(ref);
    sum += s.chars;
    console.log(`| ${ref} | ${s.lines} | ${tok(s.chars)} |`);
  }
  let leaf = 0;
  for (const ref of t.leaf) {
    const s = await size(ref);
    leaf += s.chars;
    console.log(`| лист: ${ref} | ${s.lines} | ${tok(s.chars)} |`);
  }
  total += sum;
  console.log(
    `Путь: файлов — ${t.path.length}, токенов ≈ ${tok(sum)}; лист ≈ ${tok(leaf)}; с листом ≈ ${tok(sum + leaf)}`,
  );
}
console.log(`\nИтого по путям (без листов) ≈ ${tok(total)} токенов`);

export {};

import { describe, expect, it } from 'bun:test';
import { TextCopyScanner } from './text-copy-scanner';

// Копия текста между фронт-модулями канала (D-OS-20): одинаковый литерал с
// кириллицей от 12 знаков в `frontend/<m>/chat/src` двух модулей — нарушение;
// известная копия (запись долга) — нет, пока она копия. Файлы в памяти; тест
// фиксирует `path:line`, ID и модули, формулировку «почему» — нет.

const file = (path: string, text: string) => ({ path, text });

const COURSES = 'frontend/courses/chat/src/shared/a.view.ts';
const LEARNING = 'frontend/learning/chat/src/shared/b.view.ts';
const LEARNING_2 = 'frontend/learning/chat/src/shared/c.view.ts';

const TEXT = '⚠️ Урок не найден или недоступен';

const scan = (
  files: { path: string; text: string }[],
  known: readonly string[] = [],
) => new TextCopyScanner(known).check(files);

describe('TextCopyScanner: копии', () => {
  it('тот же текст в двух модулях — одно нарушение D-OS-20 у первого места, с обоими модулями', () => {
    const lines = scan([
      file(COURSES, `const a = 1;\ntext.line('${TEXT}');`),
      file(LEARNING, `text.line("${TEXT}");`),
    ]);

    expect(lines).toHaveLength(1);
    expect(lines[0]).toStartWith(`${COURSES}:2: `);
    expect(lines[0]).toContain('D-OS-20');
    expect(lines[0]).toContain('courses');
    expect(lines[0]).toContain('learning');
  });

  it('шаблон без подстановок — тоже текст; с подстановкой — нет', () => {
    const copied = scan([
      file(COURSES, `x(\`${TEXT}\`);`),
      file(LEARNING, `y('${TEXT}');`),
    ]);
    const templated = scan([
      file(COURSES, `x(\`${TEXT} \${n}\`);`),
      file(LEARNING, `y(\`${TEXT} \${n}\`);`),
    ]);

    expect(copied).toHaveLength(1);
    expect(templated).toEqual([]);
  });

  it('края пробелов не различают копию', () => {
    const lines = scan([
      file(COURSES, `a('${TEXT} ');`),
      file(LEARNING, `b('${TEXT}');`),
    ]);

    expect(lines).toHaveLength(1);
  });
});

describe('TextCopyScanner: не копии', () => {
  it('тот же текст внутри одного модуля — не нарушение', () => {
    expect(
      scan([
        file(LEARNING, `a('${TEXT}');`),
        file(LEARNING_2, `b('${TEXT}');`),
      ]),
    ).toEqual([]);
  });

  it('короче 12 знаков или без кириллицы — не текст человека', () => {
    expect(
      scan([
        file(COURSES, "a('📅 Старт:'); b('completed_passed_x');"),
        file(LEARNING, "a('📅 Старт:'); b('completed_passed_x');"),
      ]),
    ).toEqual([]);
  });

  it('комментарии, импорты, тесты и файлы вне канала модуля — не смотрятся', () => {
    const other = (path: string) => file(path, `a('${TEXT}');`);

    expect(
      scan([
        file(COURSES, `// '${TEXT}'\n * '${TEXT}'`),
        other('frontend/learning/chat/src/shared/b.view.test.ts'),
        other('frontend/learning/chat/src/learning.test-kit.ts'),
        other('frontend/learning/logic/src/shared/b.scode.ts'),
        other('runners/u7-bot/src/ui/x.ts'),
        file(COURSES, `import { x } from '${TEXT}';`),
      ]),
    ).toEqual([]);
  });
});

describe('TextCopyScanner: известные копии', () => {
  it('известная копия — не нарушение', () => {
    expect(
      scan(
        [file(COURSES, `a('${TEXT}');`), file(LEARNING, `b('${TEXT}');`)],
        [TEXT],
      ),
    ).toEqual([]);
  });

  it('известная копия больше не копия — нарушение: убрать из списка', () => {
    const lines = scan([file(COURSES, `a('${TEXT}');`)], [TEXT]);

    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('D-OS-20');
    expect(lines[0]).toContain(TEXT);
  });
});

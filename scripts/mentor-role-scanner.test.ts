import { describe, expect, it } from 'bun:test';
import { MentorRoleScanner } from './mentor-role-scanner';

// Роль MENTOR записи пользователя вне модуля `user` не читается (D-OS-12):
// права ментора даёт `isSchoolMentor()`. Файлы в памяти; тест фиксирует
// `path:line` и ID, формулировку «почему» — нет.

const file = (path: string, text: string) => ({ path, text });

const POLICY = 'platform/domain/src/stream/stream/stream.policy.ts';
const SCREEN = 'runners/u7-bot/src/ui/school/a.view.ts';

const scan = (...files: { path: string; text: string }[]) =>
  new MentorRoleScanner().check(files);

const at = (lines: readonly string[], path: string, line: number) =>
  lines.filter((entry) => entry.includes(`${path}:${line}: `));

describe('MentorRoleScanner: нарушения', () => {
  it('isMentor() в политике и в коде экрана — нарушение D-OS-12 на своей строке', () => {
    const text = 'const a = 1;\nreturn actor.user.isMentor();';
    const lines = scan(file(POLICY, text), file(SCREEN, text));

    expect(lines).toHaveLength(2);
    for (const path of [POLICY, SCREEN]) {
      const found = at(lines, path, 2);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain('D-OS-12');
    }
  });

  it('ссылка на метод без скобок — нарушение', () => {
    const lines = scan(file(SCREEN, 'const check = actor.user.isMentor;'));

    expect(at(lines, SCREEN, 1)).toHaveLength(1);
    expect(lines[0]).toContain('D-OS-12');
  });

  it("hasRole('MENTOR'), hasRole(\"MENTOR\"), .roles.includes('MENTOR') — нарушения по строкам", () => {
    const text = [
      "if (user.hasRole('MENTOR')) {}",
      'if (user.hasRole("MENTOR")) {}',
      "if (user.roles.includes('MENTOR')) {}",
      'if (user.roles.includes("MENTOR")) {}',
    ].join('\n');
    const lines = scan(file(SCREEN, text));

    expect(lines).toHaveLength(4);
    for (const line of [1, 2, 3, 4]) {
      const found = at(lines, SCREEN, line);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain('D-OS-12');
    }
  });

  it('backend/user/src не входит в исключение', () => {
    const path = 'backend/user/src/user.repository.ts';
    const lines = scan(file(path, 'return user.isMentor();'));

    expect(at(lines, path, 1)).toHaveLength(1);
  });
});

describe('MentorRoleScanner: без нарушений', () => {
  it('isSchoolMentor() — источник прав', () => {
    expect(scan(file(POLICY, 'return actor.user.isSchoolMentor();'))).toEqual(
      [],
    );
  });

  it("другие роли и чужие списки: hasRole('ADMIN'), rolesInSchool.includes", () => {
    const text = [
      "user.hasRole('ADMIN');",
      "rolesInSchool.includes('MENTOR');",
    ].join('\n');

    expect(scan(file(SCREEN, text))).toEqual([]);
  });

  it('вызов чужого метода с аргументом — не чтение роли записи', () => {
    const text = [
      'return this.campaign.isMentor(authorId);',
      'return campaign.isMentor( userId );',
    ].join('\n');

    expect(scan(file(POLICY, text))).toEqual([]);
  });

  it("roles.push('MENTOR') — сборка субъекта, не чтение роли", () => {
    expect(
      scan(
        file(
          'runners/assembly/src/school/school-roster.ts',
          "roles.push('MENTOR');",
        ),
      ),
    ).toEqual([]);
  });

  it('тестовые файлы: *.test.ts, *.test-kit.ts, *.fixture.ts', () => {
    const text = "expect(user.isMentor()).toBe(true);\nuser.hasRole('MENTOR');";

    expect(
      scan(
        file('platform/domain/src/stream/stream/stream.policy.test.ts', text),
        file('runners/u7-bot/src/ui/a.test-kit.ts', text),
        file('platform/domain/src/stream/stream/a.fixture.ts', text),
      ),
    ).toEqual([]);
  });

  it('модуль user: platform/domain/src/user/…', () => {
    expect(
      scan(
        file(
          'platform/domain/src/user/user/user.ar.ts',
          "isMentor(): boolean {\n  return this.roles.includes('MENTOR');\n}",
        ),
      ),
    ).toEqual([]);
  });

  it('строки-комментарии (//, *, /*) пропускаются', () => {
    const text = [
      '// не isMentor(), а isSchoolMentor()',
      ' * не user.isMentor()',
      '/* не user.hasRole("MENTOR") */',
    ].join('\n');

    expect(scan(file(SCREEN, text))).toEqual([]);
  });
});

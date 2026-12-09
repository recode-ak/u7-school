import { describe, expect, it } from 'bun:test';
import { type ArchApp, reportArchCheck } from 'dmg-core/arch';
import { OpenSchoolBotGraph } from '../runners/u7-bot/src/ui/open-school-bot.graph';
import { DomainArch } from './domain-arch';

function run(apps: readonly ArchApp[]) {
  const lines: string[] = [];
  const code = reportArchCheck(apps, (line) => lines.push(line));
  return { code, lines };
}

// Сцена на подложенном нарушении: проверяется подключение правил
// поставщика графа (`TelegramGraphProvider`) к `arch:check` без узлов,
// а не сами правила; настоящее дерево проверяет шаг `arch:check`.
describe('arch:check open-school: правила поставщика графа без узлов', () => {
  it('точек входа нет — CH-02 и TG-05, код 1', () => {
    const { code, lines } = run([
      {
        ...DomainArch,
        providers: OpenSchoolBotGraph.providers({ entryPoints: [] }),
      },
    ]);

    expect(code).toBe(1);
    expect(lines).toContain(
      'CH-02: вход start приложения openSchoolBot: нет точки входа',
    );
    expect(lines).toContain(
      'TG-05: приложение openSchoolBot: нет точки входа для /start',
    );
  });
});

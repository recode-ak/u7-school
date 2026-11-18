/**
 * Импорт внешнего пакета — только по его входам (`exports` в package.json).
 *
 * Для `dmg-ui` это D-UI-1 пакета: наружу выходят подпути `exports`, путь в
 * файлы пакета (`dmg-ui/packages/…`, `…/node_modules/dmg-ui/…`) ломается при
 * перекладке каталогов пакета. Проверку исполняет `bun run arch:check`.
 */
import { type DomainFile, importsOf } from './domain-check';

/**
 * Входы одного пакета и проверка импортов кода проекта по ним.
 *
 * Ограничения: разбор текстовый (`importsOf`) — `require(…)` не виден, импорт в
 * комментарии или строке считается импортом; путь через `node_modules/.bun/…`
 * не ловится; вход-шаблон (`./*`) не поддержан — `fromExports` отказывает.
 */
export class PackageEntries {
  private readonly entries: ReadonlySet<string>;

  private constructor(
    private readonly name: string,
    private readonly rule: string,
    entries: readonly string[],
  ) {
    this.entries = new Set(entries);
  }

  /**
   * Входы из поля `exports`: `.` — имя пакета, `./x` — `<имя>/x`; `rule` —
   * ID правила или решения в строке нарушения.
   */
  static fromExports(
    name: string,
    rule: string,
    exports: Readonly<Record<string, unknown>>,
  ): PackageEntries {
    const keys = Object.keys(exports);
    if (keys.some((key) => key.includes('*'))) {
      throw new Error(`${name}: вход-шаблон в exports не поддержан`);
    }
    const entries = keys.map((key) =>
      key === '.' ? name : `${name}/${key.slice(2)}`,
    );
    return new PackageEntries(name, rule, entries);
  }

  /** Входы установленного пакета — из `node_modules/<имя>/package.json`. */
  static async installed(
    name: string,
    rule: string,
    root = '.',
  ): Promise<PackageEntries> {
    const pkg = await Bun.file(
      `${root}/node_modules/${name}/package.json`,
    ).json();
    return PackageEntries.fromExports(name, rule, pkg.exports ?? { '.': '.' });
  }

  /** Строки нарушений: импорт пакета мимо входа. */
  check(files: readonly DomainFile[]): string[] {
    const out: string[] = [];
    for (const f of files) {
      for (const { spec, line } of importsOf(f.text)) {
        if (!this.targets(spec) || this.entries.has(spec)) continue;
        out.push(
          `${this.rule}: ${f.path}:${line}: ${this.name} — только по входам пакета (import '${spec}')`,
        );
      }
    }
    return out;
  }

  /** Импорт указывает в пакет: по имени или путём через `node_modules`. */
  private targets(spec: string): boolean {
    return (
      spec === this.name ||
      spec.startsWith(`${this.name}/`) ||
      spec.includes(`node_modules/${this.name}/`)
    );
  }
}

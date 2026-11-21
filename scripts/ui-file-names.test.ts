// Имена файлов UI — правило `NM-01` по `naming.md` пакета `dmg-ui` §7.
import { describe, expect, it } from 'bun:test';
import { UiFileNames } from 'dmg-ui/testing';

/** Корни наборов UI: виды набора и тест рядом с ними. */
const SETS = ['ui/open-school/src'];
/** Каталоги стороны канала: приложение UI, представления, граф, мост. */
const CHANNELS = ['runners/u7-bot/src/ui', 'runners/u7-bot/src/bridge'];

/** Все `.ts` каталога: путь от корня проекта через `/` и текст. */
const read = async (dir: string) =>
  Promise.all(
    [...new Bun.Glob('**/*.ts').scanSync(dir)].map(async (file) => ({
      path: `${dir}/${file}`,
      text: await Bun.file(`${dir}/${file}`).text(),
    })),
  );

describe('имена файлов UI (NM-01)', () => {
  it('набор UI и канал школы названы по naming.md', async () => {
    const names = new UiFileNames({
      sets: SETS,
      channels: CHANNELS,
    });
    const files = (await Promise.all([...SETS, ...CHANNELS].map(read))).flat();

    expect(names.check(files)).toEqual([]);
  });
});

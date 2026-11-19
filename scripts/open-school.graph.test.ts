import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { AppGraph } from 'dmg-core/graph';
import { useTempDir } from 'dmg-core/testing';
import { OpenSchoolGraph } from './open-school.graph';

const ROOT = join(import.meta.dir, '..');

describe('bun run graph', () => {
  const tmp = useTempDir('u7-graph-');

  test('bun run graph пишет граф с версией из package.json', async () => {
    const out = tmp().file('a.json');
    const proc = Bun.spawn(['bun', 'run', 'graph', '--out', out], {
      cwd: ROOT,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    expect(await proc.exited).toBe(0);
    const { version } = await Bun.file(join(ROOT, 'package.json')).json();
    expect(JSON.parse(await Bun.file(out).text()).app).toEqual({
      name: 'open-school',
      version,
    });
  }, 60_000);
});

// Узлы и рёбра UI школы во входе графа: поставщики `dmg-ui`,
// `dmg-ui-chat` и Telegram дают набор, модуль, сторис, четыре экрана,
// приложение и точку входа; `presents` — от приложения к экранам, `reads` —
// от экранов к трём query UC домена.

const HUB = 'openSchoolUi/school/schoolHub';
const INFO = 'openSchoolUi/school/schoolInfo';
const REVIEWS = 'openSchoolUi/school/schoolReviews';
const COMMUNITY = 'openSchoolUi/school/schoolCommunity';
const APP = 'openSchoolBot';
const LIST_STREAMS = 'open-school/stream/listStreams';
const LIST_SCOPE_REVIEWS = 'open-school/peer-review/listScopeReviews';
const GET_USERS_BY_IDS = 'open-school/user/getUsersByIds';

describe('граф open-school: UI школы', () => {
  const graph = () => new AppGraph(OpenSchoolGraph).build();

  test('узлы набора, модуля, сторис, четырёх экранов, приложения и точки входа', () => {
    const built = graph();
    const kinds = Object.fromEntries(
      [
        'openSchoolUi',
        'openSchoolUi/school',
        'openSchoolUi/school/exploreSchool',
        HUB,
        INFO,
        REVIEWS,
        COMMUNITY,
        APP,
        `${APP}/point-start-1`,
      ].map((id) => [id, built.node(id)?.kind]),
    );

    expect(kinds).toEqual({
      openSchoolUi: 'uiSet',
      'openSchoolUi/school': 'uiModule',
      'openSchoolUi/school/exploreSchool': 'story',
      [HUB]: 'screen',
      [INFO]: 'screen',
      [REVIEWS]: 'screen',
      [COMMUNITY]: 'screen',
      [APP]: 'uiApp',
      [`${APP}/point-start-1`]: 'chatEntryPoint',
    });
  });

  test('presents — от приложения openSchoolBot к четырём экранам', () => {
    const targets = graph()
      .outgoing(APP, 'presents')
      .map((edge) => edge.to)
      .sort();

    expect(targets).toEqual([COMMUNITY, HUB, INFO, REVIEWS]);
  });

  test('reads — хаб к getUsersByIds, сведения — ни к чему, отзывы — к трём UC', () => {
    const built = graph();
    const reads = (from: string) =>
      built
        .outgoing(from, 'reads')
        .map((edge) => edge.to)
        .sort();

    expect(reads(HUB)).toEqual([GET_USERS_BY_IDS]);
    expect(reads(INFO)).toEqual([]);
    expect(reads(COMMUNITY)).toEqual([]);
    expect(reads(REVIEWS)).toEqual(
      [GET_USERS_BY_IDS, LIST_SCOPE_REVIEWS, LIST_STREAMS].sort(),
    );
  });
});

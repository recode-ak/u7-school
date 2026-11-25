import { expect, test } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import { OpenSchoolAppDef } from './open-school.app';

test('состав приложения: входящие модули', () => {
  expect(normalize(OpenSchoolAppDef).modules).toEqual([
    'user',
    'course',
    'questionnaire',
    'stream',
    'wish',
    'peer-review',
    'dossier',
  ]);
});

test('dependsOn модулей — только входящие модули; у dossier пуст', () => {
  const names = OpenSchoolAppDef.modules.map((m) => m.name);
  const graph = OpenSchoolAppDef.modules.map((m) => normalize(m));
  for (const m of graph)
    expect(names).toEqual(expect.arrayContaining(m.dependsOn));
  expect(graph.find((m) => m.name === 'dossier')?.dependsOn).toEqual([]);
});

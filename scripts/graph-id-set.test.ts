import { afterAll, beforeAll, expect, test } from 'bun:test';
import { TrailTree } from './agent-trails.test-kit.ts';
import { GraphIdSet } from './graph-id-set.ts';

// Словарь id графа: полные id с «/» и уникальные хвосты длиной ≥ 8.

const IDS = [
  'open-school/course/createReview',
  'open-school/course/listCourses',
  'open-school/stream/listCourses',
  'open-school/wish/prev',
  'open-school/wish/uniqueTail1',
];

test('слова словаря: полный id и уникальный хвост ≥ 8 — да; повторяющийся, короткий и чужой — нет', () => {
  const set = new GraphIdSet(IDS);

  const actual = {
    полный: set.has('open-school/course/createReview'),
    полныйПовторяющегосяХвоста: set.has('open-school/stream/listCourses'),
    уникальныйХвост: set.has('createReview'),
    уникальныйХвостСЦифрой: set.has('uniqueTail1'),
    повторяющийсяХвост: set.has('listCourses'),
    короткийХвост: set.has('prev'),
    чужоеСлово: set.has('createReviewX'),
    пустое: set.has(''),
  };

  expect(actual).toEqual({
    полный: true,
    полныйПовторяющегосяХвоста: true,
    уникальныйХвост: true,
    уникальныйХвостСЦифрой: true,
    повторяющийсяХвост: false,
    короткийХвост: false,
    чужоеСлово: false,
    пустое: false,
  });
});

let tree: TrailTree;
beforeAll(async () => {
  tree = await TrailTree.create();
});
afterAll(() => tree.remove());

test('fromFile читает nodes[].id из graph.json', async () => {
  const path = await tree.writeGraph(IDS);

  const set = await GraphIdSet.fromFile(path);

  expect(set.has('createReview')).toBe(true);
  expect(set.has('open-school/wish/prev')).toBe(true);
  expect(set.has('listCourses')).toBe(false);
});

import { describe, expect, it } from 'bun:test';
import { CourseAr } from './course.ar';
import {
  AUTHOR,
  COURSE,
  M1,
  M2,
  M3,
  M4,
  OUTSIDE,
  phase,
  stored,
  T0,
} from './course.fixture';
import type { CourseState } from './course.state';

// Вопросы курса (Т2): этапы `stages`, место модуля `placeOf`, предыдущий модуль
// (`prevModuleId` места). Перенос `a-root.test.ts` «инварианты» (конструктор:
// дубль названий фаз → ошибка) и `getPrevModuleId` (a-root.ts:86-93). Авторские
// операции (`create`, `addPhase`, `addModuleToPhase`, `publish`) не переносятся.

const restore = (...args: Parameters<typeof stored>) =>
  CourseAr.restore(stored(...args));

/** Четыре модуля, метки в 1-м и 3-м. */
const twoStages = (extra: Partial<CourseState> = {}) =>
  restore('published', {
    moduleIds: [M1, M2, M3, M4],
    phases: [phase('Синтаксис', M1, 'tech'), phase('Алгоритмика', M3)],
    ...extra,
  });

const noStages = (moduleIds: string[]) =>
  restore('published', { moduleIds, phases: [] });

describe('CourseAr.isPublished', () => {
  it('published — опубликован', () => {
    expect(restore('published').isPublished()).toBe(true);
  });

  it.each(['draft', 'archived'] as const)('%s — не опубликован', (status) => {
    expect(restore(status).isPublished()).toBe(false);
  });
});

describe('CourseAr.enrollmentStart — стартовый модуль для записи', () => {
  it('опубликованный курс с программой — первый модуль', () => {
    expect(twoStages().enrollmentStart()).toBe(M1);
  });

  it('архивный курс — записи нет', () => {
    expect(restore('archived').enrollmentStart()).toBeUndefined();
  });
});

describe('CourseAr.stages — этапы программы', () => {
  it('один этап с первого модуля — вся программа, track сохраняется', () => {
    const ar = restore('published', {
      moduleIds: [M1, M2, M3],
      phases: [phase('Основы JS', M1, 'tech')],
    });
    expect(ar.stages()).toEqual([
      { title: 'Основы JS', track: 'tech', moduleIds: [M1, M2, M3] },
    ]);
  });

  it('несколько этапов: срез программы от метки до следующей (1-й и 3-й модули)', () => {
    expect(twoStages().stages()).toEqual([
      { title: 'Синтаксис', track: 'tech', moduleIds: [M1, M2] },
      { title: 'Алгоритмика', moduleIds: [M3, M4] },
    ]);
  });
});

describe('CourseAr.placeOf — место модуля (перенос get-module-place-uc.test)', () => {
  const three = () => noStages([M1, M2, M3]);

  it('первый модуль: isFirst, nextModuleId', () => {
    expect(three().placeOf(M1)).toEqual({
      isFirst: true,
      isLast: false,
      nextModuleId: M2,
    });
  });

  it('средний модуль: prev и next', () => {
    expect(three().placeOf(M2)).toEqual({
      isFirst: false,
      isLast: false,
      prevModuleId: M1,
      nextModuleId: M3,
    });
  });

  it('последний модуль: isLast, prevModuleId', () => {
    expect(three().placeOf(M3)).toEqual({
      isFirst: false,
      isLast: true,
      prevModuleId: M2,
    });
  });

  it('модуля нет в программе — undefined', () => {
    expect(three().placeOf(OUTSIDE)).toBeUndefined();
  });

  it('один этап: stage { index 0, title, track }', () => {
    const ar = restore('published', {
      moduleIds: [M1, M2, M3],
      phases: [phase('Основы JS', M1, 'tech')],
    });
    expect(ar.placeOf(M2)).toEqual({
      isFirst: false,
      isLast: false,
      prevModuleId: M1,
      nextModuleId: M3,
      stage: { index: 0, title: 'Основы JS', track: 'tech' },
    });
  });

  it('несколько этапов: модуль второго этапа — index 1, track нет', () => {
    expect(twoStages().placeOf(M4)).toEqual({
      isFirst: false,
      isLast: true,
      prevModuleId: M3,
      stage: { index: 1, title: 'Алгоритмика' },
    });
  });
});

describe('CourseAr.view — представление курса', () => {
  it('state-форма: поля курса, даты числами, version', () => {
    expect(restore('archived').view()).toMatchObject({
      uuid: COURSE,
      title: 'Fullstack JS',
      description: 'Полный курс по JavaScript',
      authorId: AUTHOR,
      status: 'archived',
      moduleIds: [M1, M2, M3, M4],
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
  });

  it('метки phases наружу не выходят (D-64), этапы — stages', () => {
    const view = twoStages().view();
    expect(view).not.toHaveProperty('phases');
    expect(view.stages).toEqual(twoStages().stages());
  });

  it('view() отдаёт копии moduleIds и stages (DOM-17)', () => {
    const ar = twoStages();
    const view = ar.view();
    view.moduleIds.push(OUTSIDE);
    view.stages[0]?.moduleIds.push(OUTSIDE);
    expect(ar.view().moduleIds).toEqual([M1, M2, M3, M4]);
    expect(ar.view().stages[0]?.moduleIds).toEqual([M1, M2]);
  });
});

import { describe, expect, test } from 'bun:test';
import type {
  ProfileAuthoringScreenDef,
  ProfileMentoringScreenDef,
} from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import type { ViewOption } from 'dmg-ui/chat-ui';
import { action, linesOf, messageOf } from '../profile-view.test-kit';
import { ProfileAuthoringView } from './profile-authoring.view';
import { ProfileMentoringView } from './profile-mentoring.view';

// Окна участия в беседе (общее — `WindowCard`) — листаемые карточки «Менторство»
// и «Авторство»: «N из M» только при листании, итоги «Авторства» только на
// первой карточке (у «Менторства» — на каждой), «◀️»/«▶️» одним рядом, кнопки
// других окон — другим. «Студенчество» окном профиля больше не является:
// это вход Б карточки студента (`student-card.view.test.ts`); кнопка «study»
// в этих окнах ведёт туда. Тексты карточек — снимки примеров оболочки
// (`open-school-bot.preview.test.ts`); здесь — правила, которых снимки не
// держат, и пустые окна. Что попадает в данные — код окон
// (`profile-*.scode.test.ts`).

type Mentoring = DataOf<typeof ProfileMentoringScreenDef>;
type Authoring = DataOf<typeof ProfileAuthoringScreenDef>;

const SEPTEMBER = Date.UTC(2026, 8, 1, 5);

const BREAKDOWN = {
  total: 3,
  studying: 3,
  left: 0,
  passed: 0,
  notMastered: 0,
  unfinished: 0,
  awaitingOutcome: 0,
};

const MENTORING: Mentoring = {
  row: {
    streamId: '00000000-0000-4000-8000-0000000b0001',
    title: 'JS Core',
    status: 'active',
    startDate: SEPTEMBER,
    breakdown: BREAKDOWN,
    reviews: 1,
  },
  summary: { active: 1, breakdown: BREAKDOWN },
  index: 0,
  total: 2,
  canManage: true,
};

const AUTHORING: Authoring = {
  item: { kind: 'course', title: 'JS Core', modules: 2 },
  index: 0,
  courses: 1,
  modules: 1,
};

const OPTIONS: ViewOption[] = [
  action('prev'),
  action('next'),
  action('reviews'),
  action('students'),
  action('stream'),
  action('study'),
  action('mentoring'),
  action('authoring'),
];

const rowOf = (options: readonly ViewOption[], name: string) =>
  options.find((option) => 'name' in option && option.name === name)?.row;

describe('окна участия — пустые', () => {
  test.each([
    [
      'Менторство',
      ProfileMentoringView,
      { index: 0, total: 0, canManage: false },
      '🧭 Менторство',
      'Потоков пока нет.',
    ],
    [
      'Авторство',
      ProfileAuthoringView,
      { index: 0, courses: 0, modules: 0 },
      '✍️ Авторство',
      'Опубликованных курсов и модулей пока нет.',
    ],
  ] as const)(
    '%s: заголовок и одна фраза',
    (_name, view, data, head, phrase) => {
      expect(linesOf(view, data)).toEqual([head, phrase]);
    },
  );
});

describe('окна участия — номер карточки', () => {
  test('менторство: «Поток 2 из 2» на второй карточке', () => {
    expect(linesOf(ProfileMentoringView, { ...MENTORING, index: 1 })).toContain(
      'Поток 2 из 2',
    );
  });

  test('авторство: «Работа 1 из 2» — курсы и модули вместе', () => {
    expect(linesOf(ProfileAuthoringView, AUTHORING)).toContain('Работа 1 из 2');
  });
});

describe('окно «Авторство» — итоги только на первой карточке', () => {
  test('авторство: «Всего курсов: 1 · модулей: 1» на первой, на второй нет', () => {
    expect(linesOf(ProfileAuthoringView, AUTHORING)).toContain(
      'Всего курсов: 1 · модулей: 1',
    );
    expect(
      linesOf(ProfileAuthoringView, { ...AUTHORING, index: 1 }).join('\n'),
    ).not.toContain('Всего курсов');
  });
});

describe('окна участия — ряды кнопок', () => {
  test.each([
    ['Менторство', ProfileMentoringView, MENTORING],
    ['Авторство', ProfileAuthoringView, AUTHORING],
  ] as const)(
    '%s: листание одним рядом, окна — другим',
    (_name, view, data) => {
      const { options } = messageOf(view, data, OPTIONS);
      expect(rowOf(options, 'prev')).toBeDefined();
      expect(rowOf(options, 'prev')).toBe(rowOf(options, 'next'));
      expect(rowOf(options, 'study')).toBeDefined();
      expect(rowOf(options, 'study')).toBe(rowOf(options, 'authoring'));
      expect(rowOf(options, 'study')).not.toBe(rowOf(options, 'prev'));
    },
  );
});

describe('окно «Менторство» — ряд кнопок потока', () => {
  test('«Отзывы», «Студенты», «Поток» — одним рядом, отдельным от листания и окон', () => {
    const { options } = messageOf(ProfileMentoringView, MENTORING, OPTIONS);

    expect(rowOf(options, 'reviews')).toBeDefined();
    expect(rowOf(options, 'reviews')).toBe(rowOf(options, 'students'));
    expect(rowOf(options, 'reviews')).toBe(rowOf(options, 'stream'));
    expect(rowOf(options, 'reviews')).not.toBe(rowOf(options, 'prev'));
    expect(rowOf(options, 'reviews')).not.toBe(rowOf(options, 'study'));
  });
});

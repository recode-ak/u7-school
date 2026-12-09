import { describe, expect, test } from 'bun:test';
import type { ProfileScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import type { ViewOption } from 'dmg-ui/chat-ui';
import { linesOf as lines, messageOf } from '../profile-view.test-kit';
import { ProfileView } from './profile.view';

// Карточка профиля в беседе: строки владельца и чужого одинаковы, кроме
// пометки «Так твой профиль видят другие»; пустые строки скрыты; у владельца
// нет ссылок связи, у чужого они идут из кирпича `ContactLinks` (его правила —
// `contact-links.test.ts`). Остальные тексты карточки — снимки примеров
// оболочки (`open-school-bot.preview.test.ts`). Кнопки собираются рядами:
// правки рядом, окна рядом, «Отзывы» отдельно.

type Data = DataOf<typeof ProfileScreenDef>;

const COMMUNITY = 'https://t.me/+communityInvite';
const OWNER_NOTE = 'ℹ️ Так твой профиль видят другие.';

const FULL: Data = {
  person: {
    uuid: '00000000-0000-4000-8000-0000000a1b2c',
    name: 'Марина Иванова',
    nick: 'marina_u7',
    nameSource: 'given',
  },
  createdAt: Date.UTC(2026, 8, 1, 14),
  owner: false,
  studies: { rows: [{ title: 'JS Core', status: 'active' }], more: 0 },
  achievements: ['student'],
  reviewsReceived: 3,
  communityUrl: COMMUNITY,
};

const NEWCOMER: Data = {
  ...FULL,
  studies: { rows: [], more: 0 },
  achievements: [],
  reviewsReceived: undefined,
};

const withoutNick = (data: Data): Data => ({
  ...data,
  person: { uuid: data.person.uuid, name: data.person.name },
});

const render = (data: Data, options: readonly ViewOption[] = []) =>
  messageOf(ProfileView, data, options);

const linesOf = (data: Data): string[] => lines(ProfileView, data);

describe('профиль — строки владельца и чужого', () => {
  test('одинаковы, кроме пометки «Так твой профиль видят другие» у владельца', () => {
    const own = linesOf({ ...FULL, owner: true });
    const other = linesOf({ ...FULL, owner: false });

    expect(own).toContain(OWNER_NOTE);
    expect(other).not.toContain(OWNER_NOTE);
    expect(own.filter((line) => line !== OWNER_NOTE)).toEqual(other);
  });
});

describe('профиль — пустые строки скрыты', () => {
  test('новичок: нет «Достижения», «Потоки» и «Отзывов»', () => {
    const text = linesOf(NEWCOMER).join('\n');

    expect(text).not.toContain('Достижения');
    expect(text).not.toContain('Потоки');
    expect(text).not.toContain('Отзывов');
  });

  test('отзывов ноль, чтение удалось — строка показана: это факт, а не пустота', () => {
    expect(linesOf({ ...NEWCOMER, reviewsReceived: 0 })).toContain(
      '📥 Отзывов получено: 0',
    );
  });
});

describe('профиль — связь', () => {
  test.each([
    ['с ником', FULL],
    ['без ника', withoutNick(FULL)],
  ])('владельцу %s — ни одной ссылки и никакой подсказки', (_title, data) => {
    const own = { ...data, owner: true };

    expect(render(own).links).toBeUndefined();
    expect(linesOf(own).join('\n')).not.toContain('Ника в Telegram нет');
  });

  test('чужому с ником — кнопка «✉️ Написать» из ContactLinks', () => {
    expect(render({ ...FULL, owner: false }).links).toEqual([
      { label: '✉️ Написать', url: 'https://t.me/marina_u7' },
    ]);
  });

  test('чужому без ника — подсказка и «👥 Группа сообщества» с адресом из данных', () => {
    const other = { ...withoutNick(FULL), owner: false };

    expect(linesOf(other).join('\n')).toContain('Ника в Telegram нет');
    expect(render(other).links).toEqual([
      { label: '👥 Группа сообщества', url: COMMUNITY },
    ]);
  });
});

describe('профиль — ряды кнопок', () => {
  const names = [
    'rename',
    'settings',
    'study',
    'mentoring',
    'authoring',
    'myReviews',
    'reviews',
  ];
  const options: ViewOption[] = names.map((name) => ({
    kind: 'action',
    name,
    label: name,
  }));
  const rowOf = (name: string) =>
    render(FULL, options).options.find(
      (option) => 'name' in option && option.name === name,
    )?.row;

  test('«Имя» и «Настройки» — один ряд, три окна — другой общий ряд, «Отзывы» без ряда', () => {
    expect(rowOf('rename')).toBeDefined();
    expect(rowOf('rename')).toBe(rowOf('settings'));
    expect(rowOf('study')).toBeDefined();
    expect(rowOf('study')).toBe(rowOf('mentoring'));
    expect(rowOf('study')).toBe(rowOf('authoring'));
    expect(rowOf('study')).not.toBe(rowOf('rename'));
    expect(rowOf('myReviews')).toBeUndefined();
    expect(rowOf('reviews')).toBeUndefined();
  });
});

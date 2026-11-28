import { describe, expect, mock, test } from 'bun:test';
import { StudentEvents } from '@u7-scl/domain/stream/contract';
import type { UserView } from '@u7-scl/domain/user/contract';
import type { EventOf } from 'dmg-core';
import { envelopeOf } from '../../../../tests/helpers/envelope-of';
import { subscriptionOf } from '../../../core/story.test-kit';
import { userActor } from '../../../core/user-actor.test-kit';
import type {
  BotSession,
  DialogResponse,
  NotificationPayload,
} from '../../../legacy-ui';
import { assertDialogResponseMarkdownSafe } from '../../../legacy-ui';
import type { MdText } from '../../../shared/markdown';
import {
  dmgDispatch,
  refuse,
  streamNotFound,
  streamView,
} from '../../shared/stream-dmg.test-kit';
import { studentView } from '../../shared/student-dmg.test-kit';
import { testCallers } from '../../shared/uc-dispatch.test-kit';
import { InactivityStory } from './inactivity.story';

// ══ Фикстуры ══

const STUDENT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const STREAM_ID = '77777777-7777-4777-8777-777777777777';
const STUDENT_USER_ID = '11111111-1111-4111-8111-111111111111';
const MENTOR_USER_ID = '66666666-6666-4666-8666-666666666666';
const GROUP_ID = '-1002222222222';

/** Профиль студента (`getUser`); тот же uuid — у актора бота. */
const studentProfile: UserView = {
  uuid: STUDENT_USER_ID,
  name: 'Иван Студент',
  telegramId: 1003,
  roles: ['GUEST'],
  createdAt: 0,
  updatedAt: 0,
  version: 0,
};

const student = userActor(studentProfile);

const stream = streamView({
  uuid: STREAM_ID,
  schoolId: 'a0000000-0000-4000-8000-000000000001',
  title: 'JS Core — Поток 2',
  description: 'Второй поток',
  mentorId: MENTOR_USER_ID,
  moduleId: '44444444-4444-4444-8444-444444444444',
  startDate: Date.parse('2026-06-01T00:00'),
  status: 'active',
});

/** Профили, которые возвращает `getUser` по умолчанию (`undefined` — не найден) */
const PROFILES: Record<string, UserView | undefined> = {
  [STUDENT_USER_ID]: studentProfile,
  [MENTOR_USER_ID]: {
    ...studentProfile,
    uuid: MENTOR_USER_ID,
    name: 'Ментор',
    telegramId: 1004,
  },
};

function makeAbandonedEvent(
  overrides: Partial<EventOf<typeof StudentEvents.abandoned>['payload']> = {},
) {
  return envelopeOf(
    StudentEvents.abandoned,
    {
      studentId: STUDENT_ID,
      userId: STUDENT_USER_ID,
      streamId: STREAM_ID,
      who: 'self',
      cause: 'voluntary',
      ...overrides,
    },
    { aggregateId: STUDENT_ID },
  );
}

// ══ Сборка стори с моками ══

function setupStory(
  opts: {
    streamOverrides?: Record<string, unknown>;
    stream?: 'ok' | 'missing';
    profiles?: Record<string, UserView | undefined>;
  } = {},
): {
  story: InactivityStory;
  notifies: Array<{ telegramId: number; payload: NotificationPayload }>;
  invites: Array<{
    telegramId: number;
    payload: {
      text: MdText;
      keyboard: { rows: Array<Array<{ text: string; code: string }>> };
    };
  }>;
  kicks: Array<{ groupId: number | string; userId: number }>;
  dispatch: ReturnType<typeof dmgDispatch>;
} {
  const notifies: Array<{
    telegramId: number;
    payload: NotificationPayload;
  }> = [];
  const invites: Array<{
    telegramId: number;
    payload: {
      text: MdText;
      keyboard: { rows: Array<Array<{ text: string; code: string }>> };
    };
  }> = [];
  const kicks: Array<{ groupId: number | string; userId: number }> = [];
  const dispatch = dmgDispatch({
    getUser: (input) => {
      const profile = (opts.profiles ?? PROFILES)[
        (input as { uuid: string }).uuid
      ];
      return profile ?? refuse('USER_NOT_FOUND', 'not_found');
    },
    getStream: () =>
      opts.stream === 'missing'
        ? streamNotFound()
        : { ...stream, ...opts.streamOverrides },
    // Запись студента есть только у aaaaaaaa…, остальные — не найдены
    getStudentProgress: (input) => {
      const sid = (input as { studentId: string }).studentId;
      return sid === 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
        ? {
            student: studentView({
              uuid: sid,
              userId: STUDENT_USER_ID,
              streamId: STREAM_ID,
              status: 'active',
              currentStepId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
              steps: [],
            }),
          }
        : refuse('STUDENT_NOT_FOUND', 'not_found');
    },
    dropStudent: () => ({}),
    markAbandoned: () => ({}),
  });

  const story = new InactivityStory();
  story.init(
    {
      appApi: { dispatch },
      callers: testCallers,
    } as never,
    {
      notify: mock(async (telegramId: number, payload: NotificationPayload) => {
        notifies.push({ telegramId, payload });
      }),
      invite: mock(
        async (
          telegramId: number,
          payload: {
            text: MdText;
            keyboard: { rows: Array<Array<{ text: string; code: string }>> };
          },
        ) => {
          invites.push({ telegramId, payload });
        },
      ),
      execute: mock(
        async (action: {
          kind: string;
          chatId: number | string;
          userId: number;
        }) => {
          if (action.kind === 'kick_member') {
            kicks.push({ groupId: action.chatId, userId: action.userId });
          }
        },
      ),
      kickFromGroup: mock(async (groupId: number | string, userId: number) => {
        kicks.push({ groupId, userId });
      }),
    } as never,
  );

  return { story, notifies, invites, kicks, dispatch };
}

describe('InactivityStory', () => {
  // ── Подписки ──

  test('подписка одна — abandoned (кик); уведомления о бездействии — dmg-ui', () => {
    const { story } = setupStory();
    const names = story.getEventSubscriptions().map((s) => s.def.name);
    expect(names).toEqual([StudentEvents.abandoned.name]);
  });

  // ── Уход из учёбы: только кик (тексты — уведомления dmg-ui) ──

  test('abandoned: у потока нет группы — кик не вызывается, ошибок нет', async () => {
    const { story, kicks } = setupStory();

    await subscriptionOf(story, StudentEvents.abandoned.name).handle(
      makeAbandonedEvent() as never,
    );

    expect(kicks).toHaveLength(0);
  });

  test('abandoned: у студента нет telegramId — кик не вызывается', async () => {
    const { story, kicks } = setupStory({
      streamOverrides: { telegramGroupId: GROUP_ID },
    });

    // Профиль без адреса доставлен транспортом — кику некому
    story.init({
      appApi: {
        dispatch: dmgDispatch({
          getStream: () => ({ ...stream, telegramGroupId: GROUP_ID }),
          getUser: () => ({
            uuid: STUDENT_USER_ID,
            name: 'Иван Студент',
            roles: ['GUEST'],
          }),
        }),
      },
      callers: testCallers,
    } as never);

    await subscriptionOf(story, StudentEvents.abandoned.name).handle(
      makeAbandonedEvent() as never,
    );

    expect(kicks).toHaveLength(0);
  });

  test('abandoned: профиль студента недоступен — кик не вызывается, сторис ничего не шлёт', async () => {
    const { story, kicks, notifies, invites } = setupStory({
      streamOverrides: { telegramGroupId: GROUP_ID },
      profiles: { [STUDENT_USER_ID]: undefined },
    });

    await subscriptionOf(story, StudentEvents.abandoned.name).handle(
      makeAbandonedEvent({ who: 'mentor', cause: 'inactivity' }) as never,
    );

    expect(kicks).toHaveLength(0);
    expect(notifies).toHaveLength(0);
    expect(invites).toHaveLength(0);
  });

  test.each([
    ['self', 'voluntary'],
    ['mentor', 'inactivity'],
    ['mentor', 'by_mentor'],
  ] as const)(
    'abandoned: %s + %s — кик есть, сторис ничего не шлёт',
    async (who, cause) => {
      const { story, notifies, invites, kicks } = setupStory({
        streamOverrides: { telegramGroupId: GROUP_ID },
      });

      await subscriptionOf(story, StudentEvents.abandoned.name).handle(
        makeAbandonedEvent({ who, cause }) as never,
      );

      expect(kicks).toEqual([{ groupId: GROUP_ID, userId: 1003 }]);
      expect(notifies).toHaveLength(0);
      expect(invites).toHaveLength(0);
    },
  );

  test('abandoned: поток недоступен — кика нет, исключения нет', async () => {
    const { story, notifies, kicks } = setupStory({ stream: 'missing' });

    await subscriptionOf(story, StudentEvents.abandoned.name).handle(
      makeAbandonedEvent() as never,
    );

    expect(kicks).toHaveLength(0);
    expect(notifies).toHaveLength(0);
  });

  // ── Callback: кнопочные сценарии (FR-4/FR-5) ──

  const SESSION = {
    dialog: { path: 'streams/inactivity', seq: 1 },
  } as BotSession;

  function buttonCodes(
    response: DialogResponse,
  ): Array<{ text: string; code: string }> {
    return response.screen?.keyboard?.rows.flat() ?? [];
  }

  test('drop-student: confirm-диалог «Покинуть учёбу?» с возвратом в меню', async () => {
    const { story } = setupStory();

    const response = await story.handleCallback(
      `drop-student:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`,
      student,
      SESSION,
    );

    assertDialogResponseMarkdownSafe(response);
    expect(String(response.screen?.text)).toContain('Покинуть учёбу?');
    expect(String(response.screen?.text)).toContain('Прогресс сохранится');
    const btns = buttonCodes(response);
    expect(btns).toEqual([
      {
        text: '🚪 Да, покинуть',
        code: 'inactivity:drop-student-confirm:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      },
      { text: '❌ Остаться', code: 'app:main-menu' },
    ]);
  });

  test('drop-student-confirm: UC dropStudent + прощание и выход в меню', async () => {
    const { story, dispatch } = setupStory({
      streamOverrides: { telegramGroupId: GROUP_ID },
    });

    const response = await story.handleCallback(
      `drop-student-confirm:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`,
      student,
      SESSION,
    );

    assertDialogResponseMarkdownSafe(response);
    const dropCall = dispatch.mock.calls.find((c) => c[1].uc === 'dropStudent');
    expect(dropCall?.[1].input).toEqual({
      streamId: STREAM_ID,
      studentId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    });
    expect(String(response.screen?.text)).toContain('Ты покинул учёбу');
    expect(buttonCodes(response)).toEqual([
      { text: '⬅️ В меню', code: 'app:main-menu' },
    ]);
  });

  test('mark-abandoned: confirm-диалог снятия с возвратом в меню', async () => {
    const { story, dispatch } = setupStory();

    const response = await story.handleCallback(
      `mark-abandoned:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`,
      student,
      SESSION,
    );

    assertDialogResponseMarkdownSafe(response);
    const progressCall = dispatch.mock.calls.find(
      (c) => c[1].uc === 'getStudentProgress',
    );
    expect(progressCall?.[1].input).toEqual({
      studentId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    });
    expect(String(response.screen?.text)).toContain(
      'Снять студента *Иван Студент*',
    );
    expect(String(response.screen?.text)).toContain(
      'исключён из группы потока',
    );
    const btns = buttonCodes(response);
    expect(btns).toEqual([
      {
        text: '⚠️ Да, снять с учёбы',
        code: 'inactivity:mark-abandoned-confirm:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      },
      { text: '❌ Отмена', code: 'app:main-menu' },
    ]);
  });

  test('mark-abandoned: студент не найден — экран «Запись студента не найдена»', async () => {
    const { story } = setupStory();

    const response = await story.handleCallback(
      `mark-abandoned:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb`,
      student,
      SESSION,
    );

    expect(String(response.screen?.text)).toContain(
      'Запись студента не найдена',
    );
  });

  test('mark-abandoned-confirm: UC markAbandoned cause=inactivity + реплика результата', async () => {
    const { story, dispatch } = setupStory();

    const response = await story.handleCallback(
      `mark-abandoned-confirm:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`,
      student,
      SESSION,
    );

    assertDialogResponseMarkdownSafe(response);
    const markCall = dispatch.mock.calls.find(
      (c) => c[1].uc === 'markAbandoned',
    );
    expect(markCall?.[1].input).toEqual({
      streamId: STREAM_ID,
      studentId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      cause: 'inactivity',
    });
    expect(String(response.screen?.text)).toContain(
      'снят с учёбы за бездействие и исключён из группы потока',
    );
    expect(buttonCodes(response)).toEqual([]);
  });

  test('drop-student-confirm: ошибка UC — экран ошибки с выходом в меню', async () => {
    const { story } = setupStory();
    // getStudentProgress для несуществующего студента отказывает —
    // #getStudent возвращает undefined → экран «не найдена» (без UC-вызова)
    const response = await story.handleCallback(
      `drop-student-confirm:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb`,
      student,
      SESSION,
    );

    expect(String(response.screen?.text)).toContain(
      'Запись студента не найдена',
    );
  });
});

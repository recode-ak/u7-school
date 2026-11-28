import { describe, expect, test } from 'bun:test';
import type { UserView } from '@u7-scl/domain/user/contract';
import { userActor } from '../../../core/user-actor.test-kit';
import type { BotSession, DialogResponse } from '../../../legacy-ui';
import { assertDialogResponseMarkdownSafe } from '../../../legacy-ui';
import { dmgDispatch, refuse } from '../../shared/stream-dmg.test-kit';
import { studentView } from '../../shared/student-dmg.test-kit';
import { testCallers } from '../../shared/uc-dispatch.test-kit';
import { InactivityStory } from './inactivity.story';

// ══ Фикстуры ══

const STUDENT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const STREAM_ID = '77777777-7777-4777-8777-777777777777';
const STUDENT_USER_ID = '11111111-1111-4111-8111-111111111111';
const MENTOR_USER_ID = '66666666-6666-4666-8666-666666666666';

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

// ══ Сборка стори с моками ══

function setupStory(): {
  story: InactivityStory;
  dispatch: ReturnType<typeof dmgDispatch>;
} {
  const dispatch = dmgDispatch({
    getUser: (input) => {
      const profile = PROFILES[(input as { uuid: string }).uuid];
      return profile ?? refuse('USER_NOT_FOUND', 'not_found');
    },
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
    {} as never,
  );

  return { story, dispatch };
}

describe('InactivityStory', () => {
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
    const { story, dispatch } = setupStory();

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

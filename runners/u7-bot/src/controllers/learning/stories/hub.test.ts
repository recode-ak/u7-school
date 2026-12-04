import { describe, expect, test } from 'bun:test';
import { CourseModuleDef } from '@u7-scl/domain/course/contract';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { userActor } from '../../../core/user-actor.test-kit';
import type { BotSession } from '../../../legacy-ui';
import { assertDialogResponseMarkdownSafe } from '../../../legacy-ui';
import { dmgDispatch, refuse } from '../../shared/course-dmg.test-kit';
import {
  type LegacyStudent,
  studentAnswers,
  studentView,
} from '../../shared/student-dmg.test-kit';
import { testCallers } from '../../shared/uc-dispatch.test-kit';
import { HubStory } from './hub';

/** Модули, которые вызывает хаб: курсы (место модуля) и потоки. */
const MODULES = [CourseModuleDef, StreamModuleDef, UserModuleDef];

describe('HubStory', () => {
  const session: BotSession = { dialog: { path: 'learning/hub', seq: 1 } };

  const studentActor = userActor({
    uuid: '11111111-1111-4111-8111-aaaaaaaab001',
    name: 'Студент',
    telegramId: 123,
    roles: ['GUEST'],
  });

  const STREAM_ID = '11111111-1111-4111-8111-111111111111';

  const mockStudent: LegacyStudent = {
    uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0001',
    streamId: STREAM_ID,
    userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    enrolledAt: Date.parse('2026-01-01T00:00:00.000Z'),
    status: 'active',
    currentStepId: 'cccc0000-0000-4000-8000-000000000001',
    steps: [
      {
        stepId: 'cccc0000-0000-4000-8000-000000000001',
        status: 'completed',
        issuedAt: Date.parse('2026-01-02T00:00:00.000Z'),
        completedAt: Date.parse('2026-01-03T00:00:00.000Z'),
      },
    ],
    createdAt: Date.parse('2026-01-01T00:00:00.000Z'),
  };

  /**
   * Хаб с замоканным `dispatch`. Ключи `overrides`: `get-student-by-user` —
   * запись студента (функция — студент не найден), `drop-student` — ответ
   * `dropStudent` (по умолчанию успех).
   */
  function makeStory(overrides?: Record<string, unknown>) {
    const studentOverride = overrides?.['get-student-by-user'];
    const student =
      typeof studentOverride === 'function'
        ? undefined
        : ((studentOverride ?? mockStudent) as LegacyStudent);
    const dispatch = dmgDispatch(
      {
        ...studentAnswers(student, []),
        getActiveStudent: (_input, caller) =>
          student && caller.subject().uuid === studentActor.user.uuid
            ? { student: studentView(student) }
            : {},
        dropStudent: () => overrides?.['drop-student'] ?? {},
      },
      MODULES,
    );

    const story = new HubStory();
    story.init({
      appApi: { dispatch },
      callers: testCallers,
    } as never);
    return { story, dispatch };
  }

  test('my-study — экран хаба с кнопками', async () => {
    const { story } = makeStory();

    const response = await story.handleCallback(
      'my-study',
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    const text = String(response.screen?.text);
    expect(text).toContain('Моя учёба');

    const btns = response.screen?.keyboard?.rows.flat() ?? [];
    const btnTexts = btns.map((b) => b.text);
    expect(btnTexts.some((t) => t.includes('Продолжить учёбу'))).toBe(true);
    expect(btnTexts.some((t) => t.includes('Программа модуля'))).toBe(true);
    expect(btnTexts.some((t) => t.includes('Мой прогресс'))).toBe(true);
    expect(btnTexts.some((t) => t.includes('Покинуть учёбу'))).toBe(true);
    expect(btnTexts.some((t) => t.includes('Главное меню'))).toBe(true);

    // Коды навигации — мосты в стори контроллера (§3 И1–И2)
    const cont = btns.find((b) => b.text.includes('Продолжить учёбу'));
    expect(cont?.code).toBe('step-view:my-study:continue');
    const lessons = btns.find((b) => b.text.includes('Программа модуля'));
    expect(lessons?.code).toBe('nav-tree:my-study:lessons');
    const progress = btns.find((b) => b.text.includes('Мой прогресс'));
    expect(progress?.code).toBe(`progress:progress:${STREAM_ID}`);
  });

  test('my-study — студент не записан', async () => {
    const { story } = makeStory({
      'get-student-by-user': (() => {
        throw new Error('not found');
      }) as unknown,
    });

    const response = await story.handleCallback(
      'my-study',
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    expect(String(response.screen?.text)).toContain('не записаны');
  });

  test('my-study — завершивший студент (без Продолжить и Программа модуля)', async () => {
    const { story } = makeStory({
      'get-student-by-user': { ...mockStudent, status: 'advanced' },
    });

    const response = await story.handleCallback(
      'my-study',
      studentActor,
      session,
    );

    const btnTexts =
      response.screen?.keyboard?.rows.flat().map((b) => b.text) ?? [];
    expect(btnTexts.some((t) => t.includes('Продолжить'))).toBe(false);
    expect(btnTexts.some((t) => t.includes('Программа модуля'))).toBe(false);
    expect(btnTexts.some((t) => t.includes('Мой прогресс'))).toBe(true);
    expect(btnTexts.some((t) => t.includes('Покинуть учёбу'))).toBe(true);
  });

  test('my-study — не начавший учёбу видит «Начать учёбу»', async () => {
    const { story } = makeStory({
      'get-student-by-user': {
        ...mockStudent,
        steps: [
          {
            stepId: 'cccc0000-0000-4000-8000-000000000001',
            status: 'issued',
            issuedAt: Date.parse('2026-01-02T00:00:00.000Z'),
          },
        ],
      },
    });

    const response = await story.handleCallback(
      'my-study',
      studentActor,
      session,
    );
    const btnTexts =
      response.screen?.keyboard?.rows.flat().map((b) => b.text) ?? [];
    expect(btnTexts.some((t) => t.includes('Начать учёбу'))).toBe(true);
    expect(btnTexts.some((t) => t.includes('Продолжить учёбу'))).toBe(false);
  });

  test('my-study:leave-confirm — confirm-диалог «Покинуть учёбу?» (FR-4)', async () => {
    const { story } = makeStory();

    const response = await story.handleCallback(
      'my-study:leave-confirm',
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    const text = String(response.screen?.text);
    expect(text).toContain('Покинуть учёбу');
    expect(text).toContain('Прогресс сохранится');
    expect(text).toContain('ментор больше не будет тебя сопровождать');

    const btns = response.screen?.keyboard?.rows.flat() ?? [];
    const confirmBtn = btns.find((b) => b.text.includes('Да, покинуть'));
    expect(confirmBtn?.code).toBe('hub:my-study:leave');
    expect(btns.some((b) => b.text.includes('Остаться'))).toBe(true);
  });

  test('my-study:leave — вызывает dropStudent, реплика «Ты покинул учёбу…»', async () => {
    const { story, dispatch } = makeStory();

    const response = await story.handleCallback(
      'my-study:leave',
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    const dropCalls = dispatch.mock.calls.filter(
      (c) => c[1].uc === 'dropStudent',
    );
    expect(dropCalls.length).toBe(1);
    expect(dropCalls[0]?.[1].input).toEqual({
      streamId: STREAM_ID,
      studentId: mockStudent.uuid,
    });

    const text = String(response.screen?.text);
    expect(text).toContain('Ты покинул учёбу');
    expect(text).toContain('возвращайся');
  });

  test('my-study:leave при ошибке — реплика-предупреждение с причиной отказа', async () => {
    const { story } = makeStory({
      'drop-student': refuse(
        'STUDENT_NOT_STUDYING',
        'conflict',
        undefined,
        'Нельзя снять студента с учёбы: он уже не учится.',
      ),
    });

    const response = await story.handleCallback(
      'my-study:leave',
      studentActor,
      session,
    );

    expect(response.screen).toBeUndefined();
    expect(String(response.notify?.text)).toContain('уже не учится');
    expect(response.notify?.kind).toBe('warn');
  });
});

// Сообщение об итоге модуля — уведомление `studyOutcome` модуля `streams`
// (dmg-ui, Ф6): кнопочный `invite` в хабе удалён вместе с подпиской.
describe('HubStory — события', () => {
  test('хаб не подписан на события домена: итог модуля шлёт уведомление dmg-ui, а не кнопочный invite', () => {
    const story = new HubStory();
    const subscriptions = (
      story as unknown as {
        getEventSubscriptions?: () => readonly unknown[];
      }
    ).getEventSubscriptions?.();

    expect(subscriptions ?? []).toEqual([]);
  });
});

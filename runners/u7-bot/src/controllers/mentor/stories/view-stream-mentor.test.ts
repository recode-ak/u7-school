import { describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { CourseModuleDef } from '@u7-scl/domain/course/contract';
import { PeerReviewModuleDef } from '@u7-scl/domain/peer-review/contract';
import {
  ArchiveStreamUcDef,
  CompleteStreamUcDef,
  StreamErrors,
  StreamModuleDef,
  StreamStatus,
} from '@u7-scl/domain/stream/contract';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { userActor } from '../../../core/user-actor.test-kit';
import type { BotSession, DialogResponse } from '../../../legacy-ui';
import { assertDialogResponseMarkdownSafe } from '../../../legacy-ui';
import { dmgDispatch } from '../../courses/stories/course-dmg.test-kit';
import { testCallers } from '../../peer-review/stories/peer-review-dmg.test-kit';
import { refuse, streamView } from '../../streams/stories/stream-dmg.test-kit';
import {
  type LegacyStudent,
  progressProjection,
  streamMembers,
  studentView,
} from '../../streams/stories/student-dmg.test-kit';
import { ViewStreamMentorStory } from './view-stream-mentor';

/** Модули карточки потока ментора: потоки, отзывы, курсы и пользователи. */
const MODULES = [
  CourseModuleDef,
  StreamModuleDef,
  PeerReviewModuleDef,
  UserModuleDef,
];

const mentorActor = userActor({
  uuid: '11111111-1111-4111-8111-aaaaaaaab009',
  name: 'Ментор',
  telegramId: 123,
  roles: ['MENTOR'],
});

const session: BotSession = {
  dialog: { path: 'mentor/view-stream-mentor', seq: 2 },
};

const mockStream = {
  uuid: 'stream-1',
  title: 'Тестовый поток',
  description: 'Описание потока',
  status: StreamStatus.ENROLLMENT,
  mentorId: '11111111-1111-4111-8111-aaaaaaaab009',
  moduleId: 'module-1',
  startDate: Date.parse('2026-06-01T10:00:00.000Z'),
  contentSnapshot: [
    {
      projectId: 'project-1',
      projectTitle: 'Проект 1',
      lessons: [
        {
          lessonId: 'lesson-1',
          lessonTitle: 'Урок 1',
          stepIds: ['step-1', 'step-2'],
        },
      ],
    },
  ],
};

const mockStudent: LegacyStudent = {
  uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0001',
  userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  enrolledAt: Date.parse('2026-01-01T00:00:00.000Z'),
  status: 'active',
  streamId: '11111111-1111-4111-8111-111111111111',
  currentStepId: 'cccc0000-0000-4000-8000-000000000001',
  steps: [],
  createdAt: Date.parse('2026-01-01T00:00:00.000Z'),
};

/**
 * Обработчик ответов: имена UC DMG потока (`getStream`, `completeStream`,
 * `archiveStream`) и профилей (`getUser`).
 */
type Handler = (name: string, params?: Record<string, unknown>) => unknown;

/** Ответ getStream: право управления — у ментора потока (как Policy). */
function viewOf(raw: Record<string, unknown>, callerId: string) {
  return streamView({ ...raw, canManage: raw.mentorId === callerId });
}

function createStory(handler?: Handler) {
  const story = new ViewStreamMentorStory();
  const answer: Handler =
    handler ??
    ((name) => {
      if (name === 'getStream') return mockStream;
      if (name === 'list-stream-students') return [];
      if (name === 'getUser') return { name: 'Ментор Тест', roles: ['GUEST'] };
      return undefined;
    });
  // поток, пользователи и факты отзывов скоупа — UC DMG через dispatch
  const dispatch = dmgDispatch(
    {
      getStream: (input, caller) => {
        const stream = answer('getStream', input as Record<string, unknown>);
        return stream instanceof Object && 'uuid' in stream
          ? viewOf(stream as Record<string, unknown>, caller.subject().uuid)
          : stream;
      },
      // состав потока и расчёты студента строятся по ответу 'list-stream-students'
      getStreamMembers: () =>
        streamMembers(
          '11111111-1111-4111-8111-aaaaaaaab009',
          (answer('list-stream-students') ?? []) as LegacyStudent[],
        ),
      getStudentProgress: (input) => {
        const list = (answer('list-stream-students') ?? []) as LegacyStudent[];
        const found = list.find(
          (s) => s.uuid === (input as { studentId: string }).studentId,
        );
        return found
          ? {
              student: studentView(found),
              progress: progressProjection(mockStream.contentSnapshot, found),
            }
          : refuse('STUDENT_NOT_FOUND', 'not_found');
      },
      completeStream: (input) =>
        answer('completeStream', input as Record<string, unknown>),
      archiveStream: (input) =>
        answer('archiveStream', input as Record<string, unknown>),
      listScopeFacts: () => ({ hasReviews: false, reviewsCount: 0 }),
      getStreamLessonSteps: (input) =>
        answer('getStreamLessonSteps', input as Record<string, unknown>),
      getStreamStep: (input) =>
        answer('getStreamStep', input as Record<string, unknown>),
      // имена ментора и студентов — ответом теста
      getUser: (input) => answer('getUser', input as Record<string, unknown>),
    },
    MODULES,
  );
  story.init({
    appApi: { dispatch },
    callers: testCallers,
    school: TEST_SCHOOL,
  } as never);
  return { story, dispatch };
}

function flat(response: DialogResponse) {
  const rows = response.screen?.keyboard?.rows ?? [];
  return {
    rows,
    texts: rows.flat().map((b) => b.text),
    codes: rows.flat().map((b) => b.code),
  };
}

describe('ViewStreamMentorStory (S02m-карточка) — контракт «Диалог и Экран»', () => {
  // ── view: карточка + lifecycle-клавиатура ──

  test('view: карточка потока, enrollment — «🚀 Запустить» и точные коды', async () => {
    const { story } = createStory();
    const response = await story.handleCallback(
      'view:stream-1',
      mentorActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    expect(String(response.screen?.text)).toContain('Тестовый поток');
    const { texts, codes } = flat(response);
    // Публичные кнопки (инвентаризация)
    expect(texts).toEqual([
      '📖 Программа модуля',
      '📋 Детали',
      '👥 Студенты',
      '🚀 Запустить',
      '⬅️ Назад к моим потокам',
    ]);
    expect(codes).toContain('view-stream-mentor:program:stream-1');
    // Студенты — мост в monitor (менторский список)
    expect(codes).toContain('monitor:students:stream-1');
    expect(codes).toContain('view-stream-mentor:details:stream-1');
    expect(codes).toContain('activate-stream:activate:stream-1');
    expect(codes).toContain('my-streams:list');
  });

  test('view: active — «✅ Завершить» вместо «Запустить»', async () => {
    const { story } = createStory((name) => {
      if (name === 'getStream')
        return { ...mockStream, status: StreamStatus.ACTIVE };
      if (name === 'list-stream-students') return [];
      return undefined;
    });
    const response = await story.handleCallback(
      'view:stream-1',
      mentorActor,
      session,
    );
    const { texts, codes } = flat(response);
    expect(texts).toContain('✅ Завершить');
    expect(texts).not.toContain('🚀 Запустить');
    expect(codes).toContain('view-stream-mentor:complete:stream-1');
  });

  test('view: completed — «📁 В архив»', async () => {
    const { story } = createStory((name) => {
      if (name === 'getStream')
        return { ...mockStream, status: StreamStatus.COMPLETED };
      if (name === 'list-stream-students') return [];
      return undefined;
    });
    const response = await story.handleCallback(
      'view:stream-1',
      mentorActor,
      session,
    );
    const { texts, codes } = flat(response);
    expect(texts).toContain('📁 В архив');
    expect(codes).toContain('view-stream-mentor:archive:stream-1');
  });

  // ── program / details: родительский текст, назад — на свою view ──

  test('program: не-ментор потока получает отказ доступа', async () => {
    const { story } = createStory();
    const guestActor = userActor({
      uuid: '11111111-1111-4111-8111-aaaaaaaab0fe',
      name: 'Чужой',
      telegramId: 999,
      roles: ['GUEST'],
    });
    const response = await story.handleCallback(
      'program:stream-1',
      guestActor,
      session,
    );
    const text = String(response.screen?.text);
    expect(text).toContain('нет прав');

    // Подделанный прямой переход на шаг также отсекается
    const stepResponse = await story.handleCallback(
      'prog:stream-1:step:step-1',
      guestActor,
      session,
    );
    expect(String(stepResponse.screen?.text)).toContain('нет прав');
  });

  // ── students: менторский режим списка ──

  test('students: кнопка студента — monitor:detail + менторские ⛔✅', async () => {
    const { story } = createStory((name) => {
      if (name === 'getStream')
        return { ...mockStream, status: StreamStatus.ACTIVE };
      if (name === 'list-stream-students') return [mockStudent];
      if (name === 'getUser')
        return { uuid: 'user-id-1', name: 'Студент Один', roles: ['GUEST'] };
      return undefined;
    });
    const response = await story.handleCallback(
      'students:stream-1',
      mentorActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    const text = String(response.screen?.text);
    expect(text).toContain('Студенты потока');
    expect(text).toContain('Студент Один');

    const { texts, codes } = flat(response);
    // Кнопка студента ведёт в monitor (менторский режим)
    expect(codes).toContain(
      'monitor:detail:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0001',
    );
    // Менторские кнопки с точными кодами
    expect(codes).toContain(
      'monitor:mark-abandoned:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0001',
    );
    expect(codes).toContain(
      'monitor:complete:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0001',
    );
    expect(texts).toContain('⛔');
    expect(texts).toContain('✅');
    // Назад к потоку — на свою view
    expect(codes).toContain('view-stream-mentor:view:stream-1');
  });

  test('students: advanced — только 🔄 (повтор), без ⛔', async () => {
    const { story } = createStory((name) => {
      if (name === 'getStream')
        return { ...mockStream, status: StreamStatus.ACTIVE };
      if (name === 'list-stream-students')
        return [{ ...mockStudent, status: 'advanced' }];
      if (name === 'getUser')
        return { uuid: 'user-id-1', name: 'Прошёл Студент', roles: ['GUEST'] };
      return undefined;
    });
    const response = await story.handleCallback(
      'students:stream-1',
      mentorActor,
      session,
    );
    const { texts, codes } = flat(response);
    expect(codes).toContain(
      'monitor:complete:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0001',
    );
    expect(texts).toContain('🔄');
    expect(codes.some((c) => c.includes('mark-abandoned'))).toBe(false);
  });

  test('students: не-owner ментор — без менторских кнопок', async () => {
    const { story } = createStory((name) => {
      if (name === 'getStream')
        return { ...mockStream, status: StreamStatus.ACTIVE, mentorId: 'x' };
      if (name === 'list-stream-students') return [mockStudent];
      if (name === 'getUser')
        return { uuid: 'user-id-1', name: 'Студент Один', roles: ['GUEST'] };
      return undefined;
    });
    const response = await story.handleCallback(
      'students:stream-1',
      mentorActor,
      session,
    );
    const { texts } = flat(response);
    expect(texts).not.toContain('⛔');
    expect(texts).not.toContain('✅');
  });

  // ── complete: confirm → выполнение ──

  test('complete: confirm-экран с точными кнопками', async () => {
    const { story } = createStory();
    const response = await story.handleCallback(
      'complete:stream-1',
      mentorActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);
    expect(String(response.screen?.text)).toContain('Завершить поток');
    expect(response.screen?.keyboard?.rows).toEqual([
      [
        {
          text: '✅ Да, завершить',
          code: 'view-stream-mentor:complete-confirm:stream-1',
        },
        { text: '❌ Отмена', code: 'view-stream-mentor:view:stream-1' },
      ],
    ]);
  });

  test('complete-confirm: UC completeStream, экран успеха с кнопкой назад', async () => {
    const { story, dispatch } = createStory();
    const response = await story.handleCallback(
      'complete-confirm:stream-1',
      mentorActor,
      session,
    );
    expect(dispatch.mock.calls.map(([, command]) => command)).toEqual([
      CompleteStreamUcDef.command({ streamId: 'stream-1' }),
    ]);
    expect(String(response.screen?.text)).toContain('Поток завершён');
    expect(response.screen?.keyboard?.rows).toEqual([
      [{ text: '⬅️ Назад к списку', code: 'my-streams:list' }],
    ]);
  });

  test('complete-confirm: есть студенты без исхода — прежний текст с числом студентов', async () => {
    const pending = [
      { userId: 'u-1', status: 'active' },
      { userId: 'u-2', status: 'enrolled' },
    ];
    const { story } = createStory((name) =>
      name === 'completeStream'
        ? refuse(StreamErrors.STUDENTS_IN_PROGRESS.code, 'conflict', {
            pending,
          })
        : undefined,
    );
    const response = await story.handleCallback(
      'complete-confirm:stream-1',
      mentorActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);
    expect(response.notify?.kind).toBe('warn');
    expect(String(response.notify?.text)).toBe(
      'Нельзя завершить поток: 2 студентов ещё учатся\\. Сначала укажите исход для каждого\\.',
    );
    expect(response.screen).toBeUndefined();
  });

  test('complete-confirm: иной отказ (поток не активен) — текст ошибки домена', async () => {
    const { story } = createStory((name) =>
      name === 'completeStream'
        ? refuse(StreamErrors.NOT_ACTIVE.code, 'conflict')
        : undefined,
    );
    const response = await story.handleCallback(
      'complete-confirm:stream-1',
      mentorActor,
      session,
    );
    expect(response.notify?.kind).toBe('warn');
    expect(response.screen).toBeUndefined();
  });

  // ── archive: confirm → выполнение ──

  test('archive: confirm-экран с точными кнопками', async () => {
    const { story } = createStory();
    const response = await story.handleCallback(
      'archive:stream-1',
      mentorActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);
    expect(String(response.screen?.text)).toContain('в архив');
    expect(response.screen?.keyboard?.rows).toEqual([
      [
        {
          text: '✅ Да, в архив',
          code: 'view-stream-mentor:archive-confirm:stream-1',
        },
        { text: '❌ Отмена', code: 'view-stream-mentor:view:stream-1' },
      ],
    ]);
  });

  test('archive-confirm: UC archiveStream, экран успеха с кнопкой назад', async () => {
    const { story, dispatch } = createStory();
    const response = await story.handleCallback(
      'archive-confirm:stream-1',
      mentorActor,
      session,
    );
    expect(dispatch.mock.calls.map(([, command]) => command)).toEqual([
      ArchiveStreamUcDef.command({ streamId: 'stream-1' }),
    ]);
    expect(String(response.screen?.text)).toContain('архив');
    expect(response.screen?.keyboard?.rows).toEqual([
      [{ text: '⬅️ Назад к списку', code: 'my-streams:list' }],
    ]);
  });
});

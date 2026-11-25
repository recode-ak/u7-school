import { describe, expect, test } from 'bun:test';
import { CourseModuleDef } from '@u7-scl/domain/course/contract';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Command } from 'dmg-core';
import { userActor } from '../../../core/user-actor.test-kit';
import type { BotSession } from '../../../legacy-ui';
import { assertDialogResponseMarkdownSafe } from '../../../legacy-ui';
import {
  dmgDispatch,
  stepNotFound,
} from '../../courses/stories/course-dmg.test-kit';
import { testCallers } from '../../peer-review/stories/peer-review-dmg.test-kit';
import { Refusal, streamView } from '../../streams/stories/stream-dmg.test-kit';
import {
  type LegacyStudent,
  studentAnswers,
} from '../../streams/stories/student-dmg.test-kit';
import { StepViewStory } from './step-view';

/** Модули, которые вызывает просмотр шага: потоки и курсы. */
const MODULES = [CourseModuleDef, StreamModuleDef];

describe('StepViewStory', () => {
  const session: BotSession = {
    dialog: { path: 'learning/step-view', seq: 1 },
  };

  const studentActor = userActor({
    uuid: '11111111-1111-4111-8111-aaaaaaaab002',
    name: 'Студент',
    telegramId: 123,
    roles: ['GUEST'],
  });

  const STREAM_ID = '11111111-1111-4111-8111-111111111111';
  const STEP1_ID = '22222222-2222-4222-8222-222222222222';
  const STEP2_ID = '33333333-3333-4333-8333-333333333333';
  const STEP3_ID = '44444444-4444-4444-8444-444444444444';
  const STEP5_ID = '66666666-6666-4666-8666-666666666666';

  const mockStudent = {
    uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0001',
    streamId: STREAM_ID,
    userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    enrolledAt: Date.parse('2026-01-01T00:00:00.000Z'),
    status: 'active',
    currentStepId: STEP1_ID,
    steps: [
      {
        stepId: STEP1_ID,
        status: 'completed',
        issuedAt: Date.parse('2026-01-02T00:00:00.000Z'),
      },
      {
        stepId: STEP2_ID,
        status: 'completed',
        issuedAt: Date.parse('2026-01-03T00:00:00.000Z'),
      },
    ],
    createdAt: Date.parse('2026-01-01T00:00:00.000Z'),
  };

  const mockStream = {
    uuid: STREAM_ID,
    title: 'Python',
    description: 'Курс',
    status: 'active',
    startDate: Date.parse('2026-06-01T00:00:00.000Z'),
    contentSnapshot: [
      {
        projectId: 'project-uuid-1',
        projectTitle: 'Основы',
        lessons: [
          {
            lessonId: 'lesson-uuid-1',
            lessonTitle: 'Введение',
            stepIds: [STEP1_ID, STEP2_ID],
          },
          {
            lessonId: 'lesson-uuid-2',
            lessonTitle: 'Переменные',
            stepIds: [STEP3_ID, 'step-4'],
          },
        ],
      },
    ],
  };

  /**
   * Создаёт StepViewStory с замоканным appApi. Ключи `appApiOverrides`:
   * `get-student-by-user` — запись студента (функция — студент не найден),
   * `complete-step` — ответ `completeStep`; остальное — `execute` legacy.
   */
  function makeStory(
    appApiOverrides?: Record<string, unknown>,
    customStep?: Record<string, unknown> | Refusal,
  ) {
    const studentOverride = appApiOverrides?.['get-student-by-user'];
    const student =
      typeof studentOverride === 'function'
        ? undefined
        : ((studentOverride ?? mockStudent) as LegacyStudent);
    const completeStep = appApiOverrides?.['complete-step'] ?? {
      level: 'step',
      currentStepId: STEP2_ID,
    };

    const step = customStep ?? {
      uuid: STEP1_ID,
      moduleId: 'mod-1',
      kind: 'text',
      description: 'Изучите основы',
      content: 'Контент шага',
      status: 'published',
      createdAt: Date.parse('2026-01-01T00:00:00.000Z'),
    };
    const dispatch = dmgDispatch(
      {
        getStream: () => streamView(mockStream),
        ...studentAnswers(student, mockStream.contentSnapshot),
        completeStep: () => completeStep,
        // Шаги студент читает из потока по снимку (Ф4а): getStep курса не вызывается
        getStreamStep: () => step,
        getStreamLessonSteps: (input) =>
          Object.fromEntries(
            (input as { lessonIds: string[] }).lessonIds.map((lessonId) => [
              lessonId,
              step instanceof Refusal
                ? []
                : (
                    mockStream.contentSnapshot
                      .flatMap((p) => p.lessons)
                      .find((l) => l.lessonId === lessonId)?.stepIds ?? []
                  ).map((uuid) => ({
                    uuid,
                    description: (step as { description: string }).description,
                    status: 'published',
                  })),
            ]),
          ),
      },
      MODULES,
    );

    const story = new StepViewStory();
    story.init({
      appApi: { dispatch },
      callers: testCallers,
    } as never);
    return { story, dispatch };
  }

  // ── Ф4а: чтение из потока по снимку ──

  const draftStep = {
    uuid: STEP1_ID,
    moduleId: 'mod-1',
    kind: 'text',
    description: 'Шаг снят с публикации',
    content: 'Тело снятого шага',
    status: 'draft',
    createdAt: Date.parse('2026-01-01T00:00:00.000Z'),
  };

  test('Ф4а: шаг, снятый с публикации после сборки снимка, студенту открывается — без отметки статуса', async () => {
    const { story } = makeStory(undefined, draftStep);

    const response = await story.handleCallback(
      'my-study:continue',
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    const text = String(response.screen?.text);
    expect(text).toContain('Тело снятого шага');
    expect(text).not.toContain('🚧');
    expect(text).not.toContain('Черновик');
  });

  test('Ф4а: шаг студенту читается через getStreamStep потока студента, getStep курса не вызывается', async () => {
    const { story, dispatch } = makeStory(undefined, draftStep);

    await story.handleCallback('my-study:continue', studentActor, session);

    const calls = dispatch.mock.calls.map(
      ([, command]: [unknown, Command, unknown]) => command,
    );
    expect(calls.map((c) => c.uc)).not.toContain('getStep');
    expect(calls.map((c) => c.uc)).not.toContain('getStepsByLessons');
    expect(calls.find((c) => c.uc === 'getStreamStep')?.input).toEqual({
      streamId: STREAM_ID,
      stepId: STEP1_ID,
    });
  });

  test('Ф4а: просмотр пройденного шага из потока — список шагов урока через getStreamLessonSteps, без отметки', async () => {
    const { story, dispatch } = makeStory(undefined, draftStep);

    const response = await story.handleCallback(
      `my-study:view:${STREAM_ID}:${STEP2_ID}`,
      studentActor,
      session,
    );

    const calls = dispatch.mock.calls.map(
      ([, command]: [unknown, Command, unknown]) => command.uc,
    );
    expect(calls).toContain('getStreamLessonSteps');
    expect(calls).not.toContain('getStepsByLessons');
    expect(String(response.screen?.text)).not.toContain('🚧');
  });

  test('my-study:continue — экран текущего шага с телом', async () => {
    const { story } = makeStory();

    const response = await story.handleCallback(
      'my-study:continue',
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    const text = String(response.screen?.text);
    expect(text).toContain('Поток:');
    expect(text).toContain('Python');
    expect(text).toContain('Проект:');
    expect(text).toContain('Основы');
    expect(text).toContain('Урок:');
    expect(text).toContain('Введение');
    expect(text).toContain('p1\\-l1');
    expect(text).toContain('Шаг 1 из 2:');
    expect(text).toContain('Изучите основы');
    expect(text).toContain('Контент шага');

    const btnTexts =
      response.screen?.keyboard?.rows.flat().map((b) => b.text) ?? [];
    expect(btnTexts.some((t) => t.includes('Выполнено'))).toBe(true);
    // Шаг выдаётся новым сообщением (история пройденных шагов)
    expect(response.newMessage).toBe(true);
  });

  test('my-study:continue — отказ getStreamStep: экран ошибки ucErrorNotify', async () => {
    const { story } = makeStory(undefined, stepNotFound());

    const response = await story.handleCallback(
      'my-study:continue',
      studentActor,
      session,
    );
    expect(response.notify?.kind).toBe('warn');
    expect(String(response.notify?.text)).toContain('Шаг не найден');
    expect(response.screen).toBeUndefined();
  });

  test('my-study:continue — «↩️ Главное меню» последней строкой', async () => {
    const { story } = makeStory();

    const response = await story.handleCallback(
      'my-study:continue',
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    const rows = response.screen?.keyboard?.rows ?? [];
    const lastRow = rows[rows.length - 1]!;
    expect(lastRow[0]!.text).toBe('↩️ Главное меню');
    expect(lastRow[0]!.code).toBe('app:main-menu');
  });

  test('complete level=step — экран следующего шага', async () => {
    const customStep = {
      uuid: STEP2_ID,
      moduleId: 'mod-1',
      kind: 'code',
      description: 'Напишите код',
      code: 'console.log(1)',
      status: 'published',
      createdAt: Date.parse('2026-01-01T00:00:00.000Z'),
    };

    const { story } = makeStory({}, customStep);

    const response = await story.handleCallback(
      `complete:${STREAM_ID}:${STEP1_ID}`,
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    const text = String(response.screen?.text);
    expect(text).toContain('Шаг 2 из 2:');
    expect(text).toContain('Напишите код');

    const btnTexts =
      response.screen?.keyboard?.rows.flat().map((b) => b.text) ?? [];
    expect(btnTexts.some((t) => t.includes('Выполнено'))).toBe(true);
    // Следующий шаг — новым сообщением, прежний шаг остаётся в истории
    expect(response.newMessage).toBe(true);
  });

  test('my-study:view — просмотр пройденного шага: edit на месте (без newMessage)', async () => {
    const { story } = makeStory();

    const response = await story.handleCallback(
      `my-study:view:${STREAM_ID}:${STEP2_ID}`,
      studentActor,
      session,
    );

    expect(response.newMessage).toBeUndefined();
  });

  test('code-шаг с ` и \\ — содержимое экранировано в блоке кода', async () => {
    // Прод-кейс: console.log('\n=== Оклады ===') — голый \ внутри ```
    // съедал 'n', бэктик преждевременно закрывал блок
    const customStep = {
      uuid: STEP1_ID,
      moduleId: 'mod-1',
      kind: 'code',
      description: 'Шаблонные строки',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: ${y} — код урока с шаблонной строкой, проверяем как есть
      code: 'const s = `x\\n${y}`;',
      status: 'published',
      createdAt: Date.parse('2026-01-01T00:00:00.000Z'),
    };

    const { story } = makeStory({}, customStep);

    const response = await story.handleCallback(
      'my-study:continue',
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    const text = String(response.screen?.text);
    // Блок присутствует
    expect(text).toContain('```');
    // Бэктик и слеш экранированы: \\`x\\\\n${y}\\`
    // biome-ignore lint/suspicious/noTemplateCurlyInString: ${y} — из кода урока
    expect(text).toContain('\\`x\\\\n${y}\\`');
    // Внутри блока нет голого слеша перед n (признак бага)
    expect(text).not.toMatch(/[^\\]\\n\$/);
  });

  test('complete — already_completed — показывает актуальный текущий шаг (идемпотентность)', async () => {
    const { story } = makeStory({
      'complete-step': {
        level: 'already_completed',
        currentStepId: STEP1_ID,
      },
    });

    const response = await story.handleCallback(
      `complete:${STREAM_ID}:${STEP1_ID}`,
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    // Повторное нажатие «Выполнено» не должно показывать «поток завершён»,
    // пока в программе остались непройденные шаги
    expect(String(response.screen?.text)).not.toContain(
      'Поток полностью завершён',
    );
    expect(String(response.screen?.text)).toContain('Шаг 1 из 2:');

    const btnTexts =
      response.screen?.keyboard?.rows.flat().map((b) => b.text) ?? [];
    expect(btnTexts.some((t) => t.includes('Выполнено'))).toBe(true);
  });

  /** Студент, прошедший все шаги программы (итоговый статус ещё ставит ментор). */
  const finishedStudent = {
    ...mockStudent,
    currentStepId: STEP3_ID,
    steps: [
      {
        stepId: STEP1_ID,
        status: 'completed',
        issuedAt: Date.parse('2026-01-02T00:00:00.000Z'),
      },
      {
        stepId: STEP2_ID,
        status: 'completed',
        issuedAt: Date.parse('2026-01-03T00:00:00.000Z'),
      },
      {
        stepId: STEP3_ID,
        status: 'completed',
        issuedAt: Date.parse('2026-01-04T00:00:00.000Z'),
      },
      {
        stepId: STEP3_ID,
        status: 'completed',
        issuedAt: Date.parse('2026-01-05T00:00:00.000Z'),
      },
    ],
  };

  test('my-study:continue — все шаги пройдены (статус ещё active) — экран завершения потока', async () => {
    // Прод-кейс: после прохождения всей программы «Продолжить учёбу» вело
    // на уже завершённый шаг с кнопкой «Выполнено» — повторный клик давал
    // same-content edit и ошибку Telegram «message is not modified»
    const { story } = makeStory({
      'get-student-by-user': finishedStudent,
    });

    const response = await story.handleCallback(
      'my-study:continue',
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    expect(String(response.screen?.text)).toContain('Поток полностью завершён');

    // Кнопки «Выполнено» нет — экран финальный
    const btnTexts =
      response.screen?.keyboard?.rows.flat().map((b) => b.text) ?? [];
    expect(btnTexts.some((t) => t.includes('Выполнено'))).toBe(false);
    expect(btnTexts.some((t) => t.includes('Главное меню'))).toBe(true);
  });

  test('complete — already_completed на последнем шаге — экран завершения потока', async () => {
    // Повторный клик «Выполнено» на последнем шаге: вместо дубля шага —
    // финальный экран (контент меняется, edit проходит)
    const { story } = makeStory({
      'get-student-by-user': finishedStudent,
      'complete-step': {
        level: 'already_completed',
        currentStepId: STEP3_ID,
      },
    });

    const response = await story.handleCallback(
      `complete:${STREAM_ID}:${STEP3_ID}`,
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    expect(String(response.screen?.text)).toContain('Поток полностью завершён');
  });

  test('complete — сверяет student.streamId с streamId из callback', async () => {
    const { story } = makeStory({
      'get-student-by-user': { ...mockStudent, streamId: 'other-stream' },
    });

    const response = await story.handleCallback(
      `complete:${STREAM_ID}:${STEP1_ID}`,
      studentActor,
      session,
    );

    expect(String(response.screen?.text)).toContain('не соответствует');
  });

  test('complete — код кнопки содержит streamId и stepId (без studentId)', async () => {
    const { story } = makeStory();

    const response = await story.handleCallback(
      'my-study:continue',
      studentActor,
      session,
    );

    const btnCodes =
      response.screen?.keyboard?.rows.flat().map((b) => b.code) ?? [];
    const completeCode = btnCodes.find((c) =>
      c?.startsWith('step-view:complete:'),
    );
    expect(completeCode).toBeDefined();

    const parts = completeCode!.split(':');
    expect(parts.length).toBe(4);
    expect(parts[2]).toBe(STREAM_ID);
    expect(parts[3]).toBe(STEP1_ID);
  });

  test('при завершении урока — поздравление и кнопка «Начать следующий урок»', async () => {
    const { story } = makeStory({
      'complete-step': {
        level: 'lesson',
        completedLessonId: 'lesson-uuid-1',
        currentStepId: STEP3_ID,
      },
    });

    const response = await story.handleCallback(
      `complete:${STREAM_ID}:${STEP1_ID}`,
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    expect(String(response.screen?.text)).toContain('завершён');
    const btnTexts =
      response.screen?.keyboard?.rows.flat().map((b) => b.text) ?? [];
    expect(btnTexts.some((t) => t.includes('Начать следующий урок'))).toBe(
      true,
    );
    // Поздравление с завершением урока — новым сообщением
    expect(response.newMessage).toBe(true);

    expect(String(response.screen?.text)).toContain('📊');
    expect(String(response.screen?.text)).toContain('Прогресс по модулю');
    expect(String(response.screen?.text)).toContain('Прогресс по проекту');
  });

  test('при завершении проекта — поздравление и кнопка «Начать следующий проект»', async () => {
    const { story } = makeStory({
      'complete-step': {
        level: 'project',
        completedProjectId: 'project-uuid-1',
        currentStepId: STEP5_ID,
      },
    });

    const response = await story.handleCallback(
      `complete:${STREAM_ID}:${STEP1_ID}`,
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    expect(String(response.screen?.text)).toContain('завершён');
    const btnTexts =
      response.screen?.keyboard?.rows.flat().map((b) => b.text) ?? [];
    expect(btnTexts.some((t) => t.includes('Начать следующий проект'))).toBe(
      true,
    );
  });

  test('при завершении потока — сообщение о полном завершении', async () => {
    const { story } = makeStory({
      'complete-step': { level: 'stream' },
    });

    const response = await story.handleCallback(
      `complete:${STREAM_ID}:${STEP1_ID}`,
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    expect(String(response.screen?.text)).toContain('Поток полностью завершён');
  });

  // ── my-study:view (просмотр завершённого шага) ──

  test('my-study:view — просмотр completed шага с шагами урока', async () => {
    const customStep2 = {
      uuid: STEP2_ID,
      moduleId: 'mod-1',
      kind: 'text',
      description: 'Второй шаг',
      content: 'Контент 2',
      status: 'published',
      createdAt: Date.parse('2026-01-01T00:00:00.000Z'),
    };

    const { story } = makeStory({}, customStep2);

    const response = await story.handleCallback(
      `my-study:view:${STREAM_ID}:${STEP2_ID}`,
      studentActor,
      session,
    );
    assertDialogResponseMarkdownSafe(response);

    const text = String(response.screen?.text);
    expect(text).toContain('Контент 2');
    expect(text).toContain('Шаги урока');

    // Нет кнопки «✅ Выполнено» для completed шага
    const btnTexts =
      response.screen?.keyboard?.rows.flat().map((b) => b.text) ?? [];
    expect(btnTexts.some((t) => t.includes('Выполнено'))).toBe(false);
  });

  test('my-study:view — ◀️/▶️ навигация по завершённым шагам', async () => {
    const { story } = makeStory();

    // STEP1, STEP2 completed → просмотр STEP1: есть «Вперёд», нет «Назад»
    const resp1 = await story.handleCallback(
      `my-study:view:${STREAM_ID}:${STEP1_ID}`,
      studentActor,
      session,
    );
    const btns1 = resp1.screen?.keyboard?.rows.flat() ?? [];
    expect(btns1.some((b) => b.text.includes('Вперёд'))).toBe(true);
    expect(btns1.some((b) => b.text.includes('Назад к уроку'))).toBe(true);

    // Просмотр STEP2 (последний): есть «Назад», нет «Вперёд»
    const resp2 = await story.handleCallback(
      `my-study:view:${STREAM_ID}:${STEP2_ID}`,
      studentActor,
      session,
    );
    const btns2 = resp2.screen?.keyboard?.rows.flat() ?? [];
    expect(btns2.some((b) => b.text.includes('◀️ Назад'))).toBe(true);
    expect(btns2.some((b) => b.text.includes('Вперёд'))).toBe(false);
  });

  test('my-study:view — несуществующий stepId → шаг не найден', async () => {
    const { story } = makeStory();

    const response = await story.handleCallback(
      `my-study:view:${STREAM_ID}:aaaa-aaaa`,
      studentActor,
      session,
    );

    expect(String(response.screen?.text)).toContain('не найден');
  });

  // ── my-study:continue для завершившего ──

  test('my-study:continue для завершившего студента — поздравление', async () => {
    const { story } = makeStory({
      'get-student-by-user': { ...mockStudent, status: 'advanced' },
    });

    const response = await story.handleCallback(
      'my-study:continue',
      studentActor,
      session,
    );

    expect(String(response.screen?.text)).toContain('завершили');
  });
});

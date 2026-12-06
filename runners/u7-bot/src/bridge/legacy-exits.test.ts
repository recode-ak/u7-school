import { describe, expect, test } from 'bun:test';
import {
  CourseCardScreenDef,
  CourseWishScreenDef,
  ModuleWishScreenDef,
  OpenSchoolUiSetDef,
  ReviewHubScreenDef,
  ReviewInputScreenDef,
  SchoolHubScreenDef,
  SchoolReviewsScreenDef,
  StreamCardScreenDef,
  StreamCatalogScreenDef,
  StreamCreateScreenDef,
  StreamEnrolledScreenDef,
  StreamInviteScreenDef,
  StreamLeftScreenDef,
  StreamModulePickScreenDef,
  StudyProgressScreenDef,
} from '@u7-scl/ui';
import { testTrace } from 'dmg-core/testing';
import { UiIds } from 'dmg-ui';
import type { ConversationExits } from 'dmg-ui/chat-ui';
import { Handoffs } from './handoffs';
import { LegacyExits } from './legacy-exits';

// Приёмник выходов беседы: известный выход — передача «в старое» с кодом
// экрана старого механизма (у выходов с данными — по данным), прочее и данные
// не по схеме — отказ без передачи.

const PEER = '1001';
const ids = new UiIds(OpenSchoolUiSetDef);
const HUB = ids.screen(SchoolHubScreenDef);

/** Приёмник через порт беседы: так его зовёт пакет. */
const exitsOf = (handoffs: Handoffs): ConversationExits =>
  new LegacyExits(handoffs);

const COURSE_ID = '0b9d3a52-6f0e-4c1c-9d58-2f4f0e1a7a01';
const STREAM_ID = '5c1f7a40-2b8e-4d6a-9f13-7e0c4b2a8d11';
const STUDENT_ID = 'a3d2b6c1-4e5f-4a7b-8c9d-0e1f2a3b4c5d';

const exitOf = (screen: string, exit: string, data?: unknown) => ({
  peer: PEER,
  person: '11111111-1111-4111-8111-111111111111',
  screen,
  exit,
  ...(data === undefined ? {} : { data }),
});

describe('LegacyExits', () => {
  test('хаб → «mainMenu»: принят, собеседнику передача в главное меню', async () => {
    const handoffs = new Handoffs();

    const accepted = await exitsOf(handoffs).accept(
      exitOf(HUB, 'mainMenu'),
      testTrace(),
    );

    expect(accepted).toBe(true);
    expect(handoffs.take(PEER)).toEqual({
      to: 'legacy',
      code: 'app:main-menu',
    });
  });

  const MAIN_MENU_SCREENS = [
    ['каталога курсов', CourseCardScreenDef],
    ['желания модуля', ModuleWishScreenDef],
    ['приглашения на поток', StreamInviteScreenDef],
    ['хаба отзывов', ReviewHubScreenDef],
    ['каталога потоков', StreamCatalogScreenDef],
    ['«Вы записаны»', StreamEnrolledScreenDef],
    ['«Вы покинули учёбу»', StreamLeftScreenDef],
    ['прогресса студента', StudyProgressScreenDef],
  ] as const;

  for (const [title, screen] of MAIN_MENU_SCREENS) {
    test(`${title} → «mainMenu»: принят, передача в главное меню`, async () => {
      const handoffs = new Handoffs();

      const accepted = await exitsOf(handoffs).accept(
        exitOf(ids.screen(screen), 'mainMenu'),
        testTrace(),
      );

      expect(accepted).toBe(true);
      expect(handoffs.take(PEER)).toEqual({
        to: 'legacy',
        code: 'app:main-menu',
      });
    });
  }

  test('«Вы записаны» → «study»: передача в учёбу кодом кнопки меню моста learning (код прошлых сообщений)', async () => {
    const handoffs = new Handoffs();

    const accepted = await exitsOf(handoffs).accept(
      exitOf(ids.screen(StreamEnrolledScreenDef), 'study'),
      testTrace(),
    );

    expect(accepted).toBe(true);
    expect(handoffs.take(PEER)).toEqual({
      to: 'legacy',
      code: 'learning:hub:my-study',
    });
  });

  test('карточка потока → «students» с потоком: передача в монитор студентов старого механизма', async () => {
    const handoffs = new Handoffs();

    const accepted = await exitsOf(handoffs).accept(
      exitOf(ids.screen(StreamCardScreenDef), 'students', {
        streamId: STREAM_ID,
      }),
      testTrace(),
    );

    expect(accepted).toBe(true);
    expect(handoffs.take(PEER)).toEqual({
      to: 'legacy',
      code: `mentor:monitor:students:${STREAM_ID}`,
    });
  });

  test.each([
    ['result', `mentor:monitor:complete:${STUDENT_ID}`],
    ['history', `mentor:monitor:history:${STUDENT_ID}`],
  ])(
    'прогресс студента → «%s» с записью студента: передача в монитор старого механизма — %s',
    async (exit, code) => {
      const handoffs = new Handoffs();

      const accepted = await exitsOf(handoffs).accept(
        exitOf(ids.screen(StudyProgressScreenDef), exit, {
          studentId: STUDENT_ID,
        }),
        testTrace(),
      );

      expect(accepted).toBe(true);
      expect(handoffs.take(PEER)).toEqual({ to: 'legacy', code });
    },
  );

  test('карточка потока → «myStreams»: передача в список потоков ментора', async () => {
    const handoffs = new Handoffs();

    const accepted = await exitsOf(handoffs).accept(
      exitOf(ids.screen(StreamCardScreenDef), 'myStreams'),
      testTrace(),
    );

    expect(accepted).toBe(true);
    expect(handoffs.take(PEER)).toEqual({
      to: 'legacy',
      code: 'mentor:my-streams:list',
    });
  });

  test.each([
    ['выбор модуля мастера потока', StreamModulePickScreenDef],
    ['форма мастера потока', StreamCreateScreenDef],
  ] as const)(
    '%s → «myStreams»: передача в список потоков ментора',
    async (_, screen) => {
      const handoffs = new Handoffs();

      const accepted = await exitsOf(handoffs).accept(
        exitOf(ids.screen(screen), 'myStreams'),
        testTrace(),
      );

      expect(accepted).toBe(true);
      expect(handoffs.take(PEER)).toEqual({
        to: 'legacy',
        code: 'mentor:my-streams:list',
      });
    },
  );

  test('желание курса → «questionnaire» с курсом: передача на продолжение анкеты курса', async () => {
    const handoffs = new Handoffs();

    const accepted = await exitsOf(handoffs).accept(
      exitOf(ids.screen(CourseWishScreenDef), 'questionnaire', {
        courseId: COURSE_ID,
      }),
      testTrace(),
    );

    expect(accepted).toBe(true);
    expect(handoffs.take(PEER)).toEqual({
      to: 'legacy',
      code: `questionnaire:fill:resume:${COURSE_ID}`,
    });
  });

  test('ввод отзыва → «sent» и «updated»: не принят — их исполняет беседа, передачи нет', async () => {
    const handoffs = new Handoffs();
    const exits = exitsOf(handoffs);
    const input = ids.screen(ReviewInputScreenDef);

    const answers = [
      await exits.accept(exitOf(input, 'sent'), testTrace()),
      await exits.accept(exitOf(input, 'updated'), testTrace()),
    ];

    expect(answers).toEqual([false, false]);
    expect(handoffs.take(PEER)).toBeUndefined();
  });

  test('выход с данными не по схеме или без данных: не принят, передачи нет', async () => {
    const handoffs = new Handoffs();
    const exits = exitsOf(handoffs);
    const course = ids.screen(CourseWishScreenDef);

    const answers = [
      await exits.accept(exitOf(course, 'questionnaire'), testTrace()),
      await exits.accept(
        exitOf(course, 'questionnaire', { courseId: 'не-uuid' }),
        testTrace(),
      ),
      await exits.accept(
        exitOf(course, 'questionnaire', { courseId: 'a:b' }),
        testTrace(),
      ),
      await exits.accept(exitOf(course, 'questionnaire', {}), testTrace()),
      await exits.accept(
        exitOf(course, 'questionnaire', { courseId: 42 }),
        testTrace(),
      ),
    ];

    expect(answers).toEqual([false, false, false, false, false]);
    expect(handoffs.take(PEER)).toBeUndefined();
  });

  test('чужой экран или неизвестный выход: не принят, передачи нет', async () => {
    const handoffs = new Handoffs();
    const exits = exitsOf(handoffs);

    const answers = [
      await exits.accept(
        exitOf(ids.screen(SchoolReviewsScreenDef), 'streams'),
        testTrace(),
      ),
      await exits.accept(exitOf(HUB, 'info'), testTrace()),
      await exits.accept(
        exitOf(ids.screen(CourseCardScreenDef), 'enroll'),
        testTrace(),
      ),
    ];

    expect(answers).toEqual([false, false, false]);
    expect(handoffs.take(PEER)).toBeUndefined();
  });
});

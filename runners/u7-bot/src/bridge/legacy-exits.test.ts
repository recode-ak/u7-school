import { describe, expect, test } from 'bun:test';
import {
  CourseCardScreenDef,
  CourseWishScreenDef,
  MentorStreamsScreenDef,
  ModuleWishScreenDef,
  OpenSchoolUiSetDef,
  ReviewHubScreenDef,
  ReviewInputScreenDef,
  SchoolHubScreenDef,
  SchoolReviewsScreenDef,
  StreamCardScreenDef,
  StreamCatalogScreenDef,
  StreamEnrolledScreenDef,
  StreamInviteScreenDef,
  StreamLeftScreenDef,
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

const STUDENT_ID = 'a3d2b6c1-4e5f-4a7b-8c9d-0e1f2a3b4c5d';
const COURSE_ID = '0b9d3a52-6f0e-4c1c-9d58-2f4f0e1a7a01';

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
    ['списка потоков ментора', MentorStreamsScreenDef],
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
      // Выходы из прошлых снимков беседы: «Мои потоки» и «Итог» стали переходами.
      await exits.accept(
        exitOf(ids.screen(StreamCardScreenDef), 'myStreams'),
        testTrace(),
      ),
      await exits.accept(
        exitOf(ids.screen(StudyProgressScreenDef), 'result', {
          studentId: STUDENT_ID,
        }),
        testTrace(),
      ),
    ];

    expect(answers).toEqual([false, false, false, false, false]);
    expect(handoffs.take(PEER)).toBeUndefined();
  });
});

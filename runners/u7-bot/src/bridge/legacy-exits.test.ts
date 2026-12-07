import { describe, expect, test } from 'bun:test';
import {
  CourseCardScreenDef,
  CourseWishScreenDef,
  OpenSchoolUiSetDef,
  ReviewInputScreenDef,
  SchoolHubScreenDef,
  SchoolReviewsScreenDef,
  StreamCardScreenDef,
  StreamEnrolledScreenDef,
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
  // Выходы «В главное меню» и «В мою учёбу» исполняет беседа (`after` у
  // исхода): в старый механизм они не идут.
  test('«mainMenu» и «study» — не приняты, передачи нет: их исполняет беседа', async () => {
    const handoffs = new Handoffs();
    const exits = exitsOf(handoffs);
    const enrolled = ids.screen(StreamEnrolledScreenDef);

    const answers = [
      await exits.accept(exitOf(HUB, 'mainMenu'), testTrace()),
      await exits.accept(
        exitOf(ids.screen(CourseCardScreenDef), 'mainMenu'),
        testTrace(),
      ),
      await exits.accept(exitOf(enrolled, 'mainMenu'), testTrace()),
      await exits.accept(exitOf(enrolled, 'study'), testTrace()),
    ];

    expect(answers).toEqual([false, false, false, false]);
    expect(handoffs.take(PEER)).toBeUndefined();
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

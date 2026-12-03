import { beforeEach, describe, expect, it } from 'bun:test';
import {
  RequestGroupReviewJobDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream';
import { Trace } from 'dmg-core/app';
import { expectOk } from 'dmg-core/testing';
import {
  makeEnv,
  OTHER_STREAM,
  SCHOOL,
  studentState,
  T0,
} from '../../student/uc/student-uc.fixture';
import { GroupReviewRepoFake } from '../group-review.repo.fake';
import { GroupReviewId } from '../group-review-id';
import { RequestGroupReviewJob } from './request-group-review.job';

// Job «спросить организаторов о выпускниках» (Ф7.2, В8): раз в сутки собирает
// кандидатов, `AlumniReviewDqs.toAsk(now, метка круга)` отбирает, о ком
// спросить, и в одной UoW круг записывает метку и публикует одно событие
// `requested { count }`. Ветки отбора (основания, срок, метка) — тесты DQS и
// сборщика; здесь — проводка: срок и зона школы из `StreamDeps`, чтение и
// запись круга, один круг на школу, повтор, сбой записи. Зона школы —
// Asia/Oral (UTC+5): полночь местного = 19:00 UTC накануне.

const DAY = 24 * 60 * 60 * 1000;
const REVIEW = GroupReviewId.of(SCHOOL);
const REQUESTED = 'stream.group-review.requested';

/** Прогон Job в расписании: 04:00 UTC = 09:00 по школе, 1 декабря 2026. */
const NOW = Date.UTC(2026, 11, 1, 4);
/** Через 6 месяцев после вопроса (1 июня 2027): не ответившие спрашиваются снова. */
const AGAIN = Date.UTC(2027, 5, 1, 4);

const USER_A = 'a0000000-0000-4000-8000-00000000000a';
const USER_B = 'b0000000-0000-4000-8000-00000000000b';
const USER_C = 'c0000000-0000-4000-8000-00000000000c';
const YOUNG_USER = 'd0000000-0000-4000-8000-00000000000d';
const MENTOR_USER = 'e0000000-0000-4000-8000-00000000000e';
const WALKING_USER = 'f0000000-0000-4000-8000-00000000000f';

const recordId = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

type Preference = 'undecided' | 'wants_next' | 'wants_repeat';

/** Запись-выпускник: выпуск в `completedAt` (по умолчанию `T0`), выбор «что дальше». */
const graduate = (
  n: number,
  userId: string,
  extra: { preference?: Preference; completedAt?: number } = {},
) =>
  studentState('advanced', {
    uuid: recordId(n),
    userId,
    completedAt: extra.completedAt ?? T0,
    completionDetails: { nextPreference: extra.preference ?? 'undecided' },
  });

/** Трое давних выпускников — каждый со своим выбором «что дальше». */
const three = () => [
  graduate(1, USER_A, { preference: 'undecided' }),
  graduate(2, USER_B, { preference: 'wants_next' }),
  graduate(3, USER_C, { preference: 'wants_repeat' }),
];

let env: ReturnType<typeof makeEnv>;
let reviews: GroupReviewRepoFake;
let months: number;

/** Прогон Job в момент `at`; события шины — в `env.ctx.published`. */
async function sweepAt(at: number) {
  env.ctx.setNow(at);
  const deps = {
    ...env.deps,
    groupReviews: reviews,
    alumniReviewMonths: months,
    school: {
      ...env.deps.school,
      rolesOf: (userId: string) =>
        userId === MENTOR_USER ? ['MENTOR' as const] : [],
    },
  };
  const job = new RequestGroupReviewJob(deps, StreamModuleDef);
  return expectOk(await job.handle(Trace.forJob(RequestGroupReviewJobDef)));
}

const events = () => env.ctx.published.map((e) => [e.name, e.payload]);
const asked = (count: number) => [REQUESTED, { reviewId: REVIEW, count }];
const stored = () => reviews.restoredOrThrow(REVIEW).snapshot();

beforeEach(() => {
  env = makeEnv();
  reviews = new GroupReviewRepoFake();
  months = 6;
});

describe('RequestGroupReviewJob — кому пора', () => {
  it('никому не пора: ни записи, ни события, круг не создаётся', async () => {
    env.seedStudents(
      graduate(1, USER_A, { completedAt: NOW - 30 * DAY }),
      graduate(2, USER_B, { completedAt: NOW - 100 * DAY }),
    );

    expect(await sweepAt(NOW)).toMatchObject({ failed: 0 });

    expect(events()).toEqual([]);
    expect(reviews.saved).toEqual([]);
    expect(reviews.restored(REVIEW)).toBeUndefined();
  });

  it('пора троим: одно событие requested с count 3 и метка круга = now; молодой, с ролью школы и учащийся не в счёте', async () => {
    env.seedStudents(
      ...three(),
      graduate(4, YOUNG_USER, { completedAt: NOW - 30 * DAY }),
      graduate(5, MENTOR_USER),
      graduate(6, WALKING_USER),
      studentState('active', {
        uuid: recordId(7),
        userId: WALKING_USER,
        streamId: OTHER_STREAM,
      }),
    );

    expect(await sweepAt(NOW)).toEqual({ processed: 1, failed: 0 });

    expect(events()).toEqual([asked(3)]);
    // Новый круг: создан в прогоне и сразу записан с первым вопросом
    expect(stored()).toMatchObject({
      uuid: REVIEW,
      requestedAt: NOW,
      version: 1,
    });
    expect(reviews.saved).toHaveLength(1);
  });

  it('срок пересмотра берётся из StreamDeps.alumniReviewMonths, а не зашит', async () => {
    months = 12;
    env.seedStudents(graduate(1, USER_A));

    await sweepAt(NOW);
    expect(events()).toEqual([]);

    // 12 месяцев от 1 июня 2026 — начало 1 июня 2027 по школе
    await sweepAt(Date.UTC(2027, 4, 31, 19));
    expect(events()).toEqual([asked(1)]);
  });
});

describe('RequestGroupReviewJob — раз за срок', () => {
  it('повторный прогон в тот же день и до срока пуст: событий и записей больше нет', async () => {
    env.seedStudents(...three());
    await sweepAt(NOW);

    for (const at of [NOW + 2 * 60 * 60 * 1000, NOW + DAY, NOW + 100 * DAY]) {
      expect(await sweepAt(at)).toMatchObject({ failed: 0 });
    }

    expect(events()).toEqual([asked(3)]);
    expect(reviews.saved).toHaveLength(1);
    expect(stored()).toMatchObject({ requestedAt: NOW, version: 1 });
  });

  it('спрашиваем о новом, число в вопросе — весь список экрана: трое не ответили, четвёртый созрел — count 4, а не 1', async () => {
    env.seedStudents(
      ...three(),
      graduate(4, YOUNG_USER, { completedAt: T0 + 10 * DAY }),
    );
    await sweepAt(NOW);

    await sweepAt(NOW + 15 * DAY);

    expect(events()).toEqual([asked(3), asked(4)]);
  });

  it('не ответившие через срок: снова одно событие, метка и версия круга растут', async () => {
    env.seedStudents(...three());
    await sweepAt(NOW);

    await sweepAt(AGAIN);

    expect(events()).toEqual([asked(3), asked(3)]);
    expect(stored()).toMatchObject({
      uuid: REVIEW,
      requestedAt: AGAIN,
      version: 2,
    });
  });
});

describe('RequestGroupReviewJob — сбой записи', () => {
  it('запись круга упала: failed 1 в отчёте без исключения, ошибка в логе, события и метки нет — следующий прогон спросит снова', async () => {
    env.seedStudents(...three());
    reviews.failOn(REVIEW);

    expect(await sweepAt(NOW)).toEqual({ processed: 0, failed: 1 });

    expect(events()).toEqual([]);
    expect(reviews.restored(REVIEW)).toBeUndefined();
    expect(env.ctx.logs).toContainEqual(
      expect.objectContaining({
        level: 'error',
        source: 'requestGroupReview',
      }),
    );

    // Следующий прогон на исправной базе: метки нет — спрашиваем всех
    reviews = new GroupReviewRepoFake();
    expect(await sweepAt(NOW + DAY)).toEqual({ processed: 1, failed: 0 });
    expect(events()).toEqual([asked(3)]);
  });
});

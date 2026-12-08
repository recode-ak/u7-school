import { beforeEach, describe, expect, it } from 'bun:test';
import {
  PeerReviewModuleDef,
  type ReviewCampaignState,
} from '@u7-scl/domain/peer-review';
import { StudentEvents } from '@u7-scl/domain/stream/contract';
import { type EnvelopeOf, ModuleFacades } from 'dmg-core/app';
import {
  expectIdempotentReaction,
  expectOk,
  MemoryBus,
  StubFacade,
  TEST_NOW,
  testAppContext,
} from 'dmg-core/testing';
import { ReviewRepoFake } from '../../review/review.repo.fake';
import { campaign, DAY } from '../review-campaign.fixture';
import { ReviewCampaignRepoFake } from '../review-campaign.repo.fake';
import { CloseLeftCampaignEr } from './close-left-campaign.er';

// Возврат студента закрывает окно «ушёл» этой пары (Ф4, О-1, решение B):
// кампания `completed` и чужие пары не затрагиваются, события не публикуются.

const SCOPE = '11111111-1111-4111-8111-111111111111';
const OTHER_SCOPE = '11111111-1111-4111-8111-111111111112';
const SUBJECT = '77777777-7777-4777-8777-777777777777';
const OTHER_SUBJECT = '77777777-7777-4777-8777-777777777778';
const MENTOR = '66666666-6666-4666-8666-666666666666';
const STUDENT = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

let campaigns: ReviewCampaignRepoFake;
let ctx: ReturnType<typeof testAppContext>;

beforeEach(() => {
  campaigns = new ReviewCampaignRepoFake();
  ctx = testAppContext();
});

const makeEr = () =>
  new CloseLeftCampaignEr(
    {
      app: ctx.app,
      facades: new ModuleFacades([new StubFacade(PeerReviewModuleDef)]),
      campaigns,
      reviews: new ReviewRepoFake(),
    },
    PeerReviewModuleDef,
  );

/** Кампания пары: окно открыто на 6 суток после `TEST_NOW`, если не сказано иное. */
const seeded = (
  subjectOutcome: 'completed_passed' | 'dropped' | 'never_started',
  over: Partial<ReviewCampaignState> = {},
): ReviewCampaignState =>
  campaign({
    scopeId: SCOPE,
    subjectId: SUBJECT,
    createdAt: TEST_NOW - DAY,
    expiresAt: TEST_NOW + 6 * DAY,
    participants: [],
    payload: { subjectOutcome, mentorId: MENTOR },
    ...over,
  });

function reinstated(
  streamId = SCOPE,
  userId = SUBJECT,
): EnvelopeOf<typeof StudentEvents.reinstated> {
  return {
    ...StudentEvents.reinstated.make({ studentId: STUDENT, userId, streamId }),
    eventId: crypto.randomUUID(),
    occurredAt: TEST_NOW,
    aggregateId: STUDENT,
    cause: { kind: 'request', requestId: 'r-1' },
    correlationId: 'c-1',
  };
}

const saved = (): ReviewCampaignState[] =>
  structuredClone([...campaigns.saved]);

describe('CloseLeftCampaignEr — закрытие окна «ушёл»', () => {
  it('открытая «ушёл» — одна запись: expiresAt = now, версия +1, остальное прежнее', async () => {
    const left = seeded('dropped');
    campaigns.seed(left);

    expectOk(await makeEr().handle(reinstated()));

    expect(saved()).toEqual([
      {
        ...left,
        expiresAt: TEST_NOW,
        updatedAt: TEST_NOW,
        version: left.version + 1,
      },
    ]);
  });

  it('never_started — тоже вид «ушёл»: окно закрывается', async () => {
    campaigns.seed(seeded('never_started'));

    expectOk(await makeEr().handle(reinstated()));

    expect(saved().map((c) => c.expiresAt)).toEqual([TEST_NOW]);
  });

  it('событий не публикует (окно читают по времени)', async () => {
    campaigns.seed(seeded('dropped'));

    expectOk(await makeEr().handle(reinstated()));

    expect(ctx.published).toEqual([]);
  });

  it('окно уже закрыто естественно — Ok без записи, expiresAt не перезаписан', async () => {
    campaigns.seed(seeded('dropped', { expiresAt: TEST_NOW - 1 }));

    expectOk(await makeEr().handle(reinstated()));

    expect(saved()).toEqual([]);
  });

  it('окно закрывается ровно сейчас (expiresAt = now) — без записи', async () => {
    campaigns.seed(seeded('dropped', { expiresAt: TEST_NOW }));

    expectOk(await makeEr().handle(reinstated()));

    expect(saved()).toEqual([]);
  });

  it('кампании пары нет — Ok без записи', async () => {
    expectOk(await makeEr().handle(reinstated()));

    expect(saved()).toEqual([]);
    expect(ctx.published).toEqual([]);
  });

  it('есть только «завершил» той же пары — не трогается', async () => {
    campaigns.seed(seeded('completed_passed'));

    expectOk(await makeEr().handle(reinstated()));

    expect(saved()).toEqual([]);
  });

  it('«завершил» и «ушёл» одной пары — закрывается только «ушёл»', async () => {
    const left = seeded('dropped');
    campaigns.seed(seeded('completed_passed'), left);

    expectOk(await makeEr().handle(reinstated()));

    expect(saved().map((c) => c.uuid)).toEqual([left.uuid]);
  });

  it('«ушёл» другого студента или другого потока — не трогается', async () => {
    campaigns.seed(
      seeded('dropped', { subjectId: OTHER_SUBJECT }),
      seeded('dropped', { scopeId: OTHER_SCOPE }),
    );

    expectOk(await makeEr().handle(reinstated()));

    expect(saved()).toEqual([]);
  });

  it('повтор с новым eventId — без записей и событий (D-47)', async () => {
    campaigns.seed(seeded('dropped'));
    const er = makeEr();
    await expectIdempotentReaction({
      event: reinstated(),
      deliver: (event) => er.handle(event),
      published: ctx.published,
      state: () => saved(),
    });
  });
});

describe('CloseLeftCampaignEr.subscribe', () => {
  it('реагирует на student.reinstated из шины', async () => {
    campaigns.seed(seeded('dropped'));
    const bus = new MemoryBus();
    const er = makeEr();
    const pending: Promise<unknown>[] = [];
    const handle = er.handle.bind(er);
    er.handle = (...args) => {
      const done = handle(...args);
      pending.push(done);
      return done;
    };
    er.subscribe(bus);

    bus.publish(reinstated());
    await Promise.all(pending);

    expect(saved().map((c) => c.expiresAt)).toEqual([TEST_NOW]);
  });
});

import { describe, expect, test } from 'bun:test';
import { ReviewAr } from './review.ar';
import { RECIPIENT_ROLE } from './review.constants';
import type { ReviewState } from './review.state';
import { ReviewsAboutDqs } from './reviews-about.dqs';

const SCOPE_A = '22222222-2222-4222-8222-222222222222';
const SCOPE_B = '22222222-2222-4222-8222-333333333333';
const CAMPAIGN = '11111111-1111-4111-8111-111111111111';
const ALICE = '33333333-3333-4333-8333-333333333333';
const MENTOR = '55555555-5555-4555-8555-555555555555';
const ME = '66666666-6666-4666-8666-666666666666';
const U = (n: number) =>
  `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, '0')}`;
const H = (hour: number) => Date.UTC(2026, 8, 20, hour);

/** Отзыв мне от студента Alice; `over` переопределяет поля состояния. */
function review(uuid: string, over: Partial<ReviewState> = {}): ReviewAr {
  const createdAt = over.createdAt ?? H(11);
  return ReviewAr.restore({
    uuid,
    scopeId: SCOPE_A,
    campaignId: CAMPAIGN,
    authorId: ALICE,
    direction: 'student_student',
    authorOutcome: 'completed_passed',
    recipientId: ME,
    text: 'Текст отзыва достаточной длины.',
    createdAt,
    updatedAt: createdAt,
    version: 0,
    ...over,
  });
}

describe('ReviewsAboutDqs.snapshots', () => {
  test('новые наверху: createdAt по убыванию, createdAt — число', () => {
    const list = new ReviewsAboutDqs([
      review(U(1), { createdAt: H(10) }),
      review(U(3), { createdAt: H(12) }),
      review(U(2), { createdAt: H(11) }),
    ]).snapshots();
    expect(list.map((r) => r.reviewId)).toEqual([U(3), U(2), U(1)]);
    expect(list[0]?.createdAt).toBe(H(12));
  });

  test('равные createdAt — стабильный порядок по uuid по убыванию', () => {
    const list = new ReviewsAboutDqs([
      review(U(1)),
      review(U(9)),
      review(U(5)),
    ]).snapshots();
    expect(list.map((r) => r.reviewId)).toEqual([U(9), U(5), U(1)]);
  });

  test('снимок: поля; исход студента есть, у ментора не подмешивается', () => {
    const mentor = review(U(1), {
      direction: 'mentor_student',
      authorId: MENTOR,
      authorOutcome: undefined,
      createdAt: H(10),
    });
    const student = review(U(2), {
      authorOutcome: 'dropped',
      createdAt: H(11),
    });
    const [first, second] = new ReviewsAboutDqs([mentor, student]).snapshots();
    expect(first).toEqual({
      reviewId: U(2),
      scopeId: SCOPE_A,
      campaignId: CAMPAIGN,
      authorId: ALICE,
      direction: 'student_student',
      authorOutcome: 'dropped',
      text: 'Текст отзыва достаточной длины.',
      createdAt: H(11),
    });
    expect(second).toEqual({
      reviewId: U(1),
      scopeId: SCOPE_A,
      campaignId: CAMPAIGN,
      authorId: MENTOR,
      direction: 'mentor_student',
      text: 'Текст отзыва достаточной длины.',
      createdAt: H(10),
    });
    expect(second).not.toHaveProperty('authorOutcome');
  });
});

describe('ReviewsAboutDqs.snapshots: фильтры', () => {
  const mentorReview = (uuid: string, over: Partial<ReviewState> = {}) =>
    review(uuid, {
      direction: 'student_mentor',
      authorOutcome: 'completed_passed',
      ...over,
    });
  const ids = (list: { reviewId: string }[]) => list.map((r) => r.reviewId);

  test('scopeId: только отзывы этого потока, порядок прежний', () => {
    const list = new ReviewsAboutDqs([
      review(U(1), { scopeId: SCOPE_A, createdAt: H(10) }),
      review(U(2), { scopeId: SCOPE_B, createdAt: H(11) }),
      review(U(3), { scopeId: SCOPE_A, createdAt: H(12) }),
    ]).snapshots({ scopeId: SCOPE_A });
    expect(ids(list)).toEqual([U(3), U(1)]);
  });

  test('role student: оба направления — student_student и mentor_student', () => {
    const list = new ReviewsAboutDqs([
      review(U(1), { createdAt: H(10) }),
      review(U(2), {
        direction: 'mentor_student',
        authorId: MENTOR,
        authorOutcome: undefined,
        createdAt: H(11),
      }),
      mentorReview(U(3), { createdAt: H(12) }),
    ]).snapshots({ role: 'student' });
    expect(ids(list)).toEqual([U(2), U(1)]);
  });

  test('role mentor: только student_mentor', () => {
    const list = new ReviewsAboutDqs([
      review(U(1)),
      mentorReview(U(2)),
    ]).snapshots({ role: 'mentor' });
    expect(ids(list)).toEqual([U(2)]);
  });

  test('роль адресата берётся из RECIPIENT_ROLE для каждого направления', () => {
    for (const direction of [
      'student_student',
      'mentor_student',
      'student_mentor',
    ] as const) {
      const list = new ReviewsAboutDqs([review(U(1), { direction })]).snapshots(
        { role: RECIPIENT_ROLE[direction] },
      );
      expect(ids(list)).toEqual([U(1)]);
    }
  });

  test('scopeId и role вместе — по «и»', () => {
    const list = new ReviewsAboutDqs([
      mentorReview(U(1), { scopeId: SCOPE_A }),
      mentorReview(U(2), { scopeId: SCOPE_B }),
      review(U(3), { scopeId: SCOPE_A }),
    ]).snapshots({ scopeId: SCOPE_A, role: 'mentor' });
    expect(ids(list)).toEqual([U(1)]);
  });

  test('ничего не подходит — пустой список', () => {
    const list = new ReviewsAboutDqs([review(U(1))]).snapshots({
      scopeId: SCOPE_B,
      role: 'mentor',
    });
    expect(list).toEqual([]);
  });

  test('пустой фильтр и отсутствие фильтра — все отзывы', () => {
    const dqs = new ReviewsAboutDqs([review(U(1)), mentorReview(U(2))]);
    expect(ids(dqs.snapshots({}))).toEqual(ids(dqs.snapshots()));
    expect(dqs.snapshots({})).toHaveLength(2);
  });
});

describe('ReviewsAboutDqs.stats', () => {
  test('streams — различные потоки: два отзыва одного потока считаются за один', () => {
    const stats = new ReviewsAboutDqs([
      review(U(1), { scopeId: SCOPE_A }),
      review(U(2), {
        scopeId: SCOPE_A,
        direction: 'mentor_student',
        authorId: MENTOR,
        authorOutcome: undefined,
      }),
      review(U(3), { scopeId: SCOPE_B }),
    ]).stats();
    expect(stats).toEqual({ received: 3, streams: 2 });
  });
});

import { describe, expect, it } from 'bun:test';
import { SchoolStudentDqs } from './school-student.dqs';
import { StreamAr } from './stream/stream.ar';
import { stored as streamStored } from './stream/stream.fixture';
import { StudentAr } from './student/student.ar';
import { stored } from './student/student.fixture';
import type { StudentState } from './student/student.state';

// DQS «студент школы»: живые записи человека и школа их потоков. Школа потока —
// `StreamAr.belongsToSchool`; поля `schoolId` в записи нет.

const SCHOOL_A = 'a0000000-0000-4000-8000-00000000000a';
const SCHOOL_B = 'b0000000-0000-4000-8000-00000000000b';
const SCHOOL_C = 'c0000000-0000-4000-8000-00000000000c';
const S_A1 = 'a1111111-1111-4111-8111-111111111111';
const S_A2 = 'a2222222-2222-4222-8222-222222222222';
const S_B = 'b1111111-1111-4111-8111-111111111111';
const S_LOST = 'd1111111-1111-4111-8111-111111111111';

const streamOf = (uuid: string, schoolId: string) =>
  StreamAr.restore(streamStored('active', { uuid, schoolId }));
const recordIn = (
  status: StudentState['status'],
  streamId: string,
  uuid: string,
) => StudentAr.restore(stored(status, { uuid, streamId }));

const STREAMS = [
  streamOf(S_A1, SCHOOL_A),
  streamOf(S_A2, SCHOOL_A),
  streamOf(S_B, SCHOOL_B),
];

const REC_A1 = recordIn('active', S_A1, '11111111-1111-4111-8111-111111111111');
const REC_A2 = recordIn(
  'abandoned',
  S_A2,
  '22222222-2222-4222-8222-222222222222',
);
const REC_B = recordIn('active', S_B, '33333333-3333-4333-8333-333333333333');

describe('SchoolStudentDqs', () => {
  it('live — живые записи в порядке входа', () => {
    const dqs = new SchoolStudentDqs([REC_A1, REC_A2, REC_B], STREAMS);

    expect(dqs.live()).toEqual([REC_A1, REC_B]);
  });

  it('isStudent — true при живой записи', () => {
    expect(
      new SchoolStudentDqs([REC_A1, REC_A2, REC_B], STREAMS).isStudent(),
    ).toBe(true);
  });

  it('isStudent — false без живых записей и при пустом наборе', () => {
    expect(new SchoolStudentDqs([REC_A2], STREAMS).isStudent()).toBe(false);
    expect(new SchoolStudentDqs([], STREAMS).isStudent()).toBe(false);
  });

  it('liveIn — живые записи потоков школы', () => {
    const dqs = new SchoolStudentDqs([REC_A1, REC_A2, REC_B], STREAMS);

    expect(dqs.liveIn(SCHOOL_A)).toEqual([REC_A1]);
    expect(dqs.liveIn(SCHOOL_B)).toEqual([REC_B]);
    expect(dqs.liveIn(SCHOOL_C)).toEqual([]);
  });

  it('isStudentOf — true для школ с живой записью, false для остальных', () => {
    const dqs = new SchoolStudentDqs([REC_A1, REC_A2, REC_B], STREAMS);

    expect(dqs.isStudentOf(SCHOOL_A)).toBe(true);
    expect(dqs.isStudentOf(SCHOOL_B)).toBe(true);
    expect(dqs.isStudentOf(SCHOOL_C)).toBe(false);
  });

  it('только выбывшая запись в школе A — не студент школы A', () => {
    const dqs = new SchoolStudentDqs([REC_A2], STREAMS);

    expect(dqs.liveIn(SCHOOL_A)).toEqual([]);
    expect(dqs.isStudentOf(SCHOOL_A)).toBe(false);
  });

  it('запись без потока среди переданных — в live есть, в liveIn нет', () => {
    const lost = recordIn(
      'active',
      S_LOST,
      '44444444-4444-4444-8444-444444444444',
    );
    const dqs = new SchoolStudentDqs([lost], STREAMS);

    expect(dqs.live()).toEqual([lost]);
    expect(dqs.liveIn(SCHOOL_A)).toEqual([]);
    expect(dqs.isStudentOf(SCHOOL_A)).toBe(false);
  });
});

describe('SchoolStudentDqs — нет метода, отдающего одну запись (ФР-4)', () => {
  // Живых записей у человека несколько, «его запись» без указания потока не
  // существует. Метод ответа «одна запись или undefined» (вроде прежнего
  // `liveRecord()`) роняет тест; новый метод со списком или булевым ответом
  // проходит. Методы берутся с прототипа, имён тест не перечисляет.
  const LIVE_A1 = recordIn(
    'active',
    S_A1,
    '44444444-4444-4444-8444-444444444444',
  );
  const LIVE_A2 = recordIn(
    'enrolled',
    S_A2,
    '55555555-5555-4555-8555-555555555555',
  );

  it('каждый метод отвечает массивом или булевым значением даже при двух живых записях', () => {
    const dqs = new SchoolStudentDqs([LIVE_A1, LIVE_A2], STREAMS);
    const names = Object.getOwnPropertyNames(SchoolStudentDqs.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const method = (
        dqs as unknown as Record<string, (id: string) => unknown>
      )[name];
      const answer = method?.call(dqs, SCHOOL_A);
      expect(
        Array.isArray(answer) || typeof answer === 'boolean',
        `метод ${name} отдал не список и не boolean`,
      ).toBe(true);
    }
  });
});

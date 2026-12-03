import { describe, expect, test } from 'bun:test';
import { createSchool, U7_SCHOOL_ID, U7_SCHOOL_STATIC } from './school';

describe('createSchool', () => {
  test('createSchool переносит timeZone из статики', () => {
    const school = createSchool({
      communityGroup: { id: -1, url: 'https://t.me/+c' },
      studentGroup: { id: -2, inviteUrl: 'https://t.me/+s' },
    });
    expect(school.timeZone).toBe('Asia/Oral');
  });

  test('createSchool собирает валидный объект School из статики и переданных групп', () => {
    const school = createSchool({
      communityGroup: {
        id: -100123456789,
        url: 'https://t.me/+communityInvite',
      },
      studentGroup: {
        id: -100987654321,
        inviteUrl: 'https://t.me/+studentInvite',
      },
    });

    expect(school.id).toBe(U7_SCHOOL_ID);
    expect(school.name).toBe('U7 School');
    expect(school.communityGroup.id).toBe(-100123456789);
    expect(school.studentGroup.id).toBe(-100987654321);
    expect(school.mentors).toEqual([...U7_SCHOOL_STATIC.mentors]);
  });

  test('createSchool позволяет переопределить список менторов школы', () => {
    const customMentor = '44444444-4444-4444-4444-444444444444';
    const school = createSchool({
      communityGroup: {
        id: -100123456789,
        url: 'https://t.me/+communityInvite',
      },
      studentGroup: {
        id: -100987654321,
        inviteUrl: 'https://t.me/+studentInvite',
      },
      mentors: [customMentor],
    });

    expect(school.mentors).toEqual([customMentor]);
  });
});

describe('школа: организаторы и сроки', () => {
  const groups = {
    communityGroup: { id: -1, url: 'https://t.me/+c' },
    studentGroup: { id: -2, inviteUrl: 'https://t.me/+s' },
  };

  test('статика школы: организатор — тот же uuid, что единственный ментор', () => {
    expect(U7_SCHOOL_STATIC.organizers).toEqual([...U7_SCHOOL_STATIC.mentors]);
  });

  test('createSchool отдаёт организаторов, срок жизни темы 7 дней, срок пересмотра 6 месяцев, основание нумерации потоков 9', () => {
    const school = createSchool(groups);

    expect(school.organizers).toEqual([...U7_SCHOOL_STATIC.organizers]);
    expect(school.topicLifetimeDays).toBe(7);
    expect(school.alumniReviewMonths).toBe(6);
    expect(school.streamNumberBase).toBe(9);
  });

  test('список менторов тестовой школы не меняет организаторов', () => {
    const school = createSchool({ ...groups, mentors: ['x'] });

    expect(school.organizers).toEqual([...U7_SCHOOL_STATIC.organizers]);
  });
});

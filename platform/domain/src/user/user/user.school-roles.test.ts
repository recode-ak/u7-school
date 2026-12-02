import { describe, expect, it } from 'bun:test';
import { UserAr } from './user.ar';
import { stored } from './user.fixture';

// Роли в школе — транзитная выжимка: её задаёт сборка по списку школы,
// в состояние, `snapshot()` и запись она не входит. Роль MENTOR записи
// и менторство школы — разные вещи.

describe('UserAr: роли в школе', () => {
  it('без аргумента restore — выжимка пуста', () => {
    const ar = UserAr.restore(stored({ roles: ['MENTOR'] }));

    expect(ar.schoolRoles()).toEqual([]);
    expect(ar.isSchoolMentor()).toBe(false);
    expect(ar.isSchoolOrganizer()).toBe(false);
  });

  it('restore с ролью MENTOR — ментор школы, не организатор', () => {
    const ar = UserAr.restore(stored(), ['MENTOR']);

    expect(ar.isSchoolMentor()).toBe(true);
    expect(ar.isSchoolOrganizer()).toBe(false);
    expect(ar.schoolRoles()).toEqual(['MENTOR']);
  });

  it('restore с ролью ORGANIZER — организатор школы, не ментор', () => {
    const ar = UserAr.restore(stored(), ['ORGANIZER']);

    expect(ar.isSchoolOrganizer()).toBe(true);
    expect(ar.isSchoolMentor()).toBe(false);
  });

  it('обе роли — оба вопроса true', () => {
    const ar = UserAr.restore(stored(), ['MENTOR', 'ORGANIZER']);

    expect(ar.isSchoolMentor()).toBe(true);
    expect(ar.isSchoolOrganizer()).toBe(true);
    expect([...ar.schoolRoles()].sort()).toEqual(['MENTOR', 'ORGANIZER']);
  });

  it('роль записи MENTOR не делает ментором школы', () => {
    const ar = UserAr.restore(stored({ roles: ['MENTOR'] }), ['ORGANIZER']);

    expect(ar.isMentor()).toBe(true);
    expect(ar.isSchoolMentor()).toBe(false);
  });

  it('ментор школы без роли MENTOR в записи — isMentor() false', () => {
    const ar = UserAr.restore(stored({ roles: ['GUEST'] }), ['MENTOR']);

    expect(ar.isSchoolMentor()).toBe(true);
    expect(ar.isMentor()).toBe(false);
  });

  it('snapshot() и view() не содержат выжимки школы', () => {
    const record = stored({ roles: ['GUEST'] });
    const ar = UserAr.restore(record, ['MENTOR', 'ORGANIZER']);

    expect(ar.snapshot()).toEqual(record);
    expect(ar.view()).toEqual(record);
    expect(JSON.stringify(ar.snapshot())).not.toContain('ORGANIZER');
  });

  it('мутация роли записи не трогает выжимку школы', () => {
    const ar = UserAr.restore(stored(), ['MENTOR']);

    ar.addRole('ADMIN', Date.UTC(2026, 5, 2));

    expect(ar.isSchoolMentor()).toBe(true);
  });
});

import { describe, expect, test } from 'bun:test';
import { USER_NAME_DEFAULT } from '@u7-scl/domain/user/contract';
import type { PersonVo } from '@u7-scl/ui';
import { PersonLabel } from './person-label';

// Имя человека для строк чужих экранов: пригодное — как есть, временное
// («Без имени») — с пометкой и опознавателем, по которому человека найдут:
// ник, а без ника — код из конца идентификатора. Правило имени — домен
// (`user-name.test.ts`); здесь — только показ.

const UUID = '00000000-0000-4000-8000-0000000a1b2c';

const personOf = (extra: Partial<PersonVo> = {}): PersonVo => ({
  uuid: UUID,
  name: 'Марина Иванова',
  ...extra,
});

describe('PersonLabel — имя с пометкой', () => {
  test.each([
    ['источника нет — имя из Telegram', undefined],
    ['задано человеком', 'given'],
  ] as const)(
    'имя пригодное (%s) — как есть, ник не добавляется',
    (_, nameSource) => {
      const person = personOf({
        nick: 'marina_u7',
        ...(nameSource === undefined ? {} : { nameSource }),
      });

      expect(PersonLabel.of(person)).toBe('Марина Иванова');
    },
  );

  test('временное имя с ником — пометка и «· @ник»', () => {
    const person = personOf({
      name: USER_NAME_DEFAULT,
      nameSource: 'default',
      nick: 'marina_u7',
    });

    expect(PersonLabel.of(person)).toBe(
      `${USER_NAME_DEFAULT} (имя ещё не указано) · @marina_u7`,
    );
  });

  test('временное имя без ника — пометка и «· №» с последними четырьмя знаками идентификатора', () => {
    const person = personOf({
      name: USER_NAME_DEFAULT,
      nameSource: 'default',
    });

    expect(PersonLabel.of(person)).toBe(
      `${USER_NAME_DEFAULT} (имя ещё не указано) · №1b2c`,
    );
  });
});

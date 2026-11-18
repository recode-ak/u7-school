import { describe, expect, it } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import { UserModuleDef } from './contract';

describe('UserModuleDef — состав', () => {
  it('без зависимостей, 10 UC, ER и Job нет', () => {
    expect(normalize(UserModuleDef)).toMatchObject({
      dependsOn: [],
      useCases: [
        'addRoleToUser',
        'getTelegramAddresses',
        'getUser',
        'getUserByTelegramId',
        'getUsersByIds',
        'joinCommunity',
        'leaveCommunity',
        'listUsers',
        'registerGuest',
        'removeRoleFromUser',
      ],
      reactions: [],
      jobs: [],
    });
  });
});

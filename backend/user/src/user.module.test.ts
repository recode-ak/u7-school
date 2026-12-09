import { beforeEach, describe, expect, it } from 'bun:test';
import { UserAr } from '@u7-scl/domain/user';
import { RegisterGuestUcDef } from '@u7-scl/domain/user/contract';
import { UserCaller } from 'dmg-core';
import { type AppContext, ModuleFacades } from 'dmg-core/app';
import {
  expectOk,
  testAppContext,
  testTrace,
  useTempDir,
} from 'dmg-core/testing';
import { UserJsonRepo } from './infra/user.json-repo';
import { adminState } from './user/uc/user-uc.fixture';
import { createUserModule } from './user.module';

// Smoke сборки: у модуля нет ER и Job — одна команда через `dispatch` до
// настоящего json-репозитория. Сценарии UC — в `*.uc.test.ts`.

let app: AppContext;
beforeEach(() => {
  app = testAppContext().app;
});

describe('createUserModule', () => {
  const dir = useTempDir('user-module-');

  it('smoke: registerGuest доходит до json-репозитория', async () => {
    const repo = new UserJsonRepo(dir().file('users.json'));
    const module = createUserModule({
      app,
      facades: new ModuleFacades(),
      users: repo,
    });
    const admin = new UserCaller(UserAr.restore(adminState));

    const registered = expectOk(
      await module.dispatch(
        RegisterGuestUcDef.command({ telegramId: 501, name: 'Новичок' }),
        admin,
        testTrace(),
      ),
    );

    expect(registered.roles).toEqual(['GUEST']);
    expect((await repo.findByTelegramId(501))?.snapshot()).toMatchObject({
      uuid: registered.uuid,
      name: 'Новичок',
    });
  });
});

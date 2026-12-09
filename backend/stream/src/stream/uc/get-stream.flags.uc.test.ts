import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamAr } from '@u7-scl/domain/stream';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { userSubject } from '@u7-scl/domain/user/testing';
import { UserCaller } from 'dmg-core';
import { expectOk } from 'dmg-core/testing';
import { GetStreamUc } from './get-stream.uc';
import {
  admin,
  anonymous,
  makeEnv,
  mentor,
  organizer,
  otherMentor,
  REQ,
  STREAM,
  state,
  student,
  system,
} from './stream-uc.fixture';

// F-43 (D-72): UI решает по признакам готового ответа, не по `status` из view.
// canActivate/canComplete/canArchive = право управления И переход допустим по
// Def; isEnrolling — «поток в наборе» (не зависит от права управления).
// canEditDescription = право правки (ментор потока, организатор,
// админ) И поток не в архиве; canEditEnrollment — право правки И слово правится (набор или идёт).

/** Ментор школы по роли, но не ментор этого потока. */
const schoolMentor = new UserCaller(
  userSubject(
    { uuid: '99999999-9999-4999-8999-999999999990', roles: ['GUEST'] },
    ['MENTOR'],
  ),
);

let env: ReturnType<typeof makeEnv>;
const uc = () => new GetStreamUc(env.deps, StreamModuleDef);
beforeEach(() => {
  env = makeEnv();
});

describe('GetStreamUc — признаки для UI', () => {
  it('управляющий: признаки совпадают с вопросами Ar', async () => {
    env.streams.seed(state('enrollment'));

    const view = expectOk(await uc().handle({ streamId: STREAM }, mentor, REQ));

    const ar = StreamAr.restore(state('enrollment'));
    expect(view).toMatchObject({
      canManage: true,
      canActivate: ar.canActivate(),
      canComplete: ar.canComplete(),
      canArchive: ar.canArchive(),
      isEnrolling: ar.isEnrolling(),
    });
  });

  // Каждый признак — своя строка `canManage && …`: статус подобран так, чтобы
  // вопрос Ar был «да», а право — нет.
  it.each([
    ['enrollment', 'canActivate'],
    ['active', 'canComplete'],
    ['completed', 'canArchive'],
  ] as const)(
    'неуправляющий (чужой ментор), поток %s: %s false при допустимом переходе',
    async (status, flag) => {
      env.streams.seed(state(status));

      const view = expectOk(
        await uc().handle({ streamId: STREAM }, otherMentor, REQ),
      );

      expect(view.canManage).toBe(false);
      expect(view[flag]).toBe(false);
    },
  );

  it('студент, поток в наборе: isEnrolling true без права управления', async () => {
    env.streams.seed(state('enrollment'));

    const view = expectOk(
      await uc().handle({ streamId: STREAM }, student, REQ),
    );

    expect(view).toMatchObject({
      canManage: false,
      canActivate: false,
      isEnrolling: true,
    });
  });
});

describe('GetStreamUc — acceptsEntry: вход по записи или заявке', () => {
  it('признак от Ar, не от права: ментор и студент видят одно и то же в идущем потоке', async () => {
    env.streams.seed(state('active'));

    const asMentor = expectOk(
      await uc().handle({ streamId: STREAM }, mentor, REQ),
    );
    const asStudent = expectOk(
      await uc().handle({ streamId: STREAM }, student, REQ),
    );

    expect(asMentor.acceptsEntry).toBe(true);
    expect(asStudent.acceptsEntry).toBe(true);
  });
});

describe('GetStreamUc — isEnrolling и acceptsEntry по статусам', () => {
  it.each([
    ['enrollment', true, true],
    ['active', false, true],
    ['completed', false, false],
    ['archived', false, false],
  ] as const)(
    'статус %s: isEnrolling=%s, acceptsEntry=%s',
    async (status, isEnrolling, acceptsEntry) => {
      env.streams.seed(state(status));

      const view = expectOk(
        await uc().handle({ streamId: STREAM }, student, REQ),
      );

      expect(view).toMatchObject({ isEnrolling, acceptsEntry });
    },
  );
});

describe('GetStreamUc — canDecideRequests и canReinstate: только ментор потока', () => {
  it('ментор потока в идущем потоке: оба true', async () => {
    env.streams.seed(state('active'));

    const view = expectOk(await uc().handle({ streamId: STREAM }, mentor, REQ));

    expect(view).toMatchObject({
      canDecideRequests: true,
      canReinstate: true,
    });
  });

  it('админ, не ментор: оба false, canManage остаётся true', async () => {
    env.streams.seed(state('active'));

    const view = expectOk(await uc().handle({ streamId: STREAM }, admin, REQ));

    expect(view).toMatchObject({
      canManage: true,
      canDecideRequests: false,
      canReinstate: false,
    });
  });

  it.each([
    ['студент', student],
    ['гость', anonymous],
    ['организатор школы', organizer],
    ['ментор школы, не потока', schoolMentor],
  ] as const)('%s в идущем потоке: оба false', async (_, caller) => {
    env.streams.seed(state('active'));

    const view = expectOk(await uc().handle({ streamId: STREAM }, caller, REQ));

    expect(view).toMatchObject({
      canDecideRequests: false,
      canReinstate: false,
    });
  });

  it.each(['completed', 'archived'] as const)(
    'ментор, поток %s (не идёт): canReinstate false, canDecideRequests true',
    async (status) => {
      env.streams.seed(state(status));

      const view = expectOk(
        await uc().handle({ streamId: STREAM }, mentor, REQ),
      );

      expect(view).toMatchObject({
        canDecideRequests: true,
        canReinstate: false,
      });
    },
  );

  it('признак «идёт» — от Ar, не от acceptsEntry: в наборе вход открыт, а вернуть нельзя', async () => {
    env.streams.seed(state('enrollment'));

    const view = expectOk(await uc().handle({ streamId: STREAM }, mentor, REQ));

    expect(view).toMatchObject({ acceptsEntry: true, canReinstate: false });
  });
});

describe('GetStreamUc — признаки правки', () => {
  // Матрица статусов — у `StreamAr.edit` (замки правки), роли — `StreamPolicy.canEdit`;
  // здесь — какой замок к какому признаку подключён.
  it('поток завершён: текст правится, слово — нет', async () => {
    env.streams.seed(state('completed'));

    const view = expectOk(await uc().handle({ streamId: STREAM }, mentor, REQ));

    expect(view).toMatchObject({
      canEditDescription: true,
      canEditEnrollment: false,
    });
  });

  // Право есть у ментора потока, админа и организатора: статус закрывает
  // признак — по строке на различие вопросов Ar (`isDescriptionEditable`,
  // `isEnrollmentKeyEditable`) и на подмену роли через `||`.
  it.each(
    (
      [
        ['ментор потока', mentor],
        ['админ', admin],
        ['организатор школы', organizer],
      ] as const
    ).flatMap(([who, caller]) =>
      (
        [
          ['enrollment', true, true],
          ['active', true, true],
          ['completed', true, false],
          ['archived', false, false],
        ] as const
      ).map(([status, text, key]) => [who, caller, status, text, key] as const),
    ),
  )(
    '%s вправе править, статус %s: canEditDescription=%s, canEditEnrollment=%s',
    async (_who, caller, status, text, key) => {
      env.streams.seed(state(status));

      const view = expectOk(
        await uc().handle({ streamId: STREAM }, caller, REQ),
      );

      expect(view).toMatchObject({
        canEditDescription: text,
        canEditEnrollment: key,
      });
    },
  );

  it('чужой ментор не вправе: оба признака false даже в наборе', async () => {
    env.streams.seed(state('enrollment'));

    const view = expectOk(
      await uc().handle({ streamId: STREAM }, otherMentor, REQ),
    );

    expect(view).toMatchObject({
      canEditDescription: false,
      canEditEnrollment: false,
    });
  });

  it('система (уведомление в место): только чтение — все признаки false', async () => {
    env.streams.seed(state('enrollment'));

    const view = expectOk(await uc().handle({ streamId: STREAM }, system, REQ));

    expect(view).toMatchObject({
      canManage: false,
      canActivate: false,
      canComplete: false,
      canArchive: false,
      canEditDescription: false,
      canEditEnrollment: false,
    });
  });

  it('организатор школы: править может, управлять потоком — нет (canManage не расширен)', async () => {
    env.streams.seed(state('enrollment'));

    const view = expectOk(
      await uc().handle({ streamId: STREAM }, organizer, REQ),
    );

    expect(view).toMatchObject({
      canManage: false,
      canActivate: false,
      canComplete: false,
      canArchive: false,
      canEditDescription: true,
      canEditEnrollment: true,
    });
  });
});

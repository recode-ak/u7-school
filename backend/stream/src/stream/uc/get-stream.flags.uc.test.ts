import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamAr } from '@u7-scl/domain/stream';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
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

  it('неуправляющий (чужой ментор): canActivate/canComplete/canArchive false', async () => {
    env.streams.seed(state('active'));

    const view = expectOk(
      await uc().handle({ streamId: STREAM }, otherMentor, REQ),
    );

    expect(view).toMatchObject({
      canManage: false,
      canActivate: false,
      canComplete: false,
      canArchive: false,
    });
  });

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
  type Status = 'enrollment' | 'active' | 'completed' | 'archived';
  const ROWS: ReadonlyArray<readonly [Status, boolean, boolean]> = [
    ['enrollment', true, true],
    ['active', true, false],
    ['completed', false, false],
    ['archived', false, false],
  ];

  it.each(ROWS)(
    'статус %s: acceptsEntry=%s, isEnrolling=%s (isEnrolling не меняется)',
    async (status, acceptsEntry, isEnrolling) => {
      env.streams.seed(state(status));

      const view = expectOk(
        await uc().handle({ streamId: STREAM }, student, REQ),
      );

      expect(view).toMatchObject({ acceptsEntry, isEnrolling });
    },
  );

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

describe('GetStreamUc — canDecideRequests и canReinstate: только ментор потока', () => {
  type Status = 'enrollment' | 'active' | 'completed' | 'archived';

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
    ['чужой ментор', otherMentor],
    ['организатор школы', organizer],
  ] as const)('%s в идущем потоке: оба false', async (_, caller) => {
    env.streams.seed(state('active'));

    const view = expectOk(await uc().handle({ streamId: STREAM }, caller, REQ));

    expect(view).toMatchObject({
      canDecideRequests: false,
      canReinstate: false,
    });
  });

  it.each<Status>(['enrollment', 'completed', 'archived'])(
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
  type Status = 'enrollment' | 'active' | 'completed' | 'archived';
  const STATUSES: ReadonlyArray<readonly [Status, boolean, boolean]> = [
    ['enrollment', true, true],
    ['active', true, true],
    ['completed', true, false],
    ['archived', false, false],
  ];

  describe.each([
    ['ментор потока', mentor],
    ['организатор школы', organizer],
    ['админ', admin],
  ] as const)('%s вправе править', (_, caller) => {
    it.each(STATUSES)(
      'статус %s: canEditDescription=%s, canEditEnrollment=%s',
      async (status, description, enrollment) => {
        env.streams.seed(state(status));

        const view = expectOk(
          await uc().handle({ streamId: STREAM }, caller, REQ),
        );

        expect(view).toMatchObject({
          canEditDescription: description,
          canEditEnrollment: enrollment,
        });
      },
    );
  });

  it.each([
    ['чужой ментор', otherMentor],
    ['студент', student],
    ['гость', anonymous],
  ] as const)(
    '%s не вправе: оба признака false даже в наборе',
    async (_, caller) => {
      env.streams.seed(state('enrollment'));

      const view = expectOk(
        await uc().handle({ streamId: STREAM }, caller, REQ),
      );

      expect(view).toMatchObject({
        canEditDescription: false,
        canEditEnrollment: false,
      });
    },
  );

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

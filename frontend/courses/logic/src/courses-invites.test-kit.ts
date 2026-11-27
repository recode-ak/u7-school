import type { StreamWithRights } from '@u7-scl/domain/stream/contract';
import type { UserView } from '@u7-scl/domain/user/contract';
import type { AnyUseCaseDef, DomainError, Result } from 'dmg-core';
import { MODULE_ID } from './courses-wishes.test-kit';

/** Поток, его ментор и старт потока приглашения. */
export const STREAM_ID = '5c1f7a40-2b8e-4d6a-9f13-7e0c4b2a8d11';
export const MENTOR_ID = '7d2e9b31-4c5a-4f80-a1b6-3e8d0c9f2a44';
export const STREAM_TITLE = 'JS-1 осень';
export const START = Date.UTC(2026, 9, 1, 5);

const T0 = Date.UTC(2026, 7, 26, 10);

/** Ответ `getStream`: поток в наборе, ключ нужен, права управления нет. */
export const streamOf = (
  extra: Partial<StreamWithRights> = {},
): StreamWithRights => ({
  uuid: STREAM_ID,
  schoolId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  mentorId: MENTOR_ID,
  moduleId: MODULE_ID,
  title: STREAM_TITLE,
  description: 'Первый поток',
  startDate: START,
  status: 'enrollment',
  contentSnapshot: [],
  requiresEnrollmentKey: true,
  canManage: false,
  canActivate: false,
  canComplete: false,
  canArchive: false,
  isEnrolling: true,
  createdAt: T0,
  updatedAt: T0,
  version: 1,
  ...extra,
});

/** Профиль из `getUsersByIds`: ментор с ником и `telegramId`, которого в данных быть не должно. */
export const userOf = (extra: Partial<UserView> = {}): UserView => ({
  uuid: MENTOR_ID,
  name: 'Алия Нурланова',
  telegramId: 4_000_000_001,
  roles: ['MENTOR'],
  nick: 'aliya_mentor',
  createdAt: T0,
  updatedAt: T0,
  version: 1,
  ...extra,
});

/**
 * Порт чтения уведомления: записывает вызовы, отвечает заданным по имени UC.
 * Тип порта сужается по `reads` Def — подставной порт его не повторяет.
 */
export class ReadStub {
  readonly calls: { readonly uc: string; readonly input: unknown }[] = [];
  private readonly answers = new Map<string, Result<unknown, DomainError>>();

  answer(uc: AnyUseCaseDef, result: Result<unknown, DomainError>): this {
    this.answers.set(uc.name, result);
    return this;
  }

  /** Порт для `load({ payload, read })`. */
  readonly read = (async (uc: AnyUseCaseDef, input: unknown) => {
    this.calls.push({ uc: uc.name, input });
    const result = this.answers.get(uc.name);
    if (result === undefined)
      throw new Error(`ReadStub: нет ответа на ${uc.name}`);
    return result;
  }) as never;

  /** Имена прочитанных UC по порядку. */
  names(): string[] {
    return this.calls.map((call) => call.uc);
  }
}

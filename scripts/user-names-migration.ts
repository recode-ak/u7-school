import type { UserRepo } from '@u7-scl/be-user';
import { type UserAr, UserName } from '@u7-scl/domain/user/contract';
import type { Timestamp } from 'dmg-core';
import * as v from 'valibot';
import type {
  CleanableName,
  NameChange,
  NameMigrationResult,
  NamePlan,
} from './user-names-migration.types';

type MigrationRepo = Pick<UserRepo, 'findAll' | 'findById' | 'save'>;

/**
 * Прежнее имя по умолчанию бота (удалено из кода в `3f105c41e`,
 * `runners/u7-bot/src/ui/open-school-bot.const.ts`); в записях на проде осталось.
 */
const LEGACY_DEFAULT_NAME = 'друг';

const LEGACY_REASON = 'прежнее имя по умолчанию бота';

type Verdict =
  | { readonly kind: 'given' }
  | { readonly kind: 'change'; readonly reason: string }
  | { readonly kind: 'suitable'; readonly cleaned: string };

/**
 * Приведение имён пользователей к правилу `UserName`: непригодные имена и
 * прежнее «друг» становятся именем по умолчанию. Порядок работы: `plan`
 * (только чтение) → подтверждение оператора → `apply`. Применение заново
 * читает каждую запись из плана: подтверждённое множество — верхняя граница,
 * изменившиеся за это время записи не перезаписываются. Имя, заданное самим
 * человеком (`given`), не трогается.
 */
export class UserNamesMigration {
  constructor(
    private readonly repo: MigrationRepo,
    private readonly now: () => Timestamp = Date.now,
  ) {}

  async plan(): Promise<NamePlan> {
    const all = await this.repo.findAll();
    const changes: NameChange[] = [];
    const cleanable: CleanableName[] = [];
    let given = 0;
    let suitable = 0;
    for (const ar of all) {
      const verdict = this.verdict(ar);
      const { uuid, name } = ar.snapshot();
      if (verdict.kind === 'given') {
        given += 1;
      } else if (verdict.kind === 'change') {
        changes.push({ uuid, from: name, reason: verdict.reason });
      } else {
        suitable += 1;
        if (verdict.cleaned !== name) {
          cleanable.push({ uuid, name, cleaned: verdict.cleaned });
        }
      }
    }
    return { total: all.length, changes, kept: { given, suitable }, cleanable };
  }

  async apply(plan: NamePlan): Promise<NameMigrationResult> {
    let written = 0;
    let stale = 0;
    const failed: { uuid: string; message: string }[] = [];
    for (const { uuid } of plan.changes) {
      try {
        const ar = await this.repo.findById(uuid);
        if (ar === undefined || this.verdict(ar).kind !== 'change') {
          stale += 1;
          continue;
        }
        ar.resetName(this.now());
        await this.repo.save(ar);
        written += 1;
      } catch (error) {
        failed.push({
          uuid,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }
    return { written, stale, failed };
  }

  /** Классы записей сверху вниз, первый подошедший побеждает. */
  private verdict(ar: UserAr): Verdict {
    const { name, nameSource } = ar.snapshot();
    if (nameSource === 'given') return { kind: 'given' };
    if (name === LEGACY_DEFAULT_NAME) {
      return { kind: 'change', reason: LEGACY_REASON };
    }
    const parsed = v.safeParse(UserName, name);
    if (!parsed.success) {
      return { kind: 'change', reason: parsed.issues[0].message };
    }
    return { kind: 'suitable', cleaned: parsed.output };
  }
}

import {
  USER_NAME_DEFAULT,
  type UserAr,
  UserName,
} from '@u7-scl/domain/user/contract';
import type { Timestamp } from 'dmg-core';
import * as v from 'valibot';
import type {
  CleanableName,
  FailedName,
  MigrationRepo,
  NameChange,
  NameMigrationResult,
  NamePlan,
  Verdict,
} from './user-names-migration.types';

/**
 * Прежнее имя по умолчанию бота (удалено из кода в `3f105c41e`,
 * `runners/u7-bot/src/ui/open-school-bot.const.ts`); в записях на проде осталось.
 */
const LEGACY_DEFAULT_NAME = 'друг';

const LEGACY_REASON = 'прежнее имя по умолчанию бота';

/**
 * Знаки, которые миграция убирает из непригодного имени, прежде чем сбросить
 * его: `@`, символы (`\p{S}`), эмодзи и их соединители. Нурболат (выкатка
 * 0.17.0): «некоторые содержат имена, но со спецсимволами — просто убрать
 * символы». Ссылки так не спасаются: их отвергает `UserName`.
 */
const STRIPPED = /@|\p{S}|\p{Extended_Pictographic}|\uFE0F|\u200D/gu;

/**
 * Приведение имён пользователей к правилу `UserName`: из непригодного имени
 * убираются знаки (`STRIPPED`) — пригодный остаток становится именем без
 * источника, иначе имя по умолчанию; прежнее «друг» — имя по умолчанию. Порядок работы: `plan`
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
        changes.push({
          uuid,
          from: name,
          to: verdict.to,
          reason: verdict.reason,
        });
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
    const failed: FailedName[] = [];
    for (const { uuid, to } of plan.changes) {
      try {
        const ar = await this.repo.findById(uuid);
        const verdict = ar === undefined ? undefined : this.verdict(ar);
        if (
          ar === undefined ||
          verdict?.kind !== 'change' ||
          verdict.to !== to
        ) {
          stale += 1;
          continue;
        }
        if (to === USER_NAME_DEFAULT) ar.resetName(this.now());
        else ar.cleanName(to, this.now());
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
      return { kind: 'change', to: USER_NAME_DEFAULT, reason: LEGACY_REASON };
    }
    const parsed = v.safeParse(UserName, name);
    if (parsed.success) return { kind: 'suitable', cleaned: parsed.output };
    const reason = parsed.issues[0].message;
    const stripped = v.safeParse(UserName, name.replace(STRIPPED, ''));
    return stripped.success
      ? {
          kind: 'change',
          to: stripped.output,
          reason: `${reason}; знаки убраны`,
        }
      : { kind: 'change', to: USER_NAME_DEFAULT, reason };
  }
}

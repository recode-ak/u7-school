import type { School, U7CallerResolver } from '@u7-scl/assembly';
import type { UserAr } from '@u7-scl/domain/user/contract';
import type { ReadonlyAr, UserCaller } from 'dmg-core';
import type { BotUiAppResolve } from '../legacy-ui';
//
// ================= UI layer ===================

/**
 * Актор бота: зарегистрированный пользователь. Гостя регистрирует
 * `TelegramGuests`; `ensureRegisteredGuest` старого `/start` недостижим до снятия.
 */
export type U7BotActor = UserCaller<ReadonlyAr<UserAr>>;

/**
 * Зависимости UI-слоя u7-бота: базовый резолв ядра и системный актор-бот
 * для ролей сообщества.
 */
export interface U7BotUiAppResolve extends BotUiAppResolve<U7BotActor> {
  /** uuid системного актора-бота (BOT_ADMIN_UUID) — роли сообщества от его имени */
  botAdminUuid: string;
  /** сущность школы (FR-4) */
  school: School;
  /** резолвер `Caller` приложения (D-50): субъект команд DMG из `dispatchUc` */
  callers: Pick<U7CallerResolver, 'resolve'>;
  /** telegramId администраторов (FR-4): командами не используется, плумбинг до снятия старого меню */
  adminTelegramIds?: number[];
}

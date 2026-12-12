/**
 * Контракт модуля user: агрегат `UserAr` (субъект `Caller`, D-69), `UserView`
 * (вся запись) и `UserPublicView` (для чужих глаз),
 * Def UC, ошибки, правило имени.
 */
export { AddRoleToUserUcDef } from './user/uc/add-role-to-user.uc';
export { GetMyAccountUcDef } from './user/uc/get-my-account.uc';
export {
  GetTelegramAddressesUcDef,
  type TelegramAddresses,
} from './user/uc/get-telegram-addresses.uc';
export { GetUserUcDef } from './user/uc/get-user.uc';
export { GetUserAccountUcDef } from './user/uc/get-user-account.uc';
export { GetUserByTelegramIdUcDef } from './user/uc/get-user-by-telegram-id.uc';
export { GetUsersByIdsUcDef } from './user/uc/get-users-by-ids.uc';
export { JoinCommunityUcDef } from './user/uc/join-community.uc';
export { LeaveCommunityUcDef } from './user/uc/leave-community.uc';
export { ListUsersUcDef, UserSort } from './user/uc/list-users.uc';
export { RegisterGuestUcDef } from './user/uc/register-guest.uc';
export { RemoveRoleFromUserUcDef } from './user/uc/remove-role-from-user.uc';
export { RenameUserUcDef } from './user/uc/rename-user.uc';
export { SetDirectChannelUcDef } from './user/uc/set-direct-channel.uc';
export { SetTimeZoneUcDef } from './user/uc/set-time-zone.uc';
export { SyncNickUcDef } from './user/uc/sync-nick.uc';
export type { SchoolRole, UserPublicView, UserView } from './user/user.ar';
/**
 * Агрегат пользователя: субъект `Caller`, вопросы ролей для Policy клиентов;
 * чужой код видит `ReadonlyAr<UserAr>` (D-69).
 */
export { UserAr } from './user/user.ar';
export { UserErrors } from './user/user.errors';
export { type UserCommunity, UserCommunityName } from './user/user.state';
/**
 * Правило имени: схема сырого имени (скрипт приведения записей) и имя по
 * умолчанию (регистрация, экран профиля).
 */
export { USER_NAME_DEFAULT, UserName } from './user/user-name';
export { UserModuleDef } from './user.module';

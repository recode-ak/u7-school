import {
  GetUserUcDef,
  UserErrors,
  UserModuleDef,
  type UserView,
} from '@u7-scl/domain/user/contract';
import { LocalZone } from '@u7-scl/kernel';
import type {
  AnyModuleDef,
  Command,
  OutputOf,
  Result,
  Timestamp,
  UseCaseErrorOf,
} from 'dmg-core';
import type {
  BotSession,
  CommandReaction,
  CommandUpdate,
  DialogCache,
  ProactiveSender,
} from '../legacy-ui';
import { BotUiStory } from '../legacy-ui';
import { APP_CODES } from '../shared/app-codes';
import { type MdText, md } from '../shared/markdown';
import { dispatchModuleUc } from './dispatch-uc';
import type { U7BotActor, U7BotUiAppResolve } from './u7-bot-app-meta';
import type { MenuButton } from './u7-menu';

/**
 * Специализированный пользовательский сценарий для U7 Telegram-бота.
 *
 * Контракт команд (ФР-4): стори
 * знает свой диалог-путь (`dialogPath`) и реагирует в pipe только будучи
 * активной (`isActive`):
 * - `/start` → исключение-сторож (обрабатывает uiApp, до стори не доходит);
 * - `/help` → тоже uiApp напрямую, мимо pipe: активной стори задаётся
 *   `contextHelp()` (публичный, зовёт uiApp), остальным — общий help;
 * - `/cancel` → активна → сброс себя + stop{notify}; неактивна → pass
 *   без побочных действий (сброс только активной; глобальный сброс
 *   диалога на меню делает uiApp);
 * - прочее → pass (доменные команды — в переопределениях наследников).
 */
export abstract class U7BotUiStory extends BotUiStory<
  U7BotActor,
  U7BotUiAppResolve
> {
  /** Имя контроллера-владельца — узнаётся при init. */
  #controllerName?: string;

  /** Кэш зоны школы: форматтер `Intl` создаётся один раз на имя зоны. */
  #zone?: { name: string; zone: LocalZone };

  override init(
    resolve: U7BotUiAppResolve,
    controller?: ProactiveSender & { name?: string },
    dialogCache?: DialogCache,
  ): void {
    this.#controllerName = controller?.name;
    super.init(resolve, controller, dialogCache);
  }

  /** Полный путь диалога этой стори: `controller/story`. */
  get dialogPath(): string {
    return `${this.#controllerName ?? '?'}/${this.name}`;
  }

  protected get resolve(): U7BotUiAppResolve {
    return this.resolver;
  }

  /**
   * Зона школы (`resolve.school.timeZone`). Кэшируется в экземпляре;
   * при смене имени зоны в `resolve` пересоздаётся.
   */
  protected get zone(): LocalZone {
    const name = this.resolve.school.timeZone;
    if (this.#zone?.name !== name) {
      this.#zone = { name, zone: LocalZone.of(name) };
    }
    return this.#zone.zone;
  }

  /** Дата `дд.мм.гггг` в зоне школы. */
  protected formatDate(at: Timestamp): string {
    return this.zone.formatDate(at);
  }

  /** Время `чч:мм (UTC+5)` в зоне школы. */
  protected formatTime(at: Timestamp): string {
    return this.zone.formatTime(at);
  }

  /** Открыт ли диалог этой стори (активна ли она). */
  isActive(session: BotSession): boolean {
    return session.dialog?.path === this.dialogPath;
  }

  /** Кнопка выхода на экранах ошибок: «⬅️ Меню» (системный код приложения). */
  protected override errorExitRows(): { text: string; code: string }[][] {
    return [[{ text: '⬅️ Меню', code: APP_CODES.mainMenu }]];
  }

  /**
   * Кнопки главного меню — декларативные данные, контракт асинхронный:
   * проверки видимости могут требовать фасадов (ФР-7). Дефолт — стори
   * не участвует в меню.
   */
  async menuButtons(_actor: U7BotActor): Promise<MenuButton[]> {
    return [];
  }

  // ── Вызов UC модулей DMG ──

  /**
   * Команда модулю DMG от имени актора бота (D-49): адрес — Def модуля,
   * исполняет `appApi.dispatch` в процессе. Отказ — значение `Err`,
   * story ветвится по `code`, неожиданное — `ucErrorNotify`. След запроса
   * строит `dispatchModuleUc` (`requestTrace`: канал `telegram`, посетитель —
   * `telegramId`); актор сам является `Caller` — повторного резолва нет.
   */
  protected async dispatchUc<
    M extends AnyModuleDef,
    D extends M['useCases'][number],
  >(
    module: M,
    command: Command<D>,
    actor: U7BotActor,
  ): Promise<Result<OutputOf<D>, UseCaseErrorOf<D>>> {
    return this.#dispatchAs(
      module,
      command,
      actor,
      actor.user.view().telegramId,
    );
  }

  /**
   * Запрос модулю DMG от гостя — для реакций на события, где актора нет
   * (подписки на события домена). Только запросы с `callers: ['guest']`.
   */
  protected async dispatchUcAsGuest<
    M extends AnyModuleDef,
    D extends M['useCases'][number],
  >(
    module: M,
    command: Command<D>,
  ): Promise<Result<OutputOf<D>, UseCaseErrorOf<D>>> {
    return this.#dispatchAs(module, command, undefined, undefined);
  }

  async #dispatchAs<M extends AnyModuleDef, D extends M['useCases'][number]>(
    module: M,
    command: Command<D>,
    caller: U7BotActor | undefined,
    telegramId: number | undefined,
  ): Promise<Result<OutputOf<D>, UseCaseErrorOf<D>>> {
    return dispatchModuleUc(module, command, {
      resolve: this.resolve,
      caller,
      telegramId,
      warn: (message, meta) =>
        this.logger?.warn(this.dialogPath, message, meta),
    });
  }

  /**
   * Профиль пользователя (`getUser`): не найден — `undefined`, прочий отказ
   * — исключение с кодом. Без актора — от гостя (подписки на события).
   */
  protected async findUser(
    uuid: string,
    actor?: U7BotActor,
  ): Promise<UserView | undefined> {
    const command = GetUserUcDef.command({ uuid });
    const result = actor
      ? await this.dispatchUc(UserModuleDef, command, actor)
      : await this.dispatchUcAsGuest(UserModuleDef, command);
    if (result.ok) return result.value;
    if (result.error.code === UserErrors.NOT_FOUND.code) return undefined;
    throw new Error(result.error.code);
  }

  /**
   * Контекстная справка диалога. ПУБЛИЧНЫЙ мост для uiApp: при /help
   * спрашивается только активная стори (неактивным help не достаётся —
   * механизм принадлежит uiApp). null — справки нет → общий help.
   */
  async contextHelp(
    _actor: U7BotActor,
    _session: BotSession,
  ): Promise<MdText | null> {
    return null;
  }

  override async handleCommand(
    update: CommandUpdate,
    _actor: U7BotActor,
    session: BotSession,
  ): Promise<CommandReaction> {
    switch (update.command) {
      case 'start':
        throw new Error(
          `Команда /start обрабатывается uiApp — до стори ${this.dialogPath} она не доходит`,
        );
      case 'cancel': {
        if (!this.isActive(session)) return { reaction: 'pass' };
        this.reset();
        return {
          reaction: 'stop',
          response: { notify: { text: md`Отменено\\. Наберите /start` } },
        };
      }
      default:
        return { reaction: 'pass' };
    }
  }
}

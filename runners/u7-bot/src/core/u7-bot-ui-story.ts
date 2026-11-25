import { type MdText, md, mdConcat, mdRaw } from '@u7-scl/core/shared';
import type {
  BotSession,
  CommandReaction,
  CommandUpdate,
  DialogCache,
  DialogResponse,
  KbButton,
  Page,
  Paged,
  ProactiveSender,
} from '@u7-scl/core/ui';
import { BotPaginator, BotUiStory } from '@u7-scl/core/ui';
import {
  GetUsersByIdsUcDef,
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
import { APP_CODES } from '../shared/app-codes';
import { dispatchModuleUc } from './dispatch-uc';
import type { U7BotActor, U7BotUiAppResolve } from './u7-bot-app-meta';
import type { MenuButton } from './u7-menu';

/** Опции постраничного экрана (хелпер U7BotUiStory.pagedScreen). */
interface PagedScreenOpts<T> {
  /** Сборка экрана: чтение домена + шапка, ЦЕЛЫЕ блоки контента и данные
   * для кнопок (payload). Вызывается ТОЛЬКО при промахе кеша — тыки
   * навигации не перечитывают домен. */
  build: () =>
    | { header: MdText; blocks: string[]; payload: T }
    | Promise<{ header: MdText; blocks: string[]; payload: T }>;
  /** Экран-заглушка при пустом наборе блоков (payload — как у rows). */
  emptyScreen: (payload: T) => DialogResponse;
  /** Кнопки под навигацией — чистая функция payload («Назад», карточки
   * элементов уровня и т.п.). */
  rows?: (payload: T) => KbButton[][];
  /** Постраничные кнопки — номерные кнопки карточек ТЕКУЩЕЙ страницы
   * (получает её блоки через курсор page.start). Приоритетнее rows:
   * если задана — используется вместо неё. */
  rowsPage?: (page: Page, payload: T) => KbButton[][];
  /** Ключ кеша `DialogCache` — включает параметры экрана (id и т.п.). */
  cacheKey: string;
  /** Запрошенная страница (0-based; за пределами — clamp). */
  pageIndex?: number;
  /** Callback-код страницы: `cb(n)` для навигационных кнопок. */
  cbPage: (n: number) => string;
  /** Сессия — эпоха кеша. */
  session: BotSession;
  /** Telegram ID пользователя — ключ кеша. */
  tgId: number;
}

/** Закешированные страницы экрана: шапка, разбиение, данные кнопок. */
interface CachedPaged<T> {
  header: MdText;
  paged: Paged;
  payload: T;
}

/** Опции карточного экрана (хелпер U7BotUiStory.cardPagedScreen). */
interface CardPagedScreenOpts<T = undefined> {
  /** Сборка экрана: чтение домена + шапка, массив готовых карточек и данные
   * для кнопок (payload). Вызывается ТОЛЬКО при промахе кеша. */
  build: () =>
    | { title: MdText; cards: MdText[]; payload?: T }
    | Promise<{ title: MdText; cards: MdText[]; payload?: T }>;
  /** Экран-заглушка при пустом наборе карточек. */
  emptyScreen: (payload?: T) => DialogResponse;
  /** Кнопки под навигацией («Назад», «Главное меню» и т.п.). */
  rows?: (payload?: T) => KbButton[][];
  /** Ключ кеша `DialogCache`. */
  cacheKey: string;
  /** Индекс текущей карточки (0-based; за пределами — clamp). */
  pageIndex?: number;
  /** Callback-код страницы: `cb(n)` для навигационных кнопок ◀️ / ▶️. */
  cbPage: (n: number) => string;
  /** Сессия — эпоха кеша. */
  session: BotSession;
  /** Telegram ID пользователя — ключ кеша. */
  tgId: number;
}

/** Закешированные карточки экрана: заголовок, массив карточек, данные кнопок. */
interface CachedCards<T> {
  title: MdText;
  cards: MdText[];
  payload?: T;
}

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
   * Профили пользователей пачкой (`getUsersByIds`): пустой вход — без
   * вызова; отказ — исключение с кодом. Без актора — от гостя.
   */
  protected async findUsers(
    uuids: string[],
    actor?: U7BotActor,
  ): Promise<UserView[]> {
    if (uuids.length === 0) return [];
    const command = GetUsersByIdsUcDef.command({ userIds: uuids });
    const result = actor
      ? await this.dispatchUc(UserModuleDef, command, actor)
      : await this.dispatchUcAsGuest(UserModuleDef, command);
    if (result.ok) return result.value;
    throw new Error(result.error.code);
  }

  // ── Постраничные экраны (трек pagination) ──

  /** Пагинатор стори u7-bot: лимит Telegram, ряд навигации, индикатор. */
  protected readonly botPaginator = new BotPaginator();

  /**
   * Экран с постраничным контентом: страницы из целых блоков, кеш страниц
   * в `DialogCache` (ленивая `build` — тыки навигации не перечитывают
   * домен), ряд `‹ Пред` / `След ›` над кнопками `rows(payload)`,
   * индикатор `· Стр. N/M` — суффикс шапки (только на многостраничных
   * экранах). Листание — edit на месте (тот же диалог — seq не растёт,
   * транспорт редактирует сообщение).
   */
  protected async pagedScreen<T>(
    opts: PagedScreenOpts<T>,
  ): Promise<DialogResponse> {
    let cached = this.dialogCache.get<CachedPaged<T>>(
      opts.tgId,
      opts.cacheKey,
      opts.session,
    );
    if (!cached) {
      const built = await opts.build();
      // Бюджет страницы: шапка (с запасом на индикатор) + резерв ядра
      cached = {
        header: built.header,
        paged: this.botPaginator.paginate(built.blocks, {
          limit: this.botPaginator.botLimit(built.header.length + 16),
        }),
        payload: built.payload,
      };
      this.dialogCache.set(opts.tgId, opts.cacheKey, cached, opts.session);
    }

    const page = this.botPaginator.page(cached.paged, opts.pageIndex ?? 0);
    if (!page) {
      return opts.emptyScreen(cached.payload);
    }
    const contentRows: (page: Page, payload: T) => KbButton[][] =
      opts.rowsPage ?? ((_, payload) => opts.rows?.(payload) ?? []);

    const indicator = this.botPaginator.indicator(page);
    const header = indicator
      ? mdConcat(cached.header, md` · ${indicator}`)
      : cached.header;

    return this.screen(
      mdConcat(header, md`\n\n`, mdRaw(page.text)),
      this.kb([
        ...this.botPaginator.navRows(page, opts.cbPage),
        ...contentRows(page, cached.payload),
      ]),
    );
  }

  /**
   * Карточный экран: ровно одна карточка на экран, кеш в `DialogCache`,
   * ряд `◀️ Пред.` / `След. ▶️` над кнопками `rows(payload)`,
   * индикатор `· 1/N` — суффикс шапки (только если карточек > 1).
   * Листание — edit на месте.
   */
  protected async cardPagedScreen<T = undefined>(
    opts: CardPagedScreenOpts<T>,
  ): Promise<DialogResponse> {
    let cached = this.dialogCache.get<CachedCards<T>>(
      opts.tgId,
      opts.cacheKey,
      opts.session,
    );
    if (!cached) {
      const built = await opts.build();
      cached = {
        title: built.title,
        cards: built.cards,
        payload: built.payload,
      };
      this.dialogCache.set(opts.tgId, opts.cacheKey, cached, opts.session);
    }

    if (cached.cards.length === 0) {
      return opts.emptyScreen(cached.payload);
    }

    const total = cached.cards.length;
    const index = Math.max(0, Math.min(opts.pageIndex ?? 0, total - 1));
    const card = cached.cards[index]!;

    const header =
      total > 1
        ? mdConcat(cached.title, md` · ${index + 1}/${total}`)
        : cached.title;

    const navRow: KbButton[] = [];
    if (index > 0) {
      navRow.push(this.btn('◀️ Пред.', opts.cbPage(index - 1)));
    }
    if (index < total - 1) {
      navRow.push(this.btn('След. ▶️', opts.cbPage(index + 1)));
    }
    const navRows = navRow.length > 0 ? [navRow] : [];

    return this.screen(
      mdConcat(header, md`\n\n`, card),
      this.kb([...navRows, ...(opts.rows?.(cached.payload) ?? [])]),
    );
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

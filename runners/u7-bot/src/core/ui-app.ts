import { SCHOOL_BRIDGE_ANCHOR } from '../bridge/bridge.codes';
import {
  type BotSession,
  BotUiApp,
  type CommandUpdate,
  type DialogResponse,
  notify,
  type ProactiveSender,
} from '../legacy-ui';
import { APP_CODES, APP_DIALOG_PATHS } from '../shared/app-codes';
import { type MdText, md } from '../shared/markdown';
import type { U7BotActor, U7BotUiAppResolve } from './u7-bot-app-meta';
import type { U7BotController } from './u7-bot-controller';

/**
 * Оркестратор UI приложения U7 Bot на контракте «Диалог и Экран»: якорь меню
 * (`APP_DIALOG_PATHS.menu`), `/help` напрямую, дефолты команд после пустого
 * pipe, системные кнопки `APP_CODES` — меню беседы. Диалоговая механика — в
 * ядре BotUiApp; зависимости (`U7BotUiAppResolve`: приложение `user`, uuid
 * админа бота, проверенный при сборке) приходят через init.
 * @see ui-app.test.ts
 */
export class U7BotUiApp extends BotUiApp<U7BotActor, U7BotUiAppResolve> {
  declare protected readonly controllers: Map<string, U7BotController>;

  /** Диалог меню — якорь для seq/штампов при сбросе диалога. */
  protected readonly menuPath = APP_DIALOG_PATHS.menu;

  constructor(controllers: U7BotController[]) {
    super(controllers);
  }

  /**
   * Инициализация зависимостями UI-слоя U7-бота.
   * transport передаётся отдельным аргументом (ProactiveSender).
   */
  override init(resolve: U7BotUiAppResolve, transport?: ProactiveSender): void {
    super.init(resolve, transport);
  }

  // ── Команды: /help напрямую, прочее — pipe + дефолты u7 ──

  /**
   * `/help` → общий справочник, прочие команды → pipe контроллеров (`super`);
   * пустой pipe — дефолты u7: `/cancel` — reopen(menu) + меню беседы через
   * мост `school` (ответ без `screen` тоже: прежняя клавиатура умерла вместе
   * с seq++), прочее — «Неизвестная команда». `/start` принимает беседа
   * `dmg-ui` (`UpdateRoutes`); краевой `/start@` доходит сюда и получает отказ.
   * @see ui-app.test.ts
   */
  override async handleCommand(
    update: CommandUpdate,
    tgId: number,
    session: BotSession,
  ): Promise<DialogResponse | null> {
    if (update.command === 'help') {
      return this.commandHelp(tgId);
    }

    if (update.command === 'cancel') {
      return this.commandCancel(update, tgId, session);
    }

    const response = await super.handleCommand(update, tgId, session);
    if (response) return response;

    return notify(md`Неизвестная команда\\. Наберите /help — справка\\.`);
  }

  /**
   * /cancel сбрасывает диалог — гостю без записи только notify (F-40).
   * `super.handleCommand` резолвит актора сам и не принимает готового,
   * поэтому резолвер здесь вызывается дважды.
   */
  private async commandCancel(
    update: CommandUpdate,
    tgId: number,
    session: BotSession,
  ): Promise<DialogResponse> {
    const actor = await this.resolve.actorResolver(tgId);
    if (!actor) return this.noActorResponse();

    const response = await super.handleCommand(update, tgId, session);
    // Глобальный сброс диалога — всегда: сброс активной делает
    // стори в pipe, меню — уровень приложения.
    this.enterDialog(session, tgId, this.menuPath, 'reopen');
    if (response?.screen) return response;
    // Без экрана-ответа — меню беседы (notify стори сохраняется).
    const menu = await this.dispatch(
      SCHOOL_BRIDGE_ANCHOR.menu,
      tgId,
      actor,
      session,
    );
    return { ...response, ...menu };
  }

  /** `/help`: актор есть — общий справочник; иначе «Наберите /start». */
  private async commandHelp(tgId: number): Promise<DialogResponse> {
    const actor = await this.resolve.actorResolver(tgId);
    if (!actor) return this.noActorResponse();
    return notify(this.commonHelp());
  }

  /**
   * Перехват системных кодов приложения в маршрутизации — ЕДИНАЯ точка
   * и для нажатий кнопок, и для delegate (§10.19): оба входа маршрутизации
   * сходятся в dispatch, поэтому перехват здесь покрывает оба. Актор уже
   * разрешён ядром — двойного резолва нет.
   * - меню и справка — меню беседы: передача через мост `school`
   *   (`school:bridge:menu`); справка живёт на самом меню беседы.
   */
  protected override async dispatch(
    data: string,
    tgId: number,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    if (data === APP_CODES.mainMenu || data === APP_CODES.help) {
      return super.dispatch(SCHOOL_BRIDGE_ANCHOR.menu, tgId, actor, session);
    }
    return super.dispatch(data, tgId, actor, session);
  }

  /** Общий справочник: как устроен диалог с ботом. */
  private commonHelp(): MdText {
    return md`Как со мной работать? 🤔

В основном ты будешь нажимать на кнопки — это быстро и удобно\\. Иногда я попрошу написать что\\-то самому \\(например, ответ на вопрос анкеты\\)\\.

📌 Информационные сообщения \\(как эта справка\\) появляются новым текстом в чате, а кнопки управления остаются на экране выше — нажимай на них для перехода\\.
📌 После выбора кнопки я убираю клавиатуру и добавляю пометку «Вы выбрали: \\.\\.\\.» — чтобы экран оставался чистым\\.
📌 В некоторых сценариях \\(например, заполнение анкеты\\) работает команда /cancel — она вернёт тебя обратно к выбору\\.`;
  }
}

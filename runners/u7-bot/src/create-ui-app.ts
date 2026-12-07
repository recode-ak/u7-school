import type { U7App } from '@u7-scl/assembly';
import { getGlobalLogger } from '@u7-scl/assembly';
import { UserCaller } from 'dmg-core';
import { Trace } from 'dmg-core/app';
import { AppController } from './controllers/app/app-controller';
import { QuestionnaireController } from './controllers/questionnaire/controller';
import { requestTrace } from './core/dispatch-uc';
import type { U7BotActor, U7BotUiAppResolve } from './core/u7-bot-app-meta';
import type { U7BotController } from './core/u7-bot-controller';
import { U7BotUiApp } from './core/ui-app';

/** Поля приложения (`U7App`), нужные UI-слою бота. */
export type UiAppSource = Pick<
  U7App,
  'apiApp' | 'eventBus' | 'school' | 'callers'
>;

/**
 * Результат фабрики UiApp — UI-слой бота.
 */
export interface UiAppBundle {
  uiApp: U7BotUiApp;
  resolve: U7BotUiAppResolve;
  appController: AppController;
  schoolController: U7BotController;
  streamController: U7BotController;
  courseController: U7BotController;
  learningController: U7BotController;
  mentorController: U7BotController;
  questionnaireController: QuestionnaireController;
  peerReviewController: U7BotController;
}

/**
 * Параметры фабрики UiApp (только точечные UI/системные идентификаторы,
 * не зависящие от BotConfig).
 */
export interface CreateUiAppOptions {
  botAdminUuid: string;
  adminTelegramIds?: number[];
  /** Контроллер `stream`: его тоже даёт мост перехода — старые коды ведут в беседу. */
  streamController: U7BotController;
  /** Контроллер `school`: его даёт мост перехода (общие с беседой передачи). */
  schoolController: U7BotController;
  /** Контроллер `course`: его тоже даёт мост перехода. */
  courseController: U7BotController;
  /** Контроллер `peer-review`: его тоже даёт мост перехода. */
  peerReviewController: U7BotController;
  /** Контроллер `learning`: его даёт мост перехода — старые коды ведут в беседу. */
  learningController: U7BotController;
  /** Контроллер `mentor`: его тоже даёт мост перехода — старые коды менторинга ведут в беседу. */
  mentorController: U7BotController;
}

/**
 * Создаёт U7BotUiApp и все контроллеры, собирает resolve для init.
 *
 * Создание и init разделены: init (с передачей transport) выполняется
 * вызывающим кодом (main.ts) после создания BotTransport.
 */
export async function createUiApp(
  app: UiAppSource,
  options: CreateUiAppOptions,
): Promise<UiAppBundle> {
  const streamController = options.streamController;
  const learningController = options.learningController;
  const mentorController = options.mentorController;
  const questionnaireController = new QuestionnaireController();
  const schoolController = options.schoolController;
  const courseController = options.courseController;
  const peerReviewController = options.peerReviewController;
  // /log_level — `infra/log-level-command.ts` до диспетчера; у app-контроллера
  // остаются сообщество школы и плумбинг `adminTelegramIds` до снятия старого меню.
  const appController = new AppController();

  const uiApp = new U7BotUiApp([
    appController,
    schoolController,
    streamController,
    courseController,
    learningController,
    mentorController,
    questionnaireController,
    peerReviewController,
  ]);

  // resolve для каскадной инициализации UiApp → контроллеры → стори.
  // actorResolver — `UserCaller` по telegramId; botAdminUuid — гост-регистрация
  // на /start и роли сообщества от имени бота.
  const adminTrace = Trace.fromRequest({ requestId: crypto.randomUUID() });
  const adminCaller = await app.callers.resolve(
    options.botAdminUuid,
    adminTrace,
  );
  if (adminCaller.subject() === undefined) {
    throw new Error(
      `BOT_ADMIN_UUID не найден: пользователь ${options.botAdminUuid} не существует`,
    );
  }
  const resolve: U7BotUiAppResolve = {
    eventBus: app.eventBus,
    actorResolver: async (tgId: number): Promise<U7BotActor | null> => {
      const trace = requestTrace(tgId, (message) =>
        getGlobalLogger()?.warn('create-ui-app', message, {
          op: 'actorResolver',
        }),
      );
      const caller = await app.callers.resolveByTelegramId(tgId, trace);
      return caller instanceof UserCaller ? caller : null;
    },
    appApi: app.apiApp,
    botAdminUuid: options.botAdminUuid,
    school: app.school,
    callers: app.callers,
    adminTelegramIds: options.adminTelegramIds,
  };

  return {
    uiApp,
    resolve,
    appController,
    schoolController,
    streamController,
    courseController,
    learningController,
    mentorController,
    questionnaireController,
    peerReviewController,
  };
}

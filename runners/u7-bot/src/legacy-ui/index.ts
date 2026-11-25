/**
 * Старый механизм UI бота (D-OS-5): контроллеры, story, сессии, навигация
 * по контенту. Живёт в раннере, пока на нём есть контроллеры; уходит со
 * снятием моста перехода на `dmg-ui`.
 */
export * from './bot/app-types';
export * from './bot/bot-controller';
export * from './bot/bot-request-context';
export * from './bot/bot-session-repo';
export * from './bot/bot-ui-story';
export * from './bot/dialog-cache';
export * from './bot/page-nav';
export { assertDialogResponseMarkdownSafe } from './bot/response-assert';
export * from './bot/response-builders';
export * from './bot/types';
export * from './bot/ui-app';
export * from './content-nav';
export * from './event-subscription';
export * from './pagination/paginator';
export * from './types';
export * from './ui-app';
export * from './ui-controller';
export * from './ui-event-context';
export * from './ui-story';

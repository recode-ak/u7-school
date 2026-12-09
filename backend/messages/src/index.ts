// Вход пакета реализации messages для корня сборки (ARC-07, D-52): фабрика
// модуля и репозитории. UC, ER и Job снаружи не видны.
export { MessageJsonRepo } from './infra/message.json-repo';
export type { MessageRepo } from './message/message.repo';
export { createMessagesModule, type MessagesDeps } from './messages.module';
// gen:exports

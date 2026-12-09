/**
 * Контракт модуля messages (D-45) — вход для остального кода: паспорт модуля,
 * Def внешних операций, события и ошибки. Ar, Policy, правила и схемы entity
 * сюда не входят.
 */

/** Кто: описание UI, форма сообщения. Зачем: предел длины текста для примера. */
export { MESSAGE_TEXT_MAX_LENGTH } from './message/message.constants';
/** Кто: форма отправки UI. Зачем: отказ «адресат закрыл личку» и прочие. */
export { MessageErrors } from './message/message.errors';
/** Кто: уведомление UI адресату. Зачем: подписка на отправку. */
export { MessageEvents } from './message/message.events';
/** Кто: уведомление и экраны UI. Зачем: вид сообщения для участника. */
export { type MessageView, MessageViewSchema } from './message/message.types';
/** Кто: уведомление UI. Зачем: текст и ответ по id из события. */
export { GetMessageUcDef } from './message/uc/get-message.uc';
/** Кто: форма отправки UI. Зачем: написать или ответить. */
export { SendMessageUcDef } from './message/uc/send-message.uc';
/** Кто: сборка приложения и `dependsOn` других модулей. Зачем: паспорт модуля. */
export { MessagesModuleDef } from './messages.module';

import { MessagesModuleDef } from '@u7-scl/domain/messages';
import type { Identified } from 'dmg-core';
import { type ModuleDeps, ModuleFromDef, type ModuleMap } from 'dmg-core/app';
import type { MessageRepo } from './message/message.repo';
import { GetMessageUc } from './message/uc/get-message.uc';
import { SendMessageUc } from './message/uc/send-message.uc';
// gen:defs:imports

/** Резолвер модуля: зависимости фреймворка (`ModuleDeps`) + репозитории. */
export type MessagesDeps = ModuleDeps & {
  readonly messages: MessageRepo;
  // gen:deps
};

/** Карта «Def → класс» модуля messages (API-05). */
export const messagesMap = {
  useCases: {
    sendMessage: SendMessageUc,
    getMessage: GetMessageUc,
    // gen:defs:useCases
  },
  reactions: {
    // gen:defs:reactions
  },
  jobs: {
    // gen:defs:jobs
  },
} satisfies ModuleMap<typeof MessagesModuleDef, MessagesDeps, Identified>;

/** Модуль messages с зависимостями — для сборки приложения. */
export function createMessagesModule(deps: MessagesDeps) {
  return new ModuleFromDef<typeof MessagesModuleDef, MessagesDeps, Identified>(
    MessagesModuleDef,
    messagesMap,
    deps,
  );
}

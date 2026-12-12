import type { AudienceRecipient } from './moved-audience.types';

/** Итог одной отправки: доставлено, заблокировал, ждать `after` секунд и повторить, отказ. */
export type SendOutcome =
  | { readonly kind: 'sent' }
  | { readonly kind: 'blocked' }
  | { readonly kind: 'retry'; readonly after: number }
  | { readonly kind: 'failed'; readonly reason: string };

/** Отправка сообщения «бот переехал» одному адресату. */
export type MovedSender = {
  send(chatId: number): Promise<SendOutcome>;
};

/** Порты рассылки: отправка, пауза (мс) и строка хода — без данных человека. */
export type MovedBroadcastPorts = {
  readonly sender: MovedSender;
  readonly pause: (ms: number) => Promise<void>;
  readonly progress?: (done: number, total: number) => void;
};

/** Темп: пауза между отправками, предел повторов, отказов подряд до остановки. */
export type MovedBroadcastPace = {
  readonly gapMs: number;
  readonly retries: number;
  readonly failStreak: number;
};

/** Итог рассылки: счётчики и причины отказов. */
export type BroadcastReport = {
  readonly sent: number;
  readonly blocked: number;
  readonly failed: number;
  readonly reasons: Readonly<Record<string, number>>;
  /** Остановлена серией отказов: позиция (с 1), с которой продолжить (`--from`). */
  readonly stoppedAt?: number;
};

export type { AudienceRecipient };

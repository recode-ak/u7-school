import type { MyTasksPage } from '@u7-scl/domain/task/contract';
import type { MyTasksScreenDef, PersonVo } from '@u7-scl/ui';
import type { DataOf, LoadContext, ParamsOf } from 'dmg-ui';

type Screen = typeof MyTasksScreenDef;
type Data = DataOf<Screen>;

/** Чтение UC «Моих задач»: только то, что объявлено в `reads` экрана. */
export type MyTasksRead = LoadContext<Screen>['read'];

/** Задача страницы — так её отдаёт `listMyTasks`. */
export type MyTask = NonNullable<MyTasksPage['task']>;

/** Карточка дела в данных экрана. */
export type MyTaskCard = NonNullable<Data['card']>;

/** Вид дела, решённого с карточки, — вид адреса строки итога. */
export type DecidedKind = NonNullable<ParamsOf<Screen>['decidedKind']>;

/** Строка итога прошлого нажатия в данных экрана. */
export type DecidedLine = NonNullable<Data['decided']>;

/**
 * Карточка, дочитанная у владельца дела. Человека и дни ожидания подставляет
 * экран: профили — одним чтением на всех людей экрана, дни — по зоне места.
 */
export type CardDraft = {
  /** Человек карточки — для общего чтения профилей. */
  readonly userId: string;
  /** С какого момента дело ждёт; не прочитано — нет, дни — от открытия задачи. */
  readonly since?: number;
  /**
   * Готовая карточка с человеком (профиля нет — поля нет), днями ожидания и
   * признаком закрытого личного чата человека с ботом.
   */
  readonly complete: (
    person: { readonly person?: PersonVo },
    waitingDays: number,
    directClosed: boolean,
  ) => MyTaskCard;
};

/**
 * Дело из адреса, решение по которому принято: его задача (вид и ключ у
 * владельца) — чтобы не показать её, если реакция владельца ещё не закрыла;
 * человек дела и строка итога без человека.
 */
export type Settled = {
  readonly taskKind: string;
  readonly key: string;
  readonly userId: string;
  /** Строка итога; решение принято, но строки нет — поля нет. */
  readonly line?: DecidedLine;
};

/**
 * Вид дела «Моих задач»: как дочитать его карточку и решённое дело у
 * владельца. Новый вид — свой класс и своя строка в реестре экрана.
 */
export interface MyTaskKind {
  /** Вид задачи у владельца — `<модуль>.<имя>`. */
  readonly taskKind: string;
  /** Карточка задачи этого вида; `refs` не по схеме — `undefined`. */
  card(task: MyTask, read: MyTasksRead): Promise<CardDraft | undefined>;
  /** Дело из адреса, если решение по нему принято; ждёт или не прочитано — `undefined`. */
  settled(
    key: string,
    already: boolean,
    read: MyTasksRead,
  ): Promise<Settled | undefined>;
}

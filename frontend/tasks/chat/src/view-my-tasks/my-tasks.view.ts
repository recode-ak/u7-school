import { ContactLinks } from '@u7-scl/fe-profile-chat/public';
import { LocalZone } from '@u7-scl/kernel';
import { MyTasksScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder, ViewRows } from 'dmg-ui/chat-ui';

type Data = NonNullable<DataOf<typeof MyTasksScreenDef>>;
type Card = NonNullable<Data['card']>;
type JoinCard = Extract<Card, { kind: 'groupJoinRequest' }>;
type Decided = NonNullable<Data['decided']>;
type JoinDecided = Extract<Decided, { kind: 'groupJoinRequest' }>;

/** Имя вместо имени подавшего, когда профиль не прочитан. */
const NO_NAME = 'Без имени';

/** Слова «Моих задач» в беседе. */
const TEXTS = {
  head: '📋 Мои задачи',
  joinHead: '🙋 Заявка в группу студентов',
  joinAsks: 'просится в группу студентов школы.',
  other: 'Дело без карточки: реши его по сообщению-уведомлению.',
  empty:
    'Ничего не ждёт твоего решения. Новое дело придёт сообщением и появится здесь.',
  today: 'Ждёт с сегодня.',
  joinAlready: {
    approved: 'ℹ️ Это дело уже решено: заявка принята.',
    declined: 'ℹ️ Это дело уже решено: заявка отклонена.',
  },
} as const;

/** «Ждёт N дн.», с датой подачи — «Ждёт N дн. — с 8 дек.»; меньше суток — «Ждёт с сегодня.» */
const waiting = (days: number, since: string | undefined): string => {
  if (days === 0) return TEXTS.today;
  const head = `Ждёт ${days} дн.`;
  return since === undefined ? head : `${head} — с ${since}`;
};

/** Итог решения заявки в группу: исход и имя; уже решил другой — только исход. */
const joinDecidedLine = (decided: JoinDecided): string => {
  if (decided.already) return TEXTS.joinAlready[decided.outcome];
  const name = decided.person?.name ?? NO_NAME;
  return decided.outcome === 'approved'
    ? `✅ Заявка принята: ${name} в группе студентов.`
    : `❌ Заявка отклонена: ${name}.`;
};

/** Строка итога прошлого нажатия — по виду дела, у каждого вида своя ветка. */
const decidedLine = (decided: Decided): string => {
  switch (decided.kind) {
    case 'groupJoinRequest':
      return joinDecidedLine(decided);
  }
};

/** Карточка заявки: заголовок, «Имя (@ник) просится…», сколько ждёт. */
const joinCard = (text: TextBuilder, card: JoinCard, zone: LocalZone) => {
  text
    .bold(TEXTS.joinHead)
    .line()
    .text(card.person?.name ?? NO_NAME);
  if (card.person !== undefined) {
    ContactLinks.of(card.person).appendNickInline(text);
  }
  text
    .text(` ${TEXTS.joinAsks}`)
    .line()
    .text(
      waiting(
        card.waitingDays,
        card.requestedAt === undefined
          ? undefined
          : zone.formatShortDate(card.requestedAt),
      ),
    );
};

/**
 * «Мои задачи» в беседе: первым абзацем — строка итога прошлого нажатия
 * (если есть), затем «📋 Мои задачи · k из N» и карточка дела. Заявка в
 * группу — кто подал (имя, ник в скобках ссылкой) и сколько ждёт с датой
 * подачи по зоне места; незнакомое дело — подсказка решить по уведомлению.
 * Дел нет — «Ничего не ждёт…». Ряды: решения, листание; «Профиль» и «Главное
 * меню» — каждая своим рядом.
 */
export const MyTasksView = ScreenPresenter.of(MyTasksScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(MyTasksScreenDef.label);
    const text = new TextBuilder();
    if (data.decided !== undefined) {
      text.text(decidedLine(data.decided)).paragraph();
    }
    if (data.card === undefined) {
      text.bold(TEXTS.head).line().text(TEXTS.empty);
    } else {
      text
        .bold(`${TEXTS.head} · ${data.page + 1} из ${data.total}`)
        .paragraph();
      if (data.card.kind === 'groupJoinRequest') {
        joinCard(text, data.card, LocalZone.of(context.timeZone));
      } else {
        text.text(
          `${TEXTS.other} ${waiting(data.card.waitingDays, undefined)}`,
        );
      }
    }
    return kit.message(
      text.build(),
      ViewRows.of(kit.options)
        .join('decide', ['approve', 'decline'])
        .join('pages', ['prev', 'next']).options,
    );
  },
});

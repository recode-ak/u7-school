import {
  GetMyCampaignsUcDef,
  ListMyReviewsUcDef,
  type MyCampaignCard,
  PeerReviewModuleDef,
} from '@u7-scl/domain/peer-review/contract';
import {
  GetStreamUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { U7BotActor } from '../../../core/u7-bot-app-meta';
import { U7BotUiStory } from '../../../core/u7-bot-ui-story';
import type { MenuButton } from '../../../core/u7-menu';
import type {
  BotSession,
  DialogResponse,
  KbButton,
  Page,
} from '../../../legacy-ui';
import { type MdText, md, mdJoin } from '../../../shared/markdown';
import { buttons } from '../../shared/buttons';
import { campaignProfileOf } from './campaign-profiles';

/** Данные кнопки карточки хаба — payload постраничного экрана. */
interface HubCardBtn {
  campaignId: string;
  context: MyCampaignCard['context'];
  /** Сквозной номер карточки в списке (текст = кнопка). */
  no: number;
  mentor: boolean;
  title: string;
  subjectName?: string;
  /** Все отзывы кампании написаны (✅ на кнопке, у ментора и студента). */
  reviewed: boolean;
}

/** Payload хаба: карточки страницы + признак входящих отзывов (S08). */
interface HubPayload {
  cards: HubCardBtn[];
  /** Есть отзывы адресату — показываем кнопку «📥 Отзывы мне». */
  hasIncoming: boolean;
}

/**
 * US: Хаб «Мои отзывы» (S02) — список живых кампаний автора.
 *
 * Вход: `hub` — кнопка главного меню «💬 Отзывы» (видна при наличии живых
 * кампаний — UC `get-my-campaigns`, асинхронная проверка).
 * Экран (ui-spec 2026-09-22): абстрактное интро «что это за место» →
 * нумерованные мини-карточки кампаний (контекст судьбы по паре
 * «роль-судьба» + краткие метрики `M/K (N дн.)`) → кнопки внизу с номером
 * карточки (в Telegram кнопку нельзя приклеить к тексту — номер даёт связь).
 * Из приглашения (S01) пользователь попадает сразу в S03, минуя этот экран.
 *
 * Пагинация: карточки страницы собирает `pagedScreen` (BotPaginator —
 * бюджет символов страницы от лимита Telegram), кнопки-номера следуют
 * своей странице (`rowsPage`): нумерация карточек сквозная, на странице —
 * только её кнопки. Листание — `hub-page:<n>`, экраны редактируются
 * на месте. Ментор закрытого потока видит все его кампании — без
 * пагинации список карточек не влезает в одно сообщение.
 *
 * Кнопка меню видна и при одних только входящих отзывах (S08): живых
 * кампаний может не быть, но читать отзывы пользователь должен уметь —
 * в этом случае хаб сворачивается в заглушку с кнопкой «📥 Отзывы мне».
 */
export class MyReviewsStory extends U7BotUiStory {
  readonly name = 'my-reviews';

  /** Ключ кеша страниц хаба (DialogCache — эпоха диалога). */
  #cacheKey = 'my-reviews:hub';

  /** Живые кампании актора — UC DMG `getMyCampaigns` (отдаёт только живые). */
  async #liveCardsOf(actor: U7BotActor): Promise<MyCampaignCard[]> {
    const res = await this.dispatchUc(
      PeerReviewModuleDef,
      GetMyCampaignsUcDef.command({}),
      actor,
    );
    if (!res.ok) throw new Error(res.error.code);
    return res.value;
  }

  /** Число отзывов мне — UC DMG `listMyReviews` (адресат — актор). */
  async #incomingCountOf(actor: U7BotActor): Promise<number> {
    const res = await this.dispatchUc(
      PeerReviewModuleDef,
      ListMyReviewsUcDef.command({}),
      actor,
    );
    if (!res.ok) throw new Error(res.error.code);
    return res.value.reviews.length;
  }

  // ── Главное меню (декларативная кнопка) ──

  override async menuButtons(actor: U7BotActor): Promise<MenuButton[]> {
    const [cards, incoming] = await Promise.all([
      this.#liveCardsOf(actor),
      this.#incomingCountOf(actor),
    ]);
    if (cards.length === 0 && incoming === 0) return [];
    return [
      {
        kind: 'callback',
        text: '💬 Отзывы',
        action: this.cb('hub'),
        priority: 25,
        description: '💬 Отзывы — расскажи об учёбе участникам потока',
      },
    ];
  }

  // ── Callback ──

  override async handleCallback(
    action: string,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    const [cmd, pageSeg] = action.split(':');
    if (cmd === 'hub') {
      return this.showHub(actor, session);
    }
    if (cmd === 'hub-page') {
      const page = Number(pageSeg);
      return this.showHub(actor, session, Number.isNaN(page) ? 0 : page);
    }
    return this.unknownCommand(action, actor, session);
  }

  /**
   * S02: интро + нумерованные мини-карточки + кнопки с номерами.
   * `session` — для кеша страниц (тыки навигации не перечитывают домен);
   * без него экран пересобирается (возврат из S06 — прогресс должен быть
   * свежим).
   */
  async showHub(
    actor: U7BotActor,
    session?: BotSession,
    pageIndex = 0,
  ): Promise<DialogResponse> {
    return this.pagedScreen({
      // Весь домен читается в build: кеш покрывает и список карточек
      build: async (): Promise<{
        header: MdText;
        blocks: string[];
        payload: HubPayload;
      }> => {
        const [cards, incoming] = await Promise.all([
          this.#liveCardsOf(actor),
          this.#incomingCountOf(actor),
        ]);
        if (cards.length === 0) {
          return {
            header: md``,
            blocks: [] as string[],
            payload: {
              cards: [] as HubCardBtn[],
              hasIncoming: incoming > 0,
            },
          };
        }
        const [titles, names] = await Promise.all([
          this.#titlesOf(
            cards.map((c) => c.scopeId),
            actor,
          ),
          this.#namesOf(
            cards.filter((c) => c.myRole === 'mentor').map((c) => c.subjectId),
            actor,
          ),
        ]);

        // Payload кнопок — по карточке: текст/код кнопки и её место в списке
        const payload: HubCardBtn[] = cards.map((card, i) => ({
          campaignId: card.campaignId,
          context: card.context,
          no: i + 1,
          mentor: card.myRole === 'mentor',
          title: titles.get(card.scopeId) ?? '',
          subjectName: names.get(card.subjectId),
          reviewed:
            card.progress.total > 0 &&
            card.progress.done === card.progress.total,
        }));

        return {
          header: this.#header(),
          blocks: this.#blocks(cards, titles, names),
          payload: {
            cards: payload,
            hasIncoming: incoming > 0,
          },
        };
      },
      // Гонка: окно истекло после рендера меню — та же заглушка, что и в S03
      emptyScreen: (payload) => this.#emptyScreen(payload),
      rowsPage: (page, payload) => this.#cardRows(page, payload),
      cacheKey: this.#cacheKey,
      pageIndex,
      cbPage: (n) => this.cb('hub-page', String(n)),
      session: session ?? {},
      tgId: actor.user.view().telegramId,
    });
  }

  /** Шапка хаба: заголовок + абстрактное интро «что это за место». */
  #header(): MdText {
    return mdJoin([
      md`💬 *Мои отзывы*`,
      md``,
      md`Здесь ты можешь оставить отзывы участникам своих потоков и мероприятий\\. Это помогает людям расти, а школе — делать обучение лучше\\.`,
    ]);
  }

  /** Экран-заглушка: окна истекли после рендера меню (или остались только входящие отзывы). */
  #emptyScreen(payload: HubPayload): DialogResponse {
    const rows: KbButton[][] = [];
    if (payload.hasIncoming) {
      rows.push([
        this.btn('📥 Отзывы мне', this.cbFor('reviews-for-me', 'view')),
      ]);
    }
    rows.push([buttons.mainMenu()]);
    return this.screen(
      md`⌛ Открытых окон отзывов нет — возможность появляется после завершения потока\\.`,
      this.kb(rows),
    );
  }

  /**
   * Мини-карточки — строки-блоки для пагинатора: заголовок с номером,
   * текст пары «роль-судьба», метрики; линия-разделитель перед всеми,
   * кроме первой. Нумерация сквозная — кнопки страницы показывают её же.
   */
  #blocks(
    cards: MyCampaignCard[],
    titles: Map<string, string>,
    names: Map<string, string>,
  ): string[] {
    return cards.map((card, i) => {
      const profile = campaignProfileOf(card.context);
      const title = titles.get(card.scopeId) ?? '';
      const subjectName = names.get(card.subjectId);
      const metrics = `Метрики: ${card.progress.done}/${card.progress.total} (${card.daysLeft} дн.)`;
      const block = mdJoin([
        md`${i + 1}\\. *${profile.hubCardTitle(title)}*`,
        md`${profile.hubCardText(card, subjectName)}`,
        md`${metrics}`,
      ]);
      return i > 0 ? mdJoin([md`──────────────`, block]) : block;
    });
  }

  /**
   * Кнопки страницы: ровно карточки этой страницы (курсоры page.start /
   * items.length), в тех же номерах, что в тексте; главное меню — последним.
   * Карточка с написанными всеми отзывами — с ✅; код несёт страницу
   * возврата (p<n>) — из кампании вернётесь туда же, откуда вошли.
   */
  #cardRows(page: Page, payload: HubPayload): KbButton[][] {
    const cardBtns = payload.cards;
    const rows = cardBtns
      .slice(page.start, page.start + page.items.length)
      .map((b) => [
        this.btn(
          `${b.reviewed ? '✅ ' : ''}${
            b.mentor
              ? campaignProfileOf(b.context).hubMentorBtn(b.no, b.subjectName)
              : campaignProfileOf(b.context).hubSubjectBtn(b.no, b.title)
          }`,
          page.index > 0
            ? this.cbFor('campaign', 'list', b.campaignId, `p${page.index}`)
            : this.cbFor('campaign', 'list', b.campaignId),
        ),
      ]);
    // Входящие отзывы (S08) — отдельным рядом перед меню
    if (payload.hasIncoming) {
      rows.push([
        this.btn('📥 Отзывы мне', this.cbFor('reviews-for-me', 'view')),
      ]);
    }
    rows.push([buttons.mainMenu()]);
    return rows;
  }

  /** Названия потоков по scopeId карточек. */
  async #titlesOf(
    scopeIds: string[],
    actor: U7BotActor,
  ): Promise<Map<string, string>> {
    const titles = new Map<string, string>();
    for (const scopeId of scopeIds) {
      const stream = await this.dispatchUc(
        StreamModuleDef,
        GetStreamUcDef.command({ streamId: scopeId }),
        actor,
      );
      if (!stream.ok) throw new Error(stream.error.code);
      titles.set(scopeId, stream.value.title);
    }
    return titles;
  }

  /** Имена субъектов (для менторских карточек) — один batch-запрос. */
  async #namesOf(
    userIds: string[],
    actor: U7BotActor,
  ): Promise<Map<string, string>> {
    const names = new Map<string, string>();
    if (userIds.length === 0) return names;
    const users = await this.findUsers(userIds, actor);
    for (const user of users) {
      names.set(user.uuid, user.name);
    }
    return names;
  }
}

import { describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import {
  CourseCardScreenDef,
  CourseWishScreenDef,
  LessonCardScreenDef,
  ModuleCardScreenDef,
  ModuleWishScreenDef,
  OpenSchoolUiSetDef,
  ProjectCardScreenDef,
  SchoolCommunityScreenDef,
  SchoolHubScreenDef,
  SchoolInfoScreenDef,
  SchoolReviewsScreenDef,
  StageCardScreenDef,
  StreamInviteScreenDef,
  WishConfirmedNotificationDef,
  WishInvitedNotificationDef,
} from '@u7-scl/ui';
import {
  type AnyNotificationDef,
  type AnyScreenDef,
  type RenderContext,
  ScreenPreview,
} from 'dmg-ui';
import {
  DialogRenderer,
  ScreenComposer,
  type ViewMessage,
} from 'dmg-ui/chat-ui';
import { ExamplePreview } from 'dmg-ui/testing';
import { TELEGRAM_CAPABILITIES } from 'dmg-ui/tg-bot';
import { OpenSchoolBotCodes } from './open-school-bot-codes';
import { OpenSchoolBotViews } from './open-school-bot-views';

// Снимки примеров экранов набора через представления беседы (D-80): текст и
// подписи вариантов в возможностях Telegram. Точечные проверки — то, чего
// снимок текста не различает или что легко потерять при его обновлении:
// ссылка и жирный заголовок хаба, «Назад» у экранов школы — автокнопка
// беседы при непустом пути (D-UI-108), нет индикатора у одного отзыва,
// «неизвестно» вместо имени.

const context: RenderContext = {
  locale: 'ru-RU',
  timeZone: TEST_SCHOOL.timeZone,
  delegate: false,
  readOnly: false,
};

const codes = () => OpenSchoolBotCodes.ofSet(TEST_SCHOOL);

const preview = () =>
  new ExamplePreview({
    set: OpenSchoolUiSetDef,
    codes: codes(),
    renderer: new DialogRenderer(
      OpenSchoolBotViews.ofSet(),
      TELEGRAM_CAPABILITIES,
    ),
    context,
  });

/** Вид примера без `load` и портов. */
const viewOf = (def: AnyScreenDef, example: string) =>
  new ScreenPreview({ set: OpenSchoolUiSetDef, codes: codes() }).screen(
    def,
    example,
    context,
  );

/** Сообщения показа примера при непустом пути беседы: «Назад» предложен. */
const composed = async (
  def: AnyScreenDef,
  example: string,
): Promise<readonly ViewMessage[]> =>
  new ScreenComposer(OpenSchoolBotViews.ofSet(), TELEGRAM_CAPABILITIES).compose(
    await viewOf(def, example),
    true,
  ).messages;

const optionsOf = (messages: readonly ViewMessage[]) =>
  messages.flatMap((message) => message.options);

describe('снимки примеров экранов набора', () => {
  const cases: readonly [AnyScreenDef, string][] = [
    [SchoolHubScreenDef, 'full'],
    [SchoolHubScreenDef, 'noMentors'],
    [SchoolCommunityScreenDef, 'full'],
    [SchoolInfoScreenDef, 'withSite'],
    [SchoolInfoScreenDef, 'noSite'],
    [SchoolReviewsScreenDef, 'empty'],
    [SchoolReviewsScreenDef, 'single'],
    [SchoolReviewsScreenDef, 'middle'],
    [SchoolReviewsScreenDef, 'unknownNames'],
    [CourseWishScreenDef, 'none'],
    [CourseWishScreenDef, 'expressed'],
    [CourseWishScreenDef, 'pending'],
    [CourseWishScreenDef, 'confirmed'],
    [ModuleWishScreenDef, 'none'],
    [ModuleWishScreenDef, 'expressed'],
    [CourseCardScreenDef, 'empty'],
    [CourseCardScreenDef, 'noStages'],
    [CourseCardScreenDef, 'oneStage'],
    [CourseCardScreenDef, 'stages'],
    [CourseCardScreenDef, 'withWish'],
    [CourseCardScreenDef, 'outsideList'],
    [StageCardScreenDef, 'stage'],
    [StageCardScreenDef, 'missing'],
    [ModuleCardScreenDef, 'inStage'],
    [ModuleCardScreenDef, 'noStages'],
    [ModuleCardScreenDef, 'missing'],
    [ProjectCardScreenDef, 'project'],
    [ProjectCardScreenDef, 'missing'],
    [LessonCardScreenDef, 'lesson'],
    [LessonCardScreenDef, 'withDraftStep'],
    [LessonCardScreenDef, 'decorated'],
    [LessonCardScreenDef, 'missing'],
    [StreamInviteScreenDef, 'course'],
    [StreamInviteScreenDef, 'module'],
    [StreamInviteScreenDef, 'noMentor'],
    [StreamInviteScreenDef, 'closed'],
  ];
  for (const [def, example] of cases) {
    test(`${def.name} ${example}`, async () => {
      expect(await preview().screen(def, example)).toMatchSnapshot();
    });
  }
});

describe('снимки примеров уведомлений набора', () => {
  const cases: readonly [AnyNotificationDef, string][] = [
    [WishInvitedNotificationDef, 'course'],
    [WishInvitedNotificationDef, 'module'],
    [WishConfirmedNotificationDef, 'sample'],
    [WishConfirmedNotificationDef, 'noName'],
  ];
  for (const [def, example] of cases) {
    test(`${def.name} ${example}`, () => {
      expect(preview().notification(def, example)).toMatchSnapshot();
    });
  }
});

describe('хаб школы — представление', () => {
  test('заголовок «🏫 {name}» — жирным', async () => {
    const [message] = await composed(SchoolHubScreenDef, 'full');
    const title = message?.text.find((fragment) =>
      fragment.text.includes('🏫 '),
    );

    expect(title?.styles).toContain('bold');
  });
});

describe('хаб школы — вариант «Сообщество»', () => {
  test('вариант «👥 Сообщество» есть, ссылки на сообщество в тексте нет', async () => {
    const messages = await composed(SchoolHubScreenDef, 'full');
    const [message] = messages;

    expect(optionsOf(messages).map((option) => option.label)).toContain(
      '👥 Сообщество',
    );
    expect(message?.text.some((fragment) => fragment.link !== undefined)).toBe(
      false,
    );
  });
});

describe('сообщество школы — представление', () => {
  test('ссылка на группу — фрагмент link на communityUrl примера', async () => {
    const { communityUrl } = (await viewOf(SchoolCommunityScreenDef, 'full'))
      .data as { communityUrl: string };
    const [message] = await composed(SchoolCommunityScreenDef, 'full');
    const link = message?.text.find((fragment) => fragment.link !== undefined);

    expect(link?.link).toBe(communityUrl);
  });
});

describe('экраны школы — «Назад» беседы', () => {
  const cases: readonly [AnyScreenDef, string][] = [
    [SchoolCommunityScreenDef, 'full'],
    [SchoolInfoScreenDef, 'withSite'],
    [SchoolReviewsScreenDef, 'middle'],
  ];
  for (const [def, example] of cases) {
    test(`${def.name}: путь не пуст — ровно один «Назад»`, async () => {
      const options = optionsOf(await composed(def, example));

      expect(options.filter((option) => option.kind === 'back')).toHaveLength(
        1,
      );
      expect(options.filter((option) => option.label === 'Назад')).toHaveLength(
        1,
      );
    });
  }
});

describe('отзывы о школе — представление', () => {
  test('один отзыв — без индикатора «· i/N»', async () => {
    const text = await preview().screen(SchoolReviewsScreenDef, 'single');

    expect(text).not.toMatch(/· \d+\/\d+/);
  });

  test('неизвестные имена — «неизвестно» у ментора и автора', async () => {
    const text = await preview().screen(SchoolReviewsScreenDef, 'unknownNames');

    expect(text).toContain('👨‍🏫 Ментор: неизвестно');
    expect(text).toContain('👤 От: неизвестно');
  });
});

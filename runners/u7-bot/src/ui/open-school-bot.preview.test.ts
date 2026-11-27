import { describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { REVIEW_TEXT_MAX_LENGTH } from '@u7-scl/domain/peer-review/contract';
import {
  CourseCardScreenDef,
  CourseWishScreenDef,
  LessonCardScreenDef,
  MentorInvitedNotificationDef,
  ModuleCardScreenDef,
  ModuleWishScreenDef,
  OpenSchoolUiSetDef,
  ProgramLessonScreenDef,
  ProgramProjectScreenDef,
  ProgramStepScreenDef,
  ProjectCardScreenDef,
  ReviewCampaignScreenDef,
  ReviewGuideScreenDef,
  ReviewHubScreenDef,
  ReviewInputScreenDef,
  ReviewReceivedNotificationDef,
  SchoolCommunityScreenDef,
  SchoolHubScreenDef,
  SchoolInfoScreenDef,
  SchoolReviewsScreenDef,
  ScopeReviewsScreenDef,
  StageCardScreenDef,
  StreamCardScreenDef,
  StreamCatalogScreenDef,
  StreamDetailsScreenDef,
  StreamEnrolledScreenDef,
  StreamEnrollScreenDef,
  StreamInviteScreenDef,
  StreamLeftScreenDef,
  StreamProgramScreenDef,
  SubjectInvitedNotificationDef,
  WishConfirmedNotificationDef,
  WishInvitedNotificationDef,
} from '@u7-scl/ui';
import {
  type AnyNotificationDef,
  type AnyScreenDef,
  type RenderContext,
  ScreenPreview,
  UiIds,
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

/**
 * Сообщения показа примера; по умолчанию путь беседы не пуст и «Назад»
 * предложен, `withBack: false` — путь пуст (вход по ссылке или коду моста).
 */
const composed = async (
  def: AnyScreenDef,
  example: string,
  withBack = true,
): Promise<readonly ViewMessage[]> =>
  new ScreenComposer(OpenSchoolBotViews.ofSet(), TELEGRAM_CAPABILITIES).compose(
    await viewOf(def, example),
    withBack,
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
    [StreamCatalogScreenDef, 'actual'],
    [StreamCatalogScreenDef, 'empty'],
    [StreamCatalogScreenDef, 'emptyHidden'],
    [StreamCatalogScreenDef, 'allShown'],
    [StreamCardScreenDef, 'viewer'],
    [StreamCardScreenDef, 'enrolled'],
    [StreamCardScreenDef, 'otherStream'],
    [StreamCardScreenDef, 'mentor'],
    [StreamCardScreenDef, 'longDescription'],
    [StreamEnrollScreenDef, 'openKey'],
    [StreamEnrollScreenDef, 'openJoin'],
    [StreamEnrollScreenDef, 'wrongOnce'],
    [StreamEnrollScreenDef, 'wrongTwice'],
    [StreamEnrollScreenDef, 'exhausted'],
    [StreamEnrollScreenDef, 'closed'],
    [StreamEnrollScreenDef, 'liveEnrollment'],
    [StreamEnrolledScreenDef, 'withGroup'],
    [StreamEnrolledScreenDef, 'withoutGroup'],
    [StreamEnrolledScreenDef, 'notEnrolled'],
    [StreamLeftScreenDef, 'left'],
    [StreamDetailsScreenDef, 'filled'],
    [StreamDetailsScreenDef, 'empty'],
    [StreamProgramScreenDef, 'mentor'],
    [StreamProgramScreenDef, 'student'],
    [StreamProgramScreenDef, 'guest'],
    [StreamProgramScreenDef, 'empty'],
    [StreamProgramScreenDef, 'longTitles'],
    [ProgramProjectScreenDef, 'mentor'],
    [ProgramProjectScreenDef, 'student'],
    [ProgramProjectScreenDef, 'missing'],
    [ProgramLessonScreenDef, 'mentor'],
    [ProgramLessonScreenDef, 'student'],
    [ProgramLessonScreenDef, 'guest'],
    [ProgramStepScreenDef, 'mentor'],
    [ProgramStepScreenDef, 'student'],
    [ProgramStepScreenDef, 'code'],
    [ProgramStepScreenDef, 'file'],
    [ProgramStepScreenDef, 'emptyBody'],
    [ProgramStepScreenDef, 'longText'],
    [ProgramStepScreenDef, 'longCode'],
    [ProgramStepScreenDef, 'longLines'],
    [ProgramStepScreenDef, 'missing'],
    [ReviewHubScreenDef, 'empty'],
    [ReviewHubScreenDef, 'student'],
    [ReviewHubScreenDef, 'completed'],
    [ReviewHubScreenDef, 'mixed'],
    [ReviewHubScreenDef, 'unnamedSubject'],
    [ReviewHubScreenDef, 'paged'],
    [ReviewCampaignScreenDef, 'student'],
    [ReviewCampaignScreenDef, 'unnamed'],
    [ReviewCampaignScreenDef, 'dropped'],
    [ReviewCampaignScreenDef, 'neverStarted'],
    [ReviewCampaignScreenDef, 'mentor'],
    [ReviewCampaignScreenDef, 'mentorDropped'],
    [ReviewCampaignScreenDef, 'closed'],
    [ReviewCampaignScreenDef, 'missing'],
    [ReviewInputScreenDef, 'toPeer'],
    [ReviewInputScreenDef, 'toMentorCompleted'],
    [ReviewInputScreenDef, 'toMentorDropped'],
    [ReviewInputScreenDef, 'toMentorNeverStarted'],
    [ReviewInputScreenDef, 'mentorToStudent'],
    [ReviewInputScreenDef, 'rewrite'],
    [ReviewInputScreenDef, 'rewriteUnnamed'],
    [ReviewInputScreenDef, 'closed'],
    [ReviewInputScreenDef, 'missing'],
    [ReviewInputScreenDef, 'noRecipient'],
    [ReviewGuideScreenDef, 'default'],
    [ScopeReviewsScreenDef, 'empty'],
    [ScopeReviewsScreenDef, 'toMentor'],
    [ScopeReviewsScreenDef, 'toClassmate'],
    [ScopeReviewsScreenDef, 'toStudent'],
    [ScopeReviewsScreenDef, 'unknownNames'],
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
    [SubjectInvitedNotificationDef, 'completed'],
    [SubjectInvitedNotificationDef, 'dropped'],
    [SubjectInvitedNotificationDef, 'neverStarted'],
    [MentorInvitedNotificationDef, 'completed'],
    [MentorInvitedNotificationDef, 'left'],
    [MentorInvitedNotificationDef, 'noName'],
    [ReviewReceivedNotificationDef, 'classmate'],
    [ReviewReceivedNotificationDef, 'student'],
    [ReviewReceivedNotificationDef, 'mentor'],
    [ReviewReceivedNotificationDef, 'noName'],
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

  test('общая карточка отзыва: шапка учёбы — поток, ментор, срок; адресат — ментор', async () => {
    const lines = (
      await preview().screen(SchoolReviewsScreenDef, 'single')
    ).split('\n');

    expect(lines).toContain('📚 Поток: «JS Core — Поток 1»');
    expect(lines).toContain('🧑‍🏫 Ментор потока: Алексей Ментор');
    expect(lines).toContain('🗓 Учёба: 01.09.2026 — 18.09.2026');
    expect(lines).toContain('📅 Отзыв написан: 20.09.2026');
    expect(lines).toContain('✍️ От: Иван Студент (студент, завершил и прошел)');
    expect(lines).toContain('👤 Кому: Алексей Ментор (ментор)');
  });
});

const labelsOf = (messages: readonly ViewMessage[], kind: string) =>
  optionsOf(messages)
    .filter((option) => option.kind === kind)
    .map((option) => option.label);

describe('ввод отзыва — цитата перезаписи', () => {
  test('предельный текст — одно сообщение до 4096, цитата усечена «…», хвост и жирный заголовок на месте', async () => {
    const { review } = (await viewOf(ReviewInputScreenDef, 'rewriteLong'))
      .data as { review: { currentText: string } };
    const messages = await composed(ReviewInputScreenDef, 'rewriteLong');
    const [message] = messages;
    const text = message?.text.map((fragment) => fragment.text).join('') ?? '';

    expect(review.currentText.length).toBeGreaterThan(3000);
    expect(messages).toHaveLength(1);
    expect(text.length).toBeLessThanOrEqual(4096);
    expect(text).not.toContain(review.currentText);
    expect(text).toContain(review.currentText.slice(0, 200));
    expect(text).toContain('…');
    expect(text).toContain('Отправь новый текст');
    expect(text.indexOf('…')).toBeLessThan(text.indexOf('Отправь новый текст'));
    expect(message?.text[0]?.styles).toContain('bold');
  });
});

describe('экраны отзывов — «↩️ Мои отзывы» и «Назад»', () => {
  const cases: readonly [AnyScreenDef, string][] = [
    [ReviewCampaignScreenDef, 'student'],
    [ReviewCampaignScreenDef, 'missing'],
    [ReviewInputScreenDef, 'toPeer'],
    [ReviewInputScreenDef, 'missing'],
    [ReviewGuideScreenDef, 'default'],
  ];
  for (const [def, example] of cases) {
    test(`${def.name} ${example}: пути нет — вариант «↩️ Мои отзывы» есть`, async () => {
      const options = optionsOf(await composed(def, example, false));

      expect(options.map((option) => option.kind)).not.toContain('back');
      expect(
        options.filter((option) => option.label === '↩️ Мои отзывы'),
      ).toHaveLength(1);
    });

    test(`${def.name} ${example}: путь есть — «Назад» вместо «↩️ Мои отзывы»`, async () => {
      const options = optionsOf(await composed(def, example, true));

      expect(options.filter((option) => option.kind === 'back')).toHaveLength(
        1,
      );
      expect(options.map((option) => option.label)).not.toContain(
        '↩️ Мои отзывы',
      );
    });
  }
});

describe('справка по отзыву — подсказка про «Назад»', () => {
  const textOf = (messages: readonly ViewMessage[]) =>
    messages
      .map((message) => message.text.map((f) => f.text).join(''))
      .join('');

  test('путь есть — строка «Вернуться к отзыву — «Назад».»', async () => {
    expect(
      textOf(await composed(ReviewGuideScreenDef, 'default', true)),
    ).toContain('Вернуться к отзыву — «Назад».');
  });

  test('пути нет — строки нет: «Назад» не предложен', async () => {
    expect(
      textOf(await composed(ReviewGuideScreenDef, 'default', false)),
    ).not.toContain('«Назад»');
  });
});

describe('ввод отзыва — варианты', () => {
  for (const example of ['toPeer', 'closed']) {
    test(`${example}: варианта «write» нет — текст набирают сразу`, async () => {
      const options = optionsOf(await composed(ReviewInputScreenDef, example));

      const names = options.flatMap((option) =>
        'name' in option ? [option.name] : [],
      );

      expect(names).not.toContain('write');
    });
  }
});

describe('хаб отзывов — окон нет', () => {
  test('заглушка говорит, когда открывается окно: итог студента в потоке, а не закрытие потока', async () => {
    const text = await preview().screen(ReviewHubScreenDef, 'empty');

    expect(text).toContain(
      'окно открывается на 7 дней, когда студент завершает учёбу в потоке или уходит из него',
    );
    expect(text).not.toContain('после завершения потока');
  });
});

describe('хаб отзывов — подписи строк', () => {
  test('mixed: «N. Поток «…»» у студента, «N. Отзыв: {Имя}» у ментора, ✅ только у выполненных', async () => {
    const labels = labelsOf(await composed(ReviewHubScreenDef, 'mixed'), 'row');

    expect(labels).toHaveLength(4);
    expect(labels[0]).toContain('1. Поток «JS Core — Поток 1»');
    expect(labels[0]).not.toContain('✅');
    expect(labels[1]).toContain('✅');
    expect(labels[1]).toContain('2. Поток «JS Core — Поток 2»');
    expect(labels[2]).toContain('✅');
    expect(labels[2]).toContain('3. Отзыв: Иван Студентов');
    expect(labels[3]).not.toContain('✅');
    expect(labels[3]).toContain('4. Отзыв: Ольга Студентова');
  });
});

describe('кампания отзывов — подписи строк', () => {
  test('student: «Ментор — Имя» и «Одногруппник — Имя», ✅ только у написанного отзыва', async () => {
    const labels = labelsOf(
      await composed(ReviewCampaignScreenDef, 'student'),
      'row',
    );

    expect(labels).toHaveLength(3);
    expect(labels[0]).toContain('Ментор — Алексей Ментор');
    expect(labels[0]).not.toContain('✅');
    expect(labels[1]).toContain('✅');
    expect(labels[1]).toContain('Одногруппник — Пётр Одногруппников');
    expect(labels[2]).toContain('Одногруппник — Мария Одногруппникова');
    expect(labels[2]).not.toContain('✅');
  });
});

const lineTextOf = (message: ViewMessage | undefined) =>
  message?.text.map((fragment) => fragment.text).join('') ?? '';

describe('отзывы потока — представление', () => {
  test('заголовок «💬 Отзывы» — жирным', async () => {
    const [message] = await composed(ScopeReviewsScreenDef, 'toMentor');
    const title = message?.text.find((fragment) =>
      fragment.text.includes('💬 Отзывы'),
    );

    expect(title?.styles).toContain('bold');
  });

  test('«· i/N» — только при нескольких отзывах, номер с единицы', async () => {
    const middle = await preview().screen(ScopeReviewsScreenDef, 'toClassmate');

    expect(middle).toContain('· 2/3');
    for (const example of ['empty', 'toMentor', 'unknownNames']) {
      expect(
        await preview().screen(ScopeReviewsScreenDef, example),
      ).not.toMatch(/· \d+\/\d+/);
    }
  });

  test('заголовок — «Отзывы потока», поток — в шапке карточки', async () => {
    const [first] = (
      await preview().screen(ScopeReviewsScreenDef, 'toClassmate')
    ).split('\n');

    expect(first).toBe('💬 Отзывы потока · 2/3');
  });

  test('карточка: шапка учёбы — повод без имени и исхода (они в «От» / «Кому»), поток, ментор, срок; дата, кто кому — роль и статус', async () => {
    const lines = (
      await preview().screen(ScopeReviewsScreenDef, 'toClassmate')
    ).split('\n');

    expect(lines).toContain('🎯 Повод: завершение потока');
    expect(lines).toContain('📚 Поток: «JS Core — Поток 1»');
    expect(lines).toContain('🧑‍🏫 Ментор потока: Алексей Ментор');
    expect(lines).toContain('🗓 Учёба: 01.09.2026 — 18.09.2026');
    expect(lines).toContain('📅 Отзыв написан: 20.09.2026');
    expect(lines).toContain('✍️ От: Иван Студентов (студент, забросил)');
    expect(lines).toContain('👤 Кому: Ольга Студентова (студент, учится)');
    expect(lines).toContain('💬 «Надёжный напарник по проекту.»');
  });

  test('ментор — роль без статуса', async () => {
    const lines = (
      await preview().screen(ScopeReviewsScreenDef, 'toStudent')
    ).split('\n');

    expect(lines).toContain('✍️ От: Алексей Ментор (ментор)');
    expect(lines).toContain(
      '👤 Кому: Иван Студентов (студент, завершил и не прошел)',
    );
  });

  test('имён и повода нет — «неизвестно», строки повода нет', async () => {
    const lines = (
      await preview().screen(ScopeReviewsScreenDef, 'unknownNames')
    ).split('\n');

    expect(lines).toContain('✍️ От: неизвестно (студент, не начал)');
    expect(lines).toContain('👤 Кому: неизвестно (студент)');
    expect(lines.some((line) => line.startsWith('🎯'))).toBe(false);
  });

  test('предельный отзыв — текст целиком в одном сообщении до 4096', async () => {
    const { review } = (await viewOf(ScopeReviewsScreenDef, 'longest'))
      .data as { review: { text: string } };
    const messages = await composed(ScopeReviewsScreenDef, 'longest');
    const text = lineTextOf(messages[0]);

    expect(review.text).toHaveLength(REVIEW_TEXT_MAX_LENGTH);
    expect(messages).toHaveLength(1);
    expect(text).toContain(review.text);
    expect(text.length).toBeLessThanOrEqual(4096);
  });
});

describe('уведомления отзывов — тексты', () => {
  const ids = new UiIds(OpenSchoolUiSetDef);
  /** Текст уведомления по данным, а не по имени примера. */
  const textOf = (def: AnyNotificationDef, data: unknown) =>
    OpenSchoolBotViews.ofSet().notification(ids.notification(def)).text(data);

  const TITLE = 'JS Core — Поток 1';
  const subject = (outcome: string) =>
    textOf(SubjectInvitedNotificationDef, {
      context: 'stream_fate',
      title: TITLE,
      outcome,
    });
  const mentor = (outcome: string, name?: string) =>
    textOf(MentorInvitedNotificationDef, {
      context: 'stream_fate',
      title: TITLE,
      outcome,
      ...(name === undefined ? {} : { name }),
    });

  test('субъекту: «завершил и прошел» и «завершил и не прошел» читаются одним текстом', () => {
    expect(subject('completed_passed')).toContain(TITLE);
    expect(subject('completed_not_passed')).toBe(subject('completed_passed'));
  });

  test('ментору: «завершил и прошел» и «завершил и не прошел» читаются одним текстом', () => {
    expect(mentor('completed_passed', 'Иван Студентов')).toContain(TITLE);
    expect(mentor('completed_not_passed', 'Иван Студентов')).toBe(
      mentor('completed_passed', 'Иван Студентов'),
    );
  });

  test('ментору: «забросил» и «не начал» читаются одним текстом, отличным от «завершил»', () => {
    expect(mentor('never_started', 'Иван Студентов')).toBe(
      mentor('dropped', 'Иван Студентов'),
    );
    expect(mentor('dropped', 'Иван Студентов')).not.toBe(
      mentor('completed_passed', 'Иван Студентов'),
    );
  });

  test('ментору без имени — «студент»', () => {
    expect(mentor('never_started')).toContain(
      'Твой подопечный студент покинул обучение',
    );
    expect(mentor('never_started')).not.toContain('undefined');
  });
});

const programText = (messages: readonly ViewMessage[]) =>
  messages
    .map((message) => message.text.map((fragment) => fragment.text).join(''))
    .join('\n');

const PROGRAM_CASES: readonly [AnyScreenDef, string][] = [
  [StreamProgramScreenDef, 'mentor'],
  [StreamProgramScreenDef, 'student'],
  [StreamProgramScreenDef, 'guest'],
  [StreamProgramScreenDef, 'empty'],
  [StreamProgramScreenDef, 'longTitles'],
  [ProgramProjectScreenDef, 'mentor'],
  [ProgramProjectScreenDef, 'student'],
  [ProgramProjectScreenDef, 'missing'],
  [ProgramLessonScreenDef, 'mentor'],
  [ProgramLessonScreenDef, 'student'],
  [ProgramLessonScreenDef, 'guest'],
  [ProgramStepScreenDef, 'mentor'],
  [ProgramStepScreenDef, 'student'],
  [ProgramStepScreenDef, 'code'],
  [ProgramStepScreenDef, 'file'],
  [ProgramStepScreenDef, 'emptyBody'],
  [ProgramStepScreenDef, 'longText'],
  [ProgramStepScreenDef, 'longCode'],
  [ProgramStepScreenDef, 'longLines'],
  [ProgramStepScreenDef, 'missing'],
];

describe('программа модуля — представления', () => {
  test('каждый пример — одно сообщение', async () => {
    for (const [def, example] of PROGRAM_CASES) {
      expect(await composed(def, example)).toHaveLength(1);
    }
  });

  test('корень: заголовок жирным, проекты — действия row', async () => {
    const messages = await composed(StreamProgramScreenDef, 'mentor');

    expect(
      messages[0]?.text.find((fragment) => fragment.text.includes('📖')),
    ).toMatchObject({ styles: ['bold'] });
    expect(labelsOf(messages, 'row')).toEqual([
      '1. Введение в архитектуру',
      '2. Паттерны проектирования',
    ]);
  });

  test('шаг с кодом: один блок codeBlock, ограждений в тексте нет', async () => {
    const messages = await composed(ProgramStepScreenDef, 'code');

    expect(
      messages[0]?.text.filter((fragment) =>
        (fragment.styles as readonly string[]).includes('codeBlock'),
      ),
    ).toHaveLength(1);
    expect(programText(messages)).not.toContain('```');
  });
});

/** Показ примера с подставленными данными: границы, которых нет в примерах Def. */
const composedWith = async (
  def: AnyScreenDef,
  example: string,
  data: unknown,
): Promise<readonly ViewMessage[]> =>
  new ScreenComposer(OpenSchoolBotViews.ofSet(), TELEGRAM_CAPABILITIES).compose(
    { ...(await viewOf(def, example)), data },
    true,
  ).messages;

describe('запись на поток — представление', () => {
  const textOfExample = (def: AnyScreenDef, example: string) =>
    preview().screen(def, example);

  test('поток со словом: просит слово, остатка попыток нет', async () => {
    const text = await textOfExample(StreamEnrollScreenDef, 'openKey');

    expect(text.toLowerCase()).toContain('кодовое слово');
    expect(text).not.toContain('Осталось попыток');
    expect(text).not.toContain('Попытки исчерпаны');
  });

  test('поток без слова: слово не спрашивается', async () => {
    const text = await textOfExample(StreamEnrollScreenDef, 'openJoin');

    expect(text.toLowerCase()).not.toContain('кодовое слово');
    expect(text).not.toContain('Осталось попыток');
  });

  test.each([
    ['wrongOnce', 2],
    ['wrongTwice', 1],
  ])('%s: «Неверное слово. Осталось попыток: %d»', async (example, left) => {
    const text = await textOfExample(StreamEnrollScreenDef, example);

    expect(text).toContain(`Неверное слово. Осталось попыток: ${left}`);
  });

  test('попытки исчерпаны: причина и подсказка про кнопку возврата, остатка нет', async () => {
    const text = await textOfExample(StreamEnrollScreenDef, 'exhausted');

    expect(text).toContain('Попытки исчерпаны.');
    expect(text).toContain('Вернуться к потоку — нажмите кнопку ниже.');
    expect(text).not.toContain('Осталось попыток');
  });

  test('слово набирают сразу: у экрана со словом нет варианта «enterKey», «К потоку» есть', async () => {
    const options = optionsOf(await composed(StreamEnrollScreenDef, 'openKey'));
    const names = options.flatMap((option) =>
      'name' in option ? [option.name] : [],
    );

    expect(names).not.toContain('enterKey');
    expect(names).not.toContain('join');
    expect(options.map((option) => option.label)).toContain('К потоку');
  });

  test('поток без слова: вариант «📝 Записаться»', async () => {
    const options = optionsOf(
      await composed(StreamEnrollScreenDef, 'openJoin'),
    );

    expect(options.map((option) => option.label)).toContain('📝 Записаться');
  });
});

describe('«Вы записаны» — представление', () => {
  test('своя запись: поздравление, название, дата начала, ссылка на группу текстом, подсказка про /start', async () => {
    const text = await preview().screen(StreamEnrolledScreenDef, 'withGroup');

    expect(text).toContain('Вы успешно записаны на поток!');
    expect(text).toContain('JS Core — поток 5');
    expect(text).toContain('Обучение начнётся: 07.09.2026');
    expect(text).toContain('https://t.me/+jsCoreP5enroll');
    expect(text).toContain(
      'Теперь вы можете получить функционал по учёбе, набрав /start и перейдя по кнопке «Моя учёба»',
    );
  });

  test('группы нет — строки со ссылкой нет', async () => {
    const text = await preview().screen(
      StreamEnrolledScreenDef,
      'withoutGroup',
    );

    expect(text).toContain('Вы успешно записаны на поток!');
    expect(text).not.toContain('https://');
  });

  test('записи нет — «Запись не найдена или недоступна» без названия потока и ссылки', async () => {
    const text = await preview().screen(StreamEnrolledScreenDef, 'notEnrolled');

    expect(text).toContain('Запись не найдена или недоступна');
    expect(text).not.toContain('JS Core');
    expect(text).not.toContain('https://');
    expect(text).not.toContain('Вы успешно записаны');
  });

  test('дата начала — по зоне школы на границе суток: 22:30Z — уже 02.10.2026', async () => {
    const messages = await composedWith(StreamEnrolledScreenDef, 'withGroup', {
      enrolled: {
        title: 'JS Core — поток 5',
        startDate: Date.parse('2026-10-01T22:30:00.000Z'),
      },
    });

    expect(programText(messages)).toContain('Обучение начнётся: 02.10.2026');
  });

  test('варианты: «К потоку» и «↩️ Главное меню»', async () => {
    const labels = optionsOf(
      await composed(StreamEnrolledScreenDef, 'withGroup'),
    ).map((option) => option.label);

    expect(labels).toEqual(
      expect.arrayContaining(['К потоку', '↩️ Главное меню']),
    );
  });
});

describe('«Вы покинули учёбу» — представление', () => {
  test('прощание из хаба и варианты «К потоку», «↩️ Главное меню»', async () => {
    const text = await preview().screen(StreamLeftScreenDef, 'left');
    const labels = optionsOf(await composed(StreamLeftScreenDef, 'left')).map(
      (option) => option.label,
    );

    expect(text).toContain(
      'Ты покинул учёбу. Жаль, что не сложилось — возвращайся, когда будешь готов!',
    );
    expect(labels).toEqual(
      expect.arrayContaining(['К потоку', '↩️ Главное меню']),
    );
  });
});

describe('карточка потока — «Покинуть учёбу»', () => {
  test('у студента этого потока вариант есть, у зрителя — нет', async () => {
    const mine = optionsOf(await composed(StreamCardScreenDef, 'enrolled')).map(
      (option) => option.label,
    );
    const viewer = optionsOf(await composed(StreamCardScreenDef, 'viewer')).map(
      (option) => option.label,
    );

    expect(mine).toContain('🚪 Покинуть учёбу');
    expect(viewer).not.toContain('🚪 Покинуть учёбу');
  });
});

import { ReviewCampaignScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { CampaignProfiles } from '../shared/campaign-profiles';
import { ReviewOptions } from '../shared/review-options';
import { WINDOW_CLOSED_TEXT } from '../shared/review-texts';

/**
 * Кампания отзывов в беседе: заголовок и вводный текст по паре «роль — исход»,
 * прогресс и строки адресатов, подписанные ролью профиля. Кампании нет или
 * окно закрыто — отметка вместо данных; «↩️ Мои отзывы» — только без «Назад».
 */
export const ReviewCampaignView = ScreenPresenter.of(ReviewCampaignScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(ReviewCampaignScreenDef.label);
    const options = ReviewOptions.of(kit.options).hubWithoutBack().list();
    if (data.status === 'missing') {
      return kit.message('⚠️ Кампания не найдена.', options);
    }
    if (data.status === 'closed') {
      return kit.message(WINDOW_CLOSED_TEXT, options);
    }
    const campaign = data.campaign;
    if (campaign === undefined)
      return kit.message(ReviewCampaignScreenDef.label);
    const profile = CampaignProfiles.of(campaign.context);
    const text = profile.listHeader(new TextBuilder(), campaign.title);
    profile
      .listIntro(
        text.paragraph(),
        campaign.myRole,
        campaign.subjectOutcome,
        campaign.subjectName,
      )
      .paragraph()
      .bold('📊 Прогресс:')
      .line()
      .text('• ')
      .bold('Написано отзывов:')
      .text(` ${campaign.done} из ${campaign.total}`)
      .line()
      .text('• ')
      .bold('Осталось времени:')
      .text(` ${campaign.daysLeft} дн.`)
      .paragraph()
      .text('О ком расскажешь?');
    const rows = options.map((option) => {
      if (option.kind !== 'row' || option.name !== 'open') return option;
      const item = campaign.recipients.find(
        (recipient) => recipient.userId === option.value,
      );
      if (item === undefined) return option;
      const role = profile.recipientLabel(item.role, campaign.myRole);
      const who = item.name === undefined ? role : `${role} — ${item.name}`;
      return { ...option, label: `${item.hasMyReview ? '✅ ' : ''}${who}` };
    });
    return kit.message(text.build(), rows);
  },
});

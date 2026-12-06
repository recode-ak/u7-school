import {
  GROUP_INVITE_TEXTS,
  STREAM_NEXT_TEXTS,
  StreamNextChosenScreenDef,
} from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';
import { NextChoiceTexts } from './next-choice-texts';

/**
 * Итог выбора «Что дальше?» в беседе: «✅ Выбор записан», поток, «Твой выбор»
 * и «Что дальше» — то же последствие, что под кнопкой на «Что дальше?». После
 * «дальше» и «повторить» — что за кнопка «👥 Войти в группу», строка про
 * заявку и кнопка-ссылка. Без выбора — поток и «выбор не найден». «Назад»
 * вид гасит: он вёл бы в уже сделанный выбор (`docs/ux.md` § 2), передумать
 * можно с карточки потока — «📋 К потоку» остаётся.
 */
export const StreamNextChosenView = ScreenPresenter.of(
  StreamNextChosenScreenDef,
  {
    render: ({ data }, kit) => {
      const options = kit.options.filter((option) => option.kind !== 'back');
      if (data === undefined) {
        return kit.message(StreamNextChosenScreenDef.label, options);
      }
      const choice = data.choice;
      // Без выбора заголовок «записан» не ставится: записанного нет.
      const text = (
        choice === undefined
          ? new TextBuilder()
          : new TextBuilder().bold(StreamNextChosenScreenDef.label).line()
      )
        .bold('Поток:')
        .text(` «${data.streamTitle}»`);
      if (choice === undefined) {
        return kit.message(
          text.line().text(STREAM_NEXT_TEXTS.noChoice).build(),
          options,
        );
      }
      text
        .line()
        .bold('Твой выбор:')
        .text(` «${STREAM_NEXT_TEXTS.preference[choice.preference]}»`)
        .paragraph()
        .bold('Что дальше:')
        .text(` ${NextChoiceTexts.of(choice).consequence(choice.preference)}`);
      const url = choice.groupInviteUrl;
      if (url === undefined) return kit.message(text.build(), options);
      text
        .paragraph()
        .bold(GROUP_INVITE_TEXTS.button)
        .text(` — ${STREAM_NEXT_TEXTS.groupAbout}`)
        .line()
        .text(GROUP_INVITE_TEXTS.note);
      return kit.message(text.build(), options, [
        kit.link(GROUP_INVITE_TEXTS.button, url),
      ]);
    },
  },
);

import { HomeMenuScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

const GREETING = 'Здесь — школа, курсы и учёба. Выбери раздел.';

/** Подпись двери из Def: имя действия вида известно манифесту. */
const labelOf = (name: string): string => {
  const actions: Readonly<Record<string, { readonly label: string }>> =
    HomeMenuScreenDef.actions;
  return actions[name]?.label ?? name;
};

/**
 * «Главное меню» в беседе: приветствие (с именем или без), строка «что
 * здесь» и — при открытой справке — блок «Что здесь есть:» по дверям вида
 * (подпись из Def, подсказка из вида). Кнопки — действия и «Помощь» по
 * умолчанию.
 */
export const HomeMenuView = ScreenPresenter.of(HomeMenuScreenDef, {
  render: ({ data, state, actions }, kit) => {
    if (data === undefined) return kit.message(HomeMenuScreenDef.label);
    const text = new TextBuilder()
      .bold(data.name === '' ? '👋 Привет!' : `👋 Привет, ${data.name}!`)
      .paragraph()
      .text(GREETING);
    if (state?.help === true) {
      text.paragraph().text('Что здесь есть:');
      for (const action of actions) {
        text
          .line()
          .text(
            action.hint === undefined
              ? labelOf(action.name)
              : `${labelOf(action.name)} — ${action.hint}`,
          );
      }
    }
    return kit.message(text.build());
  },
});

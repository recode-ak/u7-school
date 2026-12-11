import { HomeMenuScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

const GREETING = 'Здесь — школа, курсы и учёба. Выбери раздел.';

/** Просьба вписать имя: имя временное, дверь «👤 Профиль» — в меню. */
const NAME_MISSING = 'Имя не указано — открой «👤 Профиль» и впиши своё.';

/**
 * Блок справки: слова беседы мессенджера (команды, «След.», «❌ Отмена»),
 * поэтому он в виде канала, а не в Def.
 */
const HELP_TITLE = 'Как со мной работать:';
const HELP_LINES = [
  '• Кнопки под сообщением ведут по разделам, «🏠 Меню» вернёт сюда.',
  '• Прошу ввести — отвечай сообщением; «След.» — дальше, «❌ Отмена» или /cancel — прервать. Уйдёшь посреди ввода — потом предложу продолжить.',
  '• Уведомления приходят сами, кнопка в них открывает нужный экран.',
  '• /start — это меню, /link — ссылка на экран, где ты сейчас.',
  '• Кнопки старых сообщений тоже работают — ведут к ближайшему разделу.',
] as const;

/**
 * «Главное меню» в беседе: приветствие (с именем или без), строка «что
 * здесь», при временном имени — просьба вписать его и — при открытой
 * справке — блок «Как со мной работать:» о беседе.
 * Двери — кнопками под сообщением: подписей и подсказок в блоке нет. Число
 * дел — в подписи кнопки: «📋 Мои задачи (N)».
 */
export const HomeMenuView = ScreenPresenter.of(HomeMenuScreenDef, {
  render: ({ data, state }, kit) => {
    if (data === undefined) return kit.message(HomeMenuScreenDef.label);
    const text = new TextBuilder()
      .bold(data.name === '' ? '👋 Привет!' : `👋 Привет, ${data.name}!`)
      .paragraph()
      .text(GREETING);
    if (data.nameMissing) text.paragraph().text(NAME_MISSING);
    if (state?.help === true) {
      text.paragraph().text(HELP_TITLE);
      for (const line of HELP_LINES) text.line().text(line);
    }
    const options = kit.options.map((option) =>
      option.kind === 'action' &&
      option.name === 'tasks' &&
      data.tasksCount !== undefined
        ? { ...option, label: `${option.label} (${data.tasksCount})` }
        : option,
    );
    return kit.message(text.build(), options);
  },
});

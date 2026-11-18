import { SchoolInfoScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Сведения о школе в беседе: адрес, телефон и сайт, если есть. Вариант
 * `back` убран: возврат — действие «⬅️ Назад в школу», второго «Назад»
 * нет.
 */
export const SchoolInfoView = ScreenPresenter.of(SchoolInfoScreenDef, {
  render: ({ data }, kit) => {
    const options = kit.options.filter((option) => option.kind !== 'back');
    if (data === undefined) {
      return kit.message(SchoolInfoScreenDef.label, options);
    }
    const text = new TextBuilder()
      .bold(`🏫 ${data.name}`)
      .paragraph()
      .text(data.description)
      .paragraph()
      .bold('📍 Адрес:')
      .text(` ${data.address}`)
      .paragraph()
      .bold('📞 Телефон:')
      .text(` ${data.phone}`);
    if (data.site !== undefined) {
      text.paragraph().bold('🌐 Сайт:').text(` ${data.site}`);
    }
    return kit.message(text.build(), options);
  },
});

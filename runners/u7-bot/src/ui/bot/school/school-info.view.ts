import { SchoolInfoScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/**
 * Сведения о школе в беседе: адрес, телефон и сайт, если есть. Возврат в
 * хаб — автокнопка «Назад» беседы (D-UI-108).
 */
export const SchoolInfoView = ScreenPresenter.of(SchoolInfoScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) {
      return kit.message(SchoolInfoScreenDef.label);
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
    return kit.message(text.build());
  },
});

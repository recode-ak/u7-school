import { ProfileSettingsScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Строка зоны, когда своя не задана. */
const ZONE_UNSET = 'не задан — время показываю по зоне школы';

/**
 * «Настройки» в беседе: заголовок и строка часового пояса — город зоны из
 * данных или «не задан» (время по зоне школы). Выбор и сброс — кнопками.
 */
export const ProfileSettingsView = ScreenPresenter.of(
  ProfileSettingsScreenDef,
  {
    render: ({ data }, kit) => {
      if (data === undefined)
        return kit.message(ProfileSettingsScreenDef.label);
      const text = new TextBuilder()
        .bold(ProfileSettingsScreenDef.label)
        .paragraph()
        .bold('🕐 Часовой пояс:')
        .text(` ${data.zoneLabel ?? ZONE_UNSET}`);
      return kit.message(text.build());
    },
  },
);

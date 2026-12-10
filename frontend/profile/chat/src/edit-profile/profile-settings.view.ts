import { ProfileSettingsScreenDef } from '@u7-scl/ui';
import type { DataOf } from 'dmg-ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

type Data = DataOf<typeof ProfileSettingsScreenDef>;

/** Строка зоны, когда своя не задана. */
const ZONE_UNSET = 'не задан — время показываю по зоне школы';

/** Зона словами: город, в скобках код и смещение; повтор названия опущен. */
const zoneOf = (data: Data): string => {
  const { timeZone, zoneLabel, zoneOffset } = data;
  if (zoneLabel === undefined) return ZONE_UNSET;
  const details = [timeZone, zoneOffset].filter(
    (part) => part !== undefined && part !== zoneLabel,
  );
  return details.length === 0
    ? zoneLabel
    : `${zoneLabel} (${details.join(', ')})`;
};

/**
 * «Настройки» в беседе: заголовок и строка часового пояса — город, код зоны и
 * смещение от UTC сейчас, или «не задан» (время по зоне школы). Выбор, своя
 * зона и сброс — кнопками.
 *
 * @see ./profile-settings.view.test.ts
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
        .text(` ${zoneOf(data)}`);
      return kit.message(text.build());
    },
  },
);

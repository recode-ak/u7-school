/**
 * Часовые пояса формы «Настройки»: канонические имена IANA и города для
 * человека. Первым — Уральск, зона школы; дальше Казахстан, соседи и города,
 * куда уезжают; UTC — общий знаменатель. Вне списка зону не задать.
 */
export const TIME_ZONE_DATA = [
  { value: 'Asia/Oral', label: 'Уральск' },
  { value: 'Asia/Aqtau', label: 'Актау' },
  { value: 'Asia/Almaty', label: 'Астана, Алматы' },
  { value: 'Europe/Moscow', label: 'Москва' },
  { value: 'Asia/Yekaterinburg', label: 'Екатеринбург' },
  { value: 'Asia/Tashkent', label: 'Ташкент' },
  { value: 'Asia/Bishkek', label: 'Бишкек' },
  { value: 'Europe/Kyiv', label: 'Киев' },
  { value: 'Europe/Berlin', label: 'Берлин' },
  { value: 'UTC', label: 'UTC' },
] as const;

/** Значения списка зон — для схемы поля формы. */
export const TIME_ZONES = TIME_ZONE_DATA.map((zone) => zone.value);

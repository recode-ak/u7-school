import { expect, test } from 'bun:test';
import { linesOf } from '../profile-view.test-kit';
import { ProfileSettingsView } from './profile-settings.view';

// «Настройки» в беседе: строка часового пояса — город, код зоны и смещение;
// повтор не показан (своя зона — имя и есть код, у UTC и смещение то же).

const zoneLine = (data: object) => linesOf(ProfileSettingsView, data)[1];

test.each([
  [
    'город из списка — город, код и смещение',
    { timeZone: 'Asia/Oral', zoneLabel: 'Уральск', zoneOffset: 'UTC+5' },
    '🕐 Часовой пояс: Уральск (Asia/Oral, UTC+5)',
  ],
  [
    'своя зона — код и смещение',
    { timeZone: 'Asia/Dubai', zoneLabel: 'Asia/Dubai', zoneOffset: 'UTC+4' },
    '🕐 Часовой пояс: Asia/Dubai (UTC+4)',
  ],
  [
    'UTC — одно слово',
    { timeZone: 'UTC', zoneLabel: 'UTC', zoneOffset: 'UTC' },
    '🕐 Часовой пояс: UTC',
  ],
  [
    'не задан — время по зоне школы',
    {},
    '🕐 Часовой пояс: не задан — время показываю по зоне школы',
  ],
])('%s', (_name, data, line) => {
  expect(zoneLine(data)).toBe(line);
});

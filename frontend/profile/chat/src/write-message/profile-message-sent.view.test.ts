import { describe, expect, test } from 'bun:test';
import { action, messageOf } from '../profile-view.test-kit';
import { ProfileMessageSentView } from './profile-message-sent.view';

// Подтверждение отправки: «Назад» вид гасит — автокнопка вела бы в форму уже
// отправленного сообщения. Кнопка «Профиль» остаётся; тексты — снимки примеров.

const PERSON = {
  uuid: 'c0a1b2c3-1111-4a5b-8c6d-7e8f90a1b301',
  name: 'Марина Иванова',
};

describe('подтверждение отправки в беседе — кнопки', () => {
  test('«Назад» не показывается, «Профиль» остаётся', () => {
    const message = messageOf(ProfileMessageSentView, { person: PERSON }, [
      action('profile'),
      { kind: 'back', label: 'Назад' },
    ]);

    expect(message.options.map((option) => option.kind)).toEqual(['action']);
    expect(message.options).toContainEqual(action('profile'));
  });
});

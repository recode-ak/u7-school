import { clockOffset } from './clock-offset';

/**
 * Текущий момент времени — единственная точка чтения системных часов
 * в продакшн-коде. Любой код, которому нужно «сейчас», обязан брать его
 * отсюда: это позволяет тестам замораживать время (`spyOn(Shared, 'now')`)
 * без правки прод-кода, а тестовому миру — переводить часы (`clockOffset`).
 */
export function now(): Date {
  return new Date(Date.now() + clockOffset.ms);
}

import { describe, expect, it } from 'bun:test';
import { DurationSample } from './duration-sample';

describe('DurationSample.median', () => {
  it('пустая выборка — undefined', () => {
    expect(new DurationSample([]).median()).toBeUndefined();
  });

  it('один элемент — он сам', () => {
    expect(new DurationSample([7]).median()).toBe(7);
  });

  it('нечётное число — центральный элемент', () => {
    expect(new DurationSample([5, 1, 3]).median()).toBe(3);
  });

  it('чётное число — среднее двух центральных, в том числе дробное', () => {
    expect(new DurationSample([1, 5]).median()).toBe(3);
    expect(new DurationSample([1, 2, 3, 10]).median()).toBe(2.5);
  });

  it('порядок входа не важен, входной массив не меняется', () => {
    const values = [30, 10, 20, 50, 40];
    expect(new DurationSample(values).median()).toBe(30);
    expect(values).toEqual([30, 10, 20, 50, 40]);
  });
});

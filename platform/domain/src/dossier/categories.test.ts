import { describe, expect, test } from 'bun:test';
import * as v from 'valibot';
import { SkillMappingSchema } from './categories';

describe('SkillMapping', () => {
  test('подкатегория другой категории — ошибка', () => {
    const mapping = {
      category: 'professional_skills',
      subcategory: 'communication',
      weight: 1.0,
    };
    expect(() => v.parse(SkillMappingSchema, mapping)).toThrow();
  });
});

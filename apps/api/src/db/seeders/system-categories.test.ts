import { describe, expect, it } from 'vitest';
import { SYSTEM_CATEGORIES } from '@/db/seeds/system/categories';
import { STAGING_CATEGORIES } from '@/db/seeds/staging/categories';
import { TEST_CATEGORIES } from '@/db/seeds/test/categories';
import { assertUniqueTopLevelNames } from './system-categories';

describe('assertUniqueTopLevelNames', () => {
  it('rejects seed data where two top-level categories share a name', () => {
    expect(() =>
      assertUniqueTopLevelNames([{ name: 'Gifts' }, { name: 'Gifts' }])
    ).toThrow('"Gifts"');
  });

  it.each([
    ['system', SYSTEM_CATEGORIES],
    ['staging', STAGING_CATEGORIES],
    ['test', TEST_CATEGORIES],
  ])('accepts the %s seed data', (_env, data) => {
    expect(() => assertUniqueTopLevelNames(data)).not.toThrow();
  });
});

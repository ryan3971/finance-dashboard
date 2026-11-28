import { describe, expect, it } from 'vitest';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { categories } from '@/db/schema';
import { createApp } from '@/app';
import { registerUser } from '@/testing/test-helpers';
import { seedUserCategories } from './user-categories';

// Thrown to roll the transaction back, so the system rows below never leak to
// parallel test files (system categories are shared across workers).
class Rollback extends Error {}

const app = createApp();

describe('seedUserCategories', () => {
  it('attaches each subcategory to the copy of its own parent when system top-level names repeat', async () => {
    const { user } = await registerUser(app);
    let parentNames: Record<string, string | undefined> = {};

    await db
      .transaction(async (tx) => {
        const [first, second] = await tx
          .insert(categories)
          .values([
            { userId: null, name: 'I3 Dup', isIncome: false, parentId: null },
            { userId: null, name: 'I3 Dup', isIncome: true, parentId: null },
          ])
          .returning({ id: categories.id });
        if (!first || !second) throw new Error('system insert returned no rows');
        await tx.insert(categories).values([
          { userId: null, name: 'I3 Sub A', isIncome: false, parentId: first.id },
          { userId: null, name: 'I3 Sub B', isIncome: true, parentId: second.id },
        ]);

        await seedUserCategories(user.id, tx);

        const copies = await tx
          .select({
            name: categories.name,
            parentId: categories.parentId,
            id: categories.id,
            isIncome: categories.isIncome,
          })
          .from(categories)
          .where(
            and(
              eq(categories.userId, user.id),
              inArray(categories.name, ['I3 Dup', 'I3 Sub A', 'I3 Sub B'])
            )
          );
        const byId = new Map(copies.map((c) => [c.id, c]));
        const parentOf = (name: string) => {
          const sub = copies.find((c) => c.name === name);
          const parent = sub?.parentId ? byId.get(sub.parentId) : undefined;
          return parent ? `${parent.name}/${String(parent.isIncome)}` : undefined;
        };
        parentNames = { a: parentOf('I3 Sub A'), b: parentOf('I3 Sub B') };
        throw new Rollback();
      })
      .catch((err: unknown) => {
        if (!(err instanceof Rollback)) throw err;
      });

    // Sub A's source parent is the expense "I3 Dup", Sub B's the income one.
    expect(parentNames).toEqual({ a: 'I3 Dup/false', b: 'I3 Dup/true' });
  });
});

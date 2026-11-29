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

interface Parent {
  name: string;
  isIncome: boolean;
}

const app = createApp();

describe('seedUserCategories', () => {
  it('attaches each subcategory to the copy of its own parent when system top-level names repeat', async () => {
    const { user } = await registerUser(app);
    let parents: Record<string, Parent | undefined> = {};

    await db
      .transaction(async (tx) => {
        const [first, second] = await tx
          .insert(categories)
          .values([
            { userId: null, name: 'Shared Name', isIncome: false, parentId: null },
            { userId: null, name: 'Shared Name', isIncome: true, parentId: null },
          ])
          .returning({ id: categories.id });
        if (!first || !second) throw new Error('system insert returned no rows');
        await tx.insert(categories).values([
          { userId: null, name: 'Expense Child', isIncome: false, parentId: first.id },
          { userId: null, name: 'Income Child', isIncome: true, parentId: second.id },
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
              inArray(categories.name, ['Shared Name', 'Expense Child', 'Income Child'])
            )
          );
        const byId = new Map(copies.map((c) => [c.id, c]));
        const parentOf = (name: string) => {
          const sub = copies.find((c) => c.name === name);
          const parent = sub?.parentId ? byId.get(sub.parentId) : undefined;
          return parent
            ? { name: parent.name, isIncome: parent.isIncome }
            : undefined;
        };
        parents = {
          expense: parentOf('Expense Child'),
          income: parentOf('Income Child'),
        };
        throw new Rollback();
      })
      .catch((err: unknown) => {
        if (!(err instanceof Rollback)) throw err;
      });

    // Each child's source parent is the "Shared Name" row of its own type.
    expect(parents).toEqual({
      expense: { name: 'Shared Name', isIncome: false },
      income: { name: 'Shared Name', isIncome: true },
    });
  });
});

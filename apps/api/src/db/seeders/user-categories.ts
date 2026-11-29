import { isNull } from 'drizzle-orm';
import { categories } from '@/db/schema';
import type { db as defaultDb, DbTransaction } from '@/db';
import { assertDefined } from '@/lib/assert';

/**
 * Copy the system category tree (userId = null) to a specific user.
 * Call this within the registration transaction so a failed seed rolls back
 * the user insert as well.
 */
export async function seedUserCategories(
  userId: string,
  tx: typeof defaultDb | DbTransaction
): Promise<void> {
  const systemCategories = await tx
    .select({
      id: categories.id,
      name: categories.name,
      isIncome: categories.isIncome,
      icon: categories.icon,
      parentId: categories.parentId,
    })
    .from(categories)
    .where(isNull(categories.userId));

  const topLevel = systemCategories.filter((c) => c.parentId === null);
  const subs = systemCategories.filter(
    (c): c is typeof c & { parentId: string } => c.parentId !== null
  );

  // System id → the user's copy. One insert per top-level row pairs each copy
  // with its source by id; matching a multi-row RETURNING by name attaches
  // subcategories to the wrong copy when two system top-level categories share
  // a name.
  const idMap = new Map<string, string>();
  for (const c of topLevel) {
    const [row] = await tx
      .insert(categories)
      .values({
        userId,
        name: c.name,
        isIncome: c.isIncome,
        icon: c.icon,
        parentId: null,
      })
      .returning({ id: categories.id });
    assertDefined(row, `Expected insert for category "${c.name}"`);
    idMap.set(c.id, row.id);
  }

  const subRows: (typeof categories.$inferInsert)[] = [];
  for (const c of subs) {
    const parentId = idMap.get(c.parentId);
    // Falling back to the system id would attach the user's subcategory to a
    // system parent. Throwing rolls back the caller's transaction.
    assertDefined(
      parentId,
      `System subcategory "${c.name}" has no top-level parent to copy under`
    );
    subRows.push({
      userId,
      name: c.name,
      isIncome: c.isIncome,
      icon: c.icon,
      parentId,
    });
  }

  if (subRows.length > 0) {
    await tx.insert(categories).values(subRows);
  }
}

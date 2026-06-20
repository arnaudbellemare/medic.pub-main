import { timestamps } from '../utils/timestamps';
import { user } from './auth';
import { profile } from './profile';
import { index, pgEnum, pgTable } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const stockItemCategoryEnum = pgEnum('stock_item_category', [
  'PHARMACY',
  'CONSUMABLE',
  'STERILIZATION',
  'LAB',
  'RADIOLOGY',
  'GENERAL'
]);

export const stockMovementTypeEnum = pgEnum('stock_movement_type', [
  'RECEIVE',
  'DISPENSE',
  'ADJUST',
  'TRANSFER',
  'EXPIRE',
  'RESERVE'
]);

export const stockItem = pgTable(
  'stock_item',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    name: t.varchar().notNull(),
    sku: t.varchar(),
    category: stockItemCategoryEnum().notNull().default('GENERAL'),
    location: t.varchar().notNull().default('Main storage'),
    quantityOnHand: t.integer().notNull().default(0),
    reorderPoint: t.integer().notNull().default(0),
    unit: t.varchar().notNull().default('unit'),
    expiryDate: t.timestamp({ mode: 'string' }),
    supplier: t.varchar(),
    notes: t.text().notNull().default(''),
    ...timestamps
  }),
  (table) => [
    index('stock_item_profile_category_idx').on(table.profileId, table.category),
    index('stock_item_profile_location_idx').on(table.profileId, table.location),
    index('stock_item_profile_expiry_idx').on(table.profileId, table.expiryDate)
  ]
);

export const stockMovement = pgTable(
  'stock_movement',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    itemId: t
      .uuid()
      .notNull()
      .references(() => stockItem.id, { onDelete: 'cascade' }),
    performedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    type: stockMovementTypeEnum().notNull().default('ADJUST'),
    quantity: t.integer().notNull(),
    reason: t.text().notNull().default(''),
    reference: t.varchar(),
    occurredAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    ...timestamps
  }),
  (table) => [
    index('stock_movement_profile_item_idx').on(table.profileId, table.itemId),
    index('stock_movement_profile_occurred_idx').on(table.profileId, table.occurredAt)
  ]
);

export const selectStockItemSchema = createSelectSchema(stockItem);
export const insertStockItemSchema = createInsertSchema(stockItem);
export const updateStockItemSchema = createInsertSchema(stockItem).partial().extend({
  id: z.string().uuid()
});

export const selectStockMovementSchema = createSelectSchema(stockMovement);
export const insertStockMovementSchema = createInsertSchema(stockMovement);
export const updateStockMovementSchema = createInsertSchema(stockMovement).partial().extend({
  id: z.string().uuid()
});

export type StockItem = typeof stockItem.$inferSelect;
export type StockItemInsert = typeof stockItem.$inferInsert;
export type StockMovement = typeof stockMovement.$inferSelect;
export type StockMovementInsert = typeof stockMovement.$inferInsert;

import { emitClinicalOperationsEvent } from '../lib/clinical-operations';
import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { paginationFields, paginationInputSchema } from '../lib/pagination';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import {
  and,
  db,
  eq,
  gte,
  insertStockItemSchema,
  insertStockMovementSchema,
  sql,
  stockItem,
  stockMovement,
  updateStockItemSchema
} from '@repo/database';
import { z } from 'zod';

const stockWriteRoles = new Set(['ADMIN', 'STOCK_MANAGER', 'TECHNICIAN']);
const stockReadRoles = new Set(['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN']);

const ensureCanReadStock = (context: { member: { clinicRole: string } }) => {
  if (!stockReadRoles.has(context.member.clinicRole)) {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get stock records' });
  }
};

const ensureCanWriteStock = (context: { member: { clinicRole: string } }) => {
  if (!stockWriteRoles.has(context.member.clinicRole)) {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to manage stock records' });
  }
};

const movementDelta = (type: string, quantity: number) => {
  const normalizedQuantity = Math.abs(quantity);

  if (type === 'RECEIVE') {
    return normalizedQuantity;
  }

  if (type === 'DISPENSE' || type === 'EXPIRE' || type === 'RESERVE' || type === 'TRANSFER') {
    return -normalizedQuantity;
  }

  return quantity;
};

const createItem = o
  .use(profileMiddleware)
  .input(insertStockItemSchema.omit({ id: true, profileId: true }))
  .handler(async ({ input, context }) => {
    ensureCanWriteStock(context);

    const [newItem] = await db
      .insert(stockItem)
      .values({
        ...input,
        profileId: context.profile.id
      })
      .returning();

    if (!newItem) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create stock item' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newItem.id,
      changes: input
    });

    return newItem;
  });

const updateItem = o
  .use(profileMiddleware)
  .input(updateStockItemSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteStock(context);

    const { id, profileId: _profileId, ...updates } = input;
    void _profileId;

    const [updatedItem] = await db
      .update(stockItem)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(stockItem.id, id), eq(stockItem.profileId, context.profile.id)))
      .returning();

    if (!updatedItem) {
      throw new ORPCError('NOT_FOUND', { message: 'Stock item not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: id,
      changes: updates
    });

    return updatedItem;
  });

const destroyItem = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string().uuid() }))
  .handler(async ({ input, context }) => {
    ensureCanWriteStock(context);

    const [deletedItem] = await db
      .delete(stockItem)
      .where(and(eq(stockItem.id, input.id), eq(stockItem.profileId, context.profile.id)))
      .returning();

    if (!deletedItem) {
      throw new ORPCError('NOT_FOUND', { message: 'Stock item not found' });
    }

    await trackAccess({
      context,
      action: 'DELETE',
      resourceType: 'OTHER',
      resourceId: input.id
    });

    return { success: true };
  });

const getItems = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanReadStock(context);

    const { limit, offset } = paginationFields(input);
    return await db.query.stockItem.findMany({
      where: eq(stockItem.profileId, context.profile.id),
      orderBy: (fields, { asc }) => asc(fields.name),
      limit,
      offset
    });
  });

const createMovement = o
  .use(profileMiddleware)
  .input(insertStockMovementSchema.omit({ id: true, profileId: true, performedBy: true }))
  .handler(async ({ input, context }) => {
    ensureCanWriteStock(context);

    return await db.transaction(async (tx) => {
      const foundItem = await tx.query.stockItem.findFirst({
        where: and(eq(stockItem.id, input.itemId), eq(stockItem.profileId, context.profile.id))
      });

      if (!foundItem) {
        throw new ORPCError('NOT_FOUND', { message: 'Stock item not found' });
      }

      const delta = movementDelta(input.type ?? 'ADJUST', input.quantity);
      const updateFilters = [eq(stockItem.id, input.itemId), eq(stockItem.profileId, context.profile.id)];

      if (delta < 0) {
        updateFilters.push(gte(stockItem.quantityOnHand, Math.abs(delta)));
      }

      const [updatedItem] = await tx
        .update(stockItem)
        .set({
          quantityOnHand: sql`${stockItem.quantityOnHand} + ${delta}`,
          updatedAt: new Date().toISOString()
        })
        .where(and(...updateFilters))
        .returning();

      if (!updatedItem) {
        throw new ORPCError('BAD_REQUEST', { message: 'Stock movement would make quantity negative' });
      }

      const nextQuantity = updatedItem.quantityOnHand;

      const [newMovement] = await tx
        .insert(stockMovement)
        .values({
          ...input,
          quantity: Math.abs(input.quantity),
          profileId: context.profile.id,
          performedBy: context.session?.user.id
        })
        .returning();

      if (!newMovement) {
        throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create stock movement' });
      }

      await trackAccess({
        context,
        action: 'CREATE',
        resourceType: 'OTHER',
        resourceId: newMovement.id,
        changes: {
          ...input,
          delta,
          nextQuantity
        }
      });

      await emitClinicalOperationsEvent({
        context,
          type: input.type === 'DISPENSE' ? 'STOCK_DISPENSED' : nextQuantity <= updatedItem.reorderPoint ? 'STOCK_LOW' : 'OTHER',
        aggregateType: 'stockMovement',
        aggregateId: newMovement.id,
        idempotencyKey: `stock-movement:${newMovement.id}`,
        payload: {
          itemId: foundItem.id,
          itemName: foundItem.name,
          movementType: input.type,
          quantity: Math.abs(input.quantity),
          delta,
          nextQuantity,
          reorderPoint: updatedItem.reorderPoint
        },
        reviewItem:
          nextQuantity <= updatedItem.reorderPoint
            ? {
                kind: 'STOCK_ALERT',
                status: 'OPEN',
                priority: 'HIGH',
                title: `${foundItem.name} needs reorder`,
                summary: `${nextQuantity} ${foundItem.unit} remaining at ${foundItem.location}.`,
                sourceType: 'STOCK_MOVEMENT',
                sourceId: newMovement.id,
                sourceLabel: foundItem.sku || foundItem.name,
                assignedRole: 'STOCK_MANAGER',
                metadata: {
                  itemId: foundItem.id,
                  nextQuantity,
                  reorderPoint: updatedItem.reorderPoint
                }
              }
            : undefined,
        timeline:
          input.type === 'DISPENSE'
            ? {
                kind: 'STOCK_DISPENSED',
                title: `${foundItem.name} dispensed`,
                summary: `${Math.abs(input.quantity)} ${foundItem.unit} dispensed from ${foundItem.location}.`,
                sourceLabel: foundItem.sku || foundItem.name,
                decisionTitle: 'Stock dispensed',
                decision: input.reason || 'Clinical stock movement recorded.',
                rationale: input.reference ?? undefined
              }
            : undefined
      });

      return newMovement;
    });
  });

const getMovements = o
  .use(profileMiddleware)
  .input(
    z
      .object({
        itemId: z.string().uuid().optional(),
        limit: z.number().int().min(1).max(100).default(50),
        offset: z.number().int().min(0).default(0)
      })
      .optional()
  )
  .handler(async ({ input, context }) => {
    ensureCanReadStock(context);

    const { limit, offset } = paginationFields(input);
    return await db.query.stockMovement.findMany({
      where(fields, operators) {
        const profileFilter = operators.eq(fields.profileId, context.profile.id);
        if (!input?.itemId) {
          return profileFilter;
        }
        return operators.and(profileFilter, operators.eq(fields.itemId, input.itemId));
      },
      orderBy: (fields, { desc }) => desc(fields.occurredAt),
      limit,
      offset
    });
  });

export const stockRouter = {
  createItem,
  updateItem,
  destroyItem,
  getItems,
  createMovement,
  getMovements
};

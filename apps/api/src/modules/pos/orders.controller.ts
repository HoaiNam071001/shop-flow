import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  PERMISSIONS,
  createOrderSchema,
  orderListQuerySchema,
  updateOrderSchema,
  type CreateOrder,
  type Order,
  type OrderListQuery,
  type UpdateOrder,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { OrdersService, type OrderPage } from './orders.service';

const uuid = new ParseUUIDPipe({ version: '7' });

/** Reads and creates orders. Branch scope is checked by the service (other branch → 404). */
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @RequirePermission(PERMISSIONS.ORDER_CREATE)
  list(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(orderListQuerySchema)) query: OrderListQuery,
  ): Promise<OrderPage> {
    return this.orders.list(auth, query);
  }

  @Post()
  @RequirePermission(PERMISSIONS.ORDER_CREATE)
  create(
    @CurrentUser() auth: AuthContext,
    @Body(new ZodValidationPipe(createOrderSchema)) input: CreateOrder,
  ): Promise<Order> {
    return this.orders.create(auth, input);
  }

  @Get(':id')
  @RequirePermission(PERMISSIONS.ORDER_CREATE)
  get(@CurrentUser() auth: AuthContext, @Param('id', uuid) id: string): Promise<Order> {
    return this.orders.get(auth, id);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.ORDER_EDIT)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateOrderSchema)) input: UpdateOrder,
  ): Promise<Order> {
    return this.orders.update(auth, id, input);
  }
}

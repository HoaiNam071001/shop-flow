import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  PERMISSIONS,
  addOrderItemSchema,
  cancelOrderSchema,
  changeOrderStatusSchema,
  removeOrderItemQuerySchema,
  sendOrderSchema,
  updateOrderItemSchema,
  type AddOrderItem,
  type CancelOrder,
  type ChangeOrderStatus,
  type Order,
  type UpdateOrderItem,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { OrderFlowService } from './order-flow.service';
import { OrderItemsService } from './order-items.service';

const uuid = new ParseUUIDPipe({ version: '7' });

/**
 * Commands on one order. Each takes the order `version` the client saw and answers the whole
 * order. Status and cancel need a permission that depends on the current status, so the service
 * checks it (missing it → 404, like any order outside the caller's branches).
 */
@Controller('orders/:id')
export class OrderActionsController {
  constructor(
    private readonly items: OrderItemsService,
    private readonly flow: OrderFlowService,
  ) {}

  @Post('items')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(PERMISSIONS.ORDER_CREATE)
  addItem(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(addOrderItemSchema)) input: AddOrderItem,
  ): Promise<Order> {
    return this.items.add(auth, id, input);
  }

  @Patch('items/:itemId')
  @RequirePermission(PERMISSIONS.ORDER_EDIT)
  updateItem(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Param('itemId', uuid) itemId: string,
    @Body(new ZodValidationPipe(updateOrderItemSchema)) input: UpdateOrderItem,
  ): Promise<Order> {
    return this.items.update(auth, id, itemId, input);
  }

  @Delete('items/:itemId')
  @RequirePermission(PERMISSIONS.ORDER_EDIT)
  removeItem(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Param('itemId', uuid) itemId: string,
    @Query(new ZodValidationPipe(removeOrderItemQuerySchema)) query: { version: number },
  ): Promise<Order> {
    return this.items.remove(auth, id, itemId, query.version);
  }

  @Post('send')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(PERMISSIONS.ORDER_SEND)
  send(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(sendOrderSchema)) input: { version: number },
  ): Promise<Order> {
    return this.flow.send(auth, id, input.version);
  }

  @Post('status')
  @HttpCode(HttpStatus.OK)
  changeStatus(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(changeOrderStatusSchema)) input: ChangeOrderStatus,
  ): Promise<Order> {
    return this.flow.changeStatus(auth, id, input);
  }

  @Post('cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(cancelOrderSchema)) input: CancelOrder,
  ): Promise<Order> {
    return this.flow.cancel(auth, id, input);
  }
}

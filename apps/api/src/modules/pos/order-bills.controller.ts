import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import {
  PERMISSIONS,
  mergeOrderSchema,
  splitOrderSchema,
  transferOrderSchema,
  type MergeOrder,
  type Order,
  type SplitOrder,
  type SplitResult,
  type TransferOrder,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { OrderBillsService } from './order-bills.service';

const uuid = new ParseUUIDPipe({ version: '7' });

/** Table transfer, merge and split (docs/16-pos.md). */
@Controller('orders/:id')
export class OrderBillsController {
  constructor(private readonly bills: OrderBillsService) {}

  @Post('transfer')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(PERMISSIONS.ORDER_EDIT)
  transfer(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(transferOrderSchema)) input: TransferOrder,
  ): Promise<Order> {
    return this.bills.transfer(auth, id, input);
  }

  @Post('merge')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(PERMISSIONS.ORDER_EDIT)
  merge(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(mergeOrderSchema)) input: MergeOrder,
  ): Promise<Order> {
    return this.bills.merge(auth, id, input);
  }

  @Post('split')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(PERMISSIONS.ORDER_EDIT)
  split(
    @CurrentUser() auth: AuthContext,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(splitOrderSchema)) input: SplitOrder,
  ): Promise<SplitResult> {
    return this.bills.split(auth, id, input);
  }
}

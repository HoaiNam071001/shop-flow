import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  PERMISSIONS,
  kitchenQueueQuerySchema,
  moveKitchenItemSchema,
  type KitchenQueue,
  type KitchenQueueQuery,
  type MoveKitchenItem,
  type MovedKitchenItem,
} from '@shopflow/contracts';

import { ZodValidationPipe } from '@/common/validation/zod-validation.pipe';
import { CurrentUser, RequirePermission, type AuthContext } from '@/modules/auth';

import { KitchenService } from './kitchen.service';

const uuid = new ParseUUIDPipe({ version: '7' });

/** The kitchen screen's API (docs/17-kitchen.md). */
@Controller('kitchen')
export class KitchenController {
  constructor(private readonly kitchen: KitchenService) {}

  @Get('queue')
  @RequirePermission(PERMISSIONS.KITCHEN_VIEW)
  queue(
    @CurrentUser() auth: AuthContext,
    @Query(new ZodValidationPipe(kitchenQueueQuerySchema)) query: KitchenQueueQuery,
  ): Promise<KitchenQueue> {
    return this.kitchen.queue(auth, query);
  }

  /** `served` needs order.send, other moves kitchen.update: checked by the service. */
  @Post('items/:itemId/status')
  @HttpCode(HttpStatus.OK)
  move(
    @CurrentUser() auth: AuthContext,
    @Param('itemId', uuid) itemId: string,
    @Body(new ZodValidationPipe(moveKitchenItemSchema)) input: MoveKitchenItem,
  ): Promise<MovedKitchenItem> {
    return this.kitchen.move(auth, itemId, input);
  }
}

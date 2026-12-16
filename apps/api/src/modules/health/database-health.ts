import { Injectable, Logger } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';

/** Port for the readiness check, so the health module does not depend on Prisma directly. */
export abstract class DatabaseHealth {
  abstract isUp(): Promise<boolean>;
}

@Injectable()
export class PrismaDatabaseHealth extends DatabaseHealth {
  private readonly logger = new Logger(PrismaDatabaseHealth.name);

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async isUp(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      this.logger.warn({ err: error }, 'Database readiness check failed');
      return false;
    }
  }
}

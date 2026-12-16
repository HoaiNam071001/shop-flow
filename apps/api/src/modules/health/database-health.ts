import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';

/** Port for the readiness check, so the health module does not depend on Prisma directly. */
export abstract class DatabaseHealth {
  abstract isUp(): Promise<boolean>;
}

@Injectable()
export class PrismaDatabaseHealth extends DatabaseHealth {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async isUp(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      // The readiness response reports the failure; the caller decides the status code.
      return false;
    }
  }
}

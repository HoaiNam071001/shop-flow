import { Injectable } from '@nestjs/common';
import { hash } from 'argon2';

import { PasswordService } from '@/modules/auth/password.service';

/**
 * Cheap argon2id parameters for tests only. The default parameters cost tens of MiB and many
 * milliseconds per check, which made the rate-limit tests (a dozen checks each) time out on
 * busy CI runners. verify() reads the parameters from the hash string, so only hash() changes.
 */
const TEST_HASH_OPTIONS = { timeCost: 1, memoryCost: 1024, parallelism: 1 } as const;

@Injectable()
export class FastPasswordService extends PasswordService {
  override hash(plain: string): Promise<string> {
    return hash(plain, TEST_HASH_OPTIONS);
  }
}

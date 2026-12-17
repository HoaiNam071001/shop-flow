import { Injectable } from '@nestjs/common';
import { hash, verify } from 'argon2';

import { TIMING_DUMMY_PASSWORD } from './auth.constants';

/** argon2id password hashing. The salt and parameters live inside each hash string. */
@Injectable()
export class PasswordService {
  private dummyHash: Promise<string> | undefined;

  hash(plain: string): Promise<string> {
    return hash(plain);
  }

  verify(passwordHash: string, plain: string): Promise<boolean> {
    return verify(passwordHash, plain);
  }

  /** Spends the cost of a real check when the email is unknown, so timing does not reveal it. */
  async spendVerifyTime(plain: string): Promise<void> {
    this.dummyHash ??= this.hash(TIMING_DUMMY_PASSWORD);
    await verify(await this.dummyHash, plain);
  }
}

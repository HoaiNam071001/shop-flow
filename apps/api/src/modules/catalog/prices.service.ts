import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  PERMISSIONS,
  createPriceBookSchema,
  resolvePrice,
  type PriceBook,
  type CreatePriceBook,
  type PriceBookItem,
  type CursorQuery,
  type PriceBookDetail,
  type PriceBookPage,
  type UpdatePriceBook,
  type ResolvedPrice,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

import { PriceStore } from './prices.types';

const missing = () =>
  new AppError(ERROR_CODES.NOT_FOUND, 'Resource not found', { status: HttpStatus.NOT_FOUND });
function checkScope(auth: AuthContext, branchId: string | null, write: boolean): void {
  const scope = branchScopeFor(auth, write ? PERMISSIONS.CATALOG_MANAGE : PERMISSIONS.MENU_VIEW);
  if (branchId === null ? write && scope.kind !== 'all' : !isBranchInScope(scope, branchId)) {
    throw missing();
  }
}
@Injectable()
export class PricesService {
  constructor(private readonly store: PriceStore) {}
  private async checkBranch(org: string, id: string | null): Promise<void> {
    if (id !== null && !(await this.store.branch(org, id))) {
      throw missing();
    }
  }
  private async book(auth: AuthContext, id: string, write = true): Promise<PriceBook> {
    const org = auth.organizationId;
    const book = await this.store.find(org, id);
    if (!book) {
      throw missing();
    }
    checkScope(auth, book.branchId, write);
    return book;
  }
  async list(auth: AuthContext, page: CursorQuery): Promise<PriceBookPage> {
    const org = auth.organizationId;
    const scope = branchScopeFor(auth, PERMISSIONS.MENU_VIEW);
    const rows = await this.store.list(
      org,
      page,
      scope.kind === 'all' ? undefined : scope.branchIds,
    );
    const items = rows.slice(0, page.limit);
    return { items, nextCursor: rows.length > page.limit ? (items.at(-1)?.id ?? null) : null };
  }
  async get(auth: AuthContext, id: string, page: CursorQuery): Promise<PriceBookDetail> {
    const org = auth.organizationId;
    const book = await this.book(auth, id, false);
    const rows = await this.store.items(org, id, page);
    const items = rows.slice(0, page.limit);
    return {
      ...book,
      items,
      nextCursor: rows.length > page.limit ? (items.at(-1)?.variantId ?? null) : null,
    };
  }
  async create(auth: AuthContext, input: CreatePriceBook): Promise<PriceBook> {
    const org = auth.organizationId;
    checkScope(auth, input.branchId, true);
    await this.checkBranch(org, input.branchId);
    return this.store.create(org, input);
  }
  async update(auth: AuthContext, id: string, input: UpdatePriceBook): Promise<PriceBook> {
    const org = auth.organizationId;
    const before = await this.book(auth, id);
    const { id: bookId, ...fields } = before;
    const data = createPriceBookSchema.safeParse({ ...fields, ...input });
    if (!data.success) {
      throw new AppError(ERROR_CODES.VALIDATION_FAILED, 'Invalid validity interval', {
        status: HttpStatus.BAD_REQUEST,
      });
    }
    checkScope(auth, data.data.branchId, true);
    await this.checkBranch(org, data.data.branchId);
    const saved = await this.store.replace(org, { ...fields, id: bookId }, data.data);
    if (!saved) {
      throw new AppError(ERROR_CODES.CONFLICT, 'Price book changed', {
        status: HttpStatus.CONFLICT,
      });
    }
    return saved;
  }
  async put(auth: AuthContext, id: string, items: PriceBookItem[]): Promise<void> {
    const org = auth.organizationId;
    await this.book(auth, id);
    const variants = await this.store.variants(
      org,
      items.map((item) => item.variantId),
    );
    if (variants.length !== items.length) {
      throw missing();
    }
    await this.store.put(org, id, items);
  }
  async remove(auth: AuthContext, id: string, variantId: string): Promise<void> {
    const org = auth.organizationId;
    await this.book(auth, id);
    if (!(await this.store.remove(org, id, variantId))) {
      throw missing();
    }
  }
  async resolve(auth: AuthContext, id: string, branchId: string): Promise<ResolvedPrice> {
    const org = auth.organizationId;
    checkScope(auth, branchId, false);
    await this.checkBranch(org, branchId);
    const [variant] = await this.store.variants(org, [id]);
    if (!variant) {
      throw missing();
    }
    return resolvePrice(
      variant.basePrice,
      await this.store.candidates(org, id, branchId),
      branchId,
      new Date(),
    );
  }
}

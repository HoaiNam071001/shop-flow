import { describe, expect, it } from 'vitest';

import { createRoleSchema, updateRoleSchema } from './roles';
import { createStaffSchema, staffQuerySchema, updateStaffSchema } from './staff';

const role = '0198a000-0000-7000-8000-000000000001';
const branch = '0198b000-0000-7000-8000-000000000001';
const valid = {
  name: ' Trần Văn Minh ',
  email: 'minh@shopflow.example',
  password: 'correct-horse-battery',
  grants: [{ roleId: role, branchId: branch }],
};

describe('createStaffSchema', () => {
  it('when the name has spaces then it is trimmed', () => {
    expect(createStaffSchema.parse(valid).name).toBe('Trần Văn Minh');
  });

  it('when the password is shorter than 12 characters then it is rejected', () => {
    expect(createStaffSchema.safeParse({ ...valid, password: 'short-pass' }).success).toBe(false);
  });

  it('when the email is not an address then it is rejected', () => {
    expect(createStaffSchema.safeParse({ ...valid, email: 'minh' }).success).toBe(false);
  });

  it('when a role is granted twice for the same scope then it is rejected', () => {
    const twice = [...valid.grants, ...valid.grants];
    expect(createStaffSchema.safeParse({ ...valid, grants: twice }).success).toBe(false);
  });

  it('when the same role is granted for different scopes then it is accepted', () => {
    const grants = [...valid.grants, { roleId: role, branchId: null }];
    expect(createStaffSchema.safeParse({ ...valid, grants }).success).toBe(true);
  });
});

describe('updateStaffSchema and staffQuerySchema', () => {
  it('when the email is sent on update then it is rejected, because the email cannot change', () => {
    expect(updateStaffSchema.safeParse({ email: 'x@y.co' }).success).toBe(false);
    expect(updateStaffSchema.safeParse({ name: 'Mới' }).success).toBe(true);
  });

  it('when no status is given then the list shows active staff', () => {
    expect(staffQuerySchema.parse({}).status).toBe('active');
  });
});

describe('role schemas', () => {
  it('when a role is created without a source then it starts empty', () => {
    expect(createRoleSchema.parse({ name: 'Phó quản lý' }).copyFromRoleId).toBeNull();
  });

  it('when permissions are not known keys then the update is rejected', () => {
    expect(updateRoleSchema.safeParse({ permissions: ['order.create'] }).success).toBe(true);
    expect(updateRoleSchema.safeParse({ permissions: ['made.up'] }).success).toBe(false);
  });
});

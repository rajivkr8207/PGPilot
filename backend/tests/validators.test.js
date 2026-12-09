import assert from 'node:assert/strict';
import test from 'node:test';
import { validationResult } from 'express-validator';
import {
  createOwnerAccountValidation,
  loginValidation,
  updateAccountValidation,
} from '../src/modules/user/user.validate.js';
import { createPaymentValidator } from '../src/modules/payment/payment.validate.js';
import { updateRentStatusValidator } from '../src/modules/rent/rent.validate.js';
import { transferTenantValidator } from '../src/modules/tenant/tenant.validate.js';

const validateRequest = async (validators, body, params = {}) => {
  const request = { body, params, query: {} };
  for (const validator of validators) await validator.run(request);
  return validationResult(request).array();
};

test('login accepts a username and password without email or phone', async () => {
  const errors = await validateRequest(loginValidation, {
    identifier: 'pg.user',
    password: 'secure-password',
  });
  assert.deepEqual(errors, []);
});

test('login rejects a missing or invalid identifier', async () => {
  const missingIdentifierErrors = await validateRequest(loginValidation, {
    password: 'secure-password',
  });
  assert.ok(missingIdentifierErrors.some(({ path }) => path === 'identifier'));

  const invalidIdentifierErrors = await validateRequest(loginValidation, {
    identifier: 'not a valid identifier',
    password: 'secure-password',
  });
  assert.ok(invalidIdentifierErrors.some(({ path }) => path === 'identifier'));
});

test('owner validation checks nested property fields', async () => {
  const errors = await validateRequest(createOwnerAccountValidation, {
    owner: {
      name: 'Owner Name',
      username: 'owner.one',
      email: 'owner@example.com',
      password: 'secure-password',
    },
    organization: {
      name: 'PG Group',
      phone: '9876543210',
    },
    property: {
      name: '',
      address: '12 Main Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
      contactNumber: '9876543211',
    },
  });
  assert.ok(errors.some(({ path }) => path === 'property.name'));
});

test('account update rejects requests with no editable fields', async () => {
  const errors = await validateRequest(
    updateAccountValidation,
    {},
    { id: '0123456789abcdef01234567' },
  );
  assert.ok(errors.some(({ msg }) => msg === 'Provide at least one account field to update'));
});

test('manual payment validation rejects online payment methods', async () => {
  const errors = await validateRequest(createPaymentValidator, {
    propertyId: '0123456789abcdef01234567',
    tenantId: '1123456789abcdef01234567',
    amount: 100,
    paymentType: 'rent',
    paymentMethod: 'online',
  });
  assert.ok(errors.some(({ path }) => path === 'paymentMethod'));
});

test('rent status API cannot directly mark rent paid', async () => {
  const errors = await validateRequest(
    updateRentStatusValidator,
    { status: 'paid' },
    { id: '0123456789abcdef01234567' },
  );
  assert.ok(errors.some(({ path }) => path === 'status'));
});

test('tenant transfer validates a destination bed and transfer date', async () => {
  const errors = await validateRequest(
    transferTenantValidator,
    {
      bedId: '0123456789abcdef01234567',
      transferDate: '2026-12-09',
    },
    { id: '1123456789abcdef01234567' },
  );
  assert.deepEqual(errors, []);
});

test('tenant transfer rejects invalid destination beds and dates', async () => {
  const errors = await validateRequest(
    transferTenantValidator,
    { bedId: 'not-an-object-id', transferDate: 'not-a-date' },
    { id: '1123456789abcdef01234567' },
  );
  assert.ok(errors.some(({ path }) => path === 'bedId'));
  assert.ok(errors.some(({ path }) => path === 'transferDate'));
});

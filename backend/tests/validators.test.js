import assert from 'node:assert/strict';
import test from 'node:test';
import { validationResult } from 'express-validator';
import { loginValidation, updateAccountValidation } from '../src/modules/user/user.validate.js';
import { createPaymentValidator } from '../src/modules/payment/payment.validate.js';
import { updateRentStatusValidator } from '../src/modules/rent/rent.validate.js';

const validateRequest = async (validators, body, params = {}) => {
  const request = { body, params, query: {} };
  for (const validator of validators) await validator.run(request);
  return validationResult(request).array();
};

test('login accepts a username and password without email or phone', async () => {
  const errors = await validateRequest(loginValidation, {
    username: 'pg.user',
    password: 'secure-password',
  });
  assert.deepEqual(errors, []);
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

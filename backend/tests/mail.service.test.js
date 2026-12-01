import assert from 'node:assert/strict';
import test from 'node:test';
import Config from '../src/config/config.js';
import { getMailTransporter } from '../src/config/mail.js';
import { ApiError } from '../src/utils/ApiError.js';
import { MailService } from '../src/services/mail.service.js';

const createMailService = (sendMail = async () => ({ messageId: '<test-message>' })) => {
  const messages = [];
  const errors = [];
  const mailService = new MailService({
    transporterProvider: () => ({
      sendMail: async (message) => {
        messages.push(message);
        return sendMail(message);
      },
    }),
    mailLogger: { error: (...args) => errors.push(args) },
  });
  return { mailService, messages, errors };
};

test('SMTP transport reports missing configuration instead of simulating delivery', () => {
  const keys = ['smtp_host', 'smtp_user', 'smtp_pass', 'smtp_from_email'];
  const previousValues = keys.map((key) => Config[key]);
  keys.forEach((key) => {
    Config[key] = undefined;
  });

  try {
    assert.throws(
      () => getMailTransporter(),
      (error) => error instanceof ApiError && error.statusCode === 503,
    );
  } finally {
    keys.forEach((key, index) => {
      Config[key] = previousValues[index];
    });
  }
});

test('verification email escapes user-provided HTML and uses PGPilot branding', async () => {
  const { mailService, messages } = createMailService();

  const result = await mailService.sendVerificationCode(
    'tenant@example.com',
    '123456',
    '<img src=x onerror=alert(1)>',
  );

  assert.deepEqual(result, { success: true, messageId: '<test-message>' });
  assert.match(messages[0].html, /PGPilot/);
  assert.match(messages[0].html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(messages[0].html, /<img src=x onerror=alert\(1\)>/);
  assert.match(messages[0].text, /123456/);
});

test('password reset email rejects non-HTTP links before attempting delivery', async () => {
  const { mailService, messages } = createMailService();

  await assert.rejects(
    mailService.sendPasswordResetEmail('tenant@example.com', 'javascript:alert(1)'),
    (error) => error instanceof ApiError && error.statusCode === 400,
  );
  assert.equal(messages.length, 0);
});

test('legacy staff email wrapper never includes a temporary password', async () => {
  const { mailService, messages } = createMailService();

  await mailService.SendStaffCredentialsMail(
    'manager@example.com',
    'Sam',
    'manager',
    'North House',
    'temporary-secret-value',
    'https://pgpilot.example.com/account/setup/token',
  );

  assert.match(messages[0].html, /North House/);
  assert.match(messages[0].html, /https:\/\/pgpilot\.example\.com\/account\/setup\/token/);
  assert.doesNotMatch(messages[0].text, /temporary-secret-value/);
  assert.doesNotMatch(messages[0].html, /temporary-secret-value/);
});

test('SMTP delivery failures are logged without message content and returned as explicit errors', async () => {
  const { mailService, errors } = createMailService(() => {
    const error = new Error('SMTP unavailable');
    error.code = 'ECONNECTION';
    throw error;
  });

  await assert.rejects(
    mailService.sendVerificationCode('tenant@example.com', '123456'),
    (error) => error instanceof ApiError && error.statusCode === 502,
  );
  assert.equal(errors.length, 1);
  assert.equal(errors[0][0], 'Email delivery failed');
  assert.deepEqual(errors[0][1], { code: 'ECONNECTION', responseCode: undefined });
});

import nodemailer from 'nodemailer';
import Config from './config.js';
import logger from './logger.js';
import { ApiError } from '../utils/ApiError.js';

let transporter;

const parseSmtpSettings = () => {
  const missing = ['smtp_host', 'smtp_user', 'smtp_pass'].filter((key) => !Config[key]);
  if (missing.length) {
    throw new ApiError(
      503,
      `Email is not configured. Missing SMTP settings: ${missing.join(', ')}`,
    );
  }

  const port = 587;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ApiError(500, 'SMTP_PORT must be a valid TCP port');
  }

  return { port };
};

export const getMailTransporter = () => {
  if (transporter) return transporter;

  const { port } = parseSmtpSettings();
  transporter = nodemailer.createTransport({
    host: Config.smtp_host,
    port,
    secure: false,
    auth: {
      user: Config.smtp_user,
      pass: Config.smtp_pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    pool: true,
    maxConnections: 3,
    maxMessages: 100,
  });
  return transporter;
};

export const verifyMailTransporter = async () => {
  try {
    await getMailTransporter().verify();
    return true;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    logger.error('SMTP connection verification failed', {
      code: error?.code,
      responseCode: error?.responseCode,
    });
    throw new ApiError(503, 'SMTP connection verification failed');
  }
};

export const closeMailTransporter = async () => {
  if (!transporter) return;
  transporter.close();
  transporter = null;
};

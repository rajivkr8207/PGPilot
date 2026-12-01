import { URL } from 'node:url';
import Config from '../config/config.js';
import { getMailTransporter } from '../config/mail.js';
import logger from '../config/logger.js';
import { ApiError } from '../utils/ApiError.js';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const cleanText = (value, fallback = '') =>
  String(value ?? fallback)
    .replace(/\0/g, '')
    .trim();

const isValidEmail = (email) =>
  typeof email === 'string' &&
  email.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
  !/[\r\n]/.test(email);

const assertWebUrl = (value, fieldName) => {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    throw new ApiError(400, `${fieldName} must be a valid absolute URL`);
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new ApiError(400, `${fieldName} must use HTTP or HTTPS`);
  }
  return url.toString();
};

const assertAmount = (value, fieldName = 'Amount') => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new ApiError(400, `${fieldName} must be a valid non-negative amount`);
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatDate = (value) => {
  if (!value) return 'Not provided';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Date must be valid');
  return date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
};

export class MailService {
  constructor({ transporterProvider = getMailTransporter, mailLogger = logger } = {}) {
    this.transporterProvider = transporterProvider;
    this.mailLogger = mailLogger;
    this.brandName = Config.smtp_from_name || 'PGPilot';
    this.brandColor = '#2563EB';
    this.supportEmail = Config.smtp_support_email || Config.smtp_from_email;
  }

  _frontendUrl(pathname) {
    if (!Config.frontend_url) {
      throw new ApiError(503, 'FRONTEND_URL is required to generate account links');
    }
    let baseUrl;
    try {
      baseUrl = new URL(Config.frontend_url);
    } catch {
      throw new ApiError(500, 'FRONTEND_URL must be a valid absolute URL');
    }
    if (!['http:', 'https:'].includes(baseUrl.protocol) || baseUrl.username || baseUrl.password) {
      throw new ApiError(500, 'FRONTEND_URL must use HTTP or HTTPS');
    }
    return new URL(pathname, baseUrl).toString();
  }

  _button(label, url) {
    return `<p style="margin:28px 0;text-align:center"><a href="${escapeHtml(url)}" style="display:inline-block;background:${this.brandColor};color:#fff;padding:13px 24px;border-radius:8px;text-decoration:none;font-weight:700">${escapeHtml(label)}</a></p>`;
  }

  _detailRows(details = []) {
    return details
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(
        ([label, value]) =>
          `<tr><td style="padding:8px 0;color:#64748b">${escapeHtml(label)}</td><td style="padding:8px 0;text-align:right;color:#0f172a;font-weight:600">${escapeHtml(value)}</td></tr>`,
      )
      .join('');
  }

  _buildEmailTemplate({ title, subtitle, contentHtml }) {
    let appUrl;
    if (Config.frontend_url) appUrl = this._frontendUrl('/');
    const brand = appUrl
      ? `<a href="${escapeHtml(appUrl)}" style="color:#fff;text-decoration:none;font-size:22px;font-weight:700">${escapeHtml(this.brandName)}</a>`
      : `<span style="color:#fff;font-size:22px;font-weight:700">${escapeHtml(this.brandName)}</span>`;
    const supportEmail = isValidEmail(this.supportEmail) ? this.supportEmail : null;
    const supportLine = supportEmail
      ? `Need help? <a href="mailto:${escapeHtml(supportEmail)}" style="color:${this.brandColor};text-decoration:none">${escapeHtml(supportEmail)}</a>`
      : 'Need help? Contact your PGPilot administrator.';

    return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
  <body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px;background:#f1f5f9">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden">
          <tr><td style="background:#0f172a;padding:22px 28px;text-align:center">
            ${brand}
            <div style="margin-top:5px;color:#cbd5e1;font-size:12px">PG accommodation management</div>
          </td></tr>
          <tr><td style="padding:32px 28px">
            <h1 style="margin:0 0 8px;text-align:center;font-size:23px">${escapeHtml(title)}</h1>
            ${subtitle ? `<p style="margin:0 0 24px;text-align:center;color:#64748b">${escapeHtml(subtitle)}</p>` : ''}
            ${contentHtml}
            <p style="margin:30px 0 0;padding-top:18px;border-top:1px solid #e2e8f0;color:#475569;font-size:13px;line-height:1.6">Regards,<br><strong>${escapeHtml(this.brandName)} Team</strong></p>
          </td></tr>
          <tr><td style="padding:18px 24px;background:#f8fafc;text-align:center;color:#64748b;font-size:12px;line-height:1.7">
            <div>${supportLine}</div>
            <div style="margin-top:6px">&copy; ${new Date().getFullYear()} ${appUrl ? `<a href="${escapeHtml(appUrl)}" style="color:#64748b;text-decoration:none">${escapeHtml(this.brandName)}</a>` : escapeHtml(this.brandName)}</div>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
  }

  async sendMail({ to, subject, text, html, replyTo }) {
    const recipients = Array.isArray(to) ? to : [to];
    if (
      recipients.length === 0 ||
      recipients.some((recipient) => !isValidEmail(String(recipient || '').trim()))
    ) {
      throw new ApiError(400, 'A valid email recipient is required');
    }
    if (
      typeof subject !== 'string' ||
      !subject.trim() ||
      subject.length > 200 ||
      /[\r\n]/.test(subject)
    ) {
      throw new ApiError(400, 'A valid email subject is required');
    }
    if ((typeof text !== 'string' || !text.trim()) && (typeof html !== 'string' || !html.trim())) {
      throw new ApiError(400, 'Email text or HTML content is required');
    }
    if (replyTo && !isValidEmail(replyTo)) {
      throw new ApiError(400, 'Reply-to address must be valid');
    }

    const transporter = await this.transporterProvider();
    try {
      const info = await transporter.sendMail({
        from: {
          name: this.brandName,
          address: Config.smtp_from_email,
        },
        to: recipients.map((recipient) => String(recipient).trim()),
        subject: subject.trim(),
        ...(text?.trim() ? { text: text.trim() } : {}),
        ...(html?.trim() ? { html: html.trim() } : {}),
        ...(replyTo ? { replyTo } : {}),
      });
      if (Array.isArray(info.rejected) && info.rejected.length > 0) {
        throw new Error('SMTP rejected one or more recipients');
      }
      if (Array.isArray(info.accepted) && info.accepted.length === 0) {
        throw new Error('SMTP did not accept the message');
      }
      if (!info.messageId) throw new Error('SMTP did not return a message ID');
      return { success: true, messageId: info.messageId };
    } catch (error) {
      this.mailLogger.error('Email delivery failed', {
        code: error?.code,
        responseCode: error?.responseCode,
      });
      throw new ApiError(502, 'Email delivery failed');
    }
  }

  async sendVerificationCode(email, otp, fullName = 'there') {
    const code = String(otp ?? '').trim();
    if (!/^\d{4,8}$/.test(code))
      throw new ApiError(400, 'Verification code must contain 4-8 digits');
    const name = cleanText(fullName, 'there');
    const title = 'Verify your email address';
    const text = `Hello ${name},\n\nYour PGPilot verification code is ${code}. It expires in 10 minutes. Do not share this code with anyone. If you did not request it, ignore this email.`;
    const contentHtml = `
      <p style="color:#334155">Hello <strong>${escapeHtml(name)}</strong>,</p>
      <p style="color:#475569;line-height:1.6">Enter this code in PGPilot to verify your email address:</p>
      <p style="margin:24px 0;padding:16px;text-align:center;background:#eff6ff;border:1px dashed ${this.brandColor};border-radius:10px;font-size:30px;font-weight:700;letter-spacing:8px;color:${this.brandColor}">${escapeHtml(code)}</p>
      <p style="color:#64748b;font-size:13px">This code expires in 10 minutes. PGPilot support will never ask you to share it.</p>`;
    return this.sendMail({
      to: email,
      subject: 'Your PGPilot verification code',
      text,
      html: this._buildEmailTemplate({ title, contentHtml }),
    });
  }

  SendRegisterMail(email, otp, fullName = 'there') {
    return this.sendVerificationCode(email, otp, fullName);
  }

  SendAgainRegisterMail(email, otp, fullName = 'there') {
    return this.sendVerificationCode(email, otp, fullName);
  }

  async sendPasswordResetEmail(email, resetUrl, fullName = 'there') {
    const safeResetUrl = assertWebUrl(resetUrl, 'Reset link');
    const name = cleanText(fullName, 'there');
    const title = 'Reset your PGPilot password';
    const text = `Hello ${name},\n\nWe received a request to reset your PGPilot password. Use this link to continue:\n${safeResetUrl}\n\nThe link expires in one hour. If you did not request this, ignore this email.`;
    const contentHtml = `
      <p style="color:#334155">Hello <strong>${escapeHtml(name)}</strong>,</p>
      <p style="color:#475569;line-height:1.6">We received a request to reset your password. Use the secure link below. It expires in one hour.</p>
      ${this._button('Reset password', safeResetUrl)}
      <p style="color:#64748b;font-size:12px;word-break:break-all">If the button does not work, copy this link:<br>${escapeHtml(safeResetUrl)}</p>
      <p style="color:#64748b;font-size:13px">If you did not request a reset, you can safely ignore this email.</p>`;
    return this.sendMail({
      to: email,
      subject: 'Reset your PGPilot password',
      text,
      html: this._buildEmailTemplate({ title, contentHtml }),
    });
  }

  SendPasswordResetMail(email, resetUrl, fullName = 'there') {
    return this.sendPasswordResetEmail(email, resetUrl, fullName);
  }

  async sendAccountInvitation(email, invitationUrl, details = {}) {
    const safeInvitationUrl = assertWebUrl(invitationUrl, 'Invitation link');
    const name = cleanText(details.fullName, 'there');
    const role = cleanText(details.role, 'PG account user');
    const organization = cleanText(details.organizationName);
    const property = cleanText(details.propertyName);
    const expiresIn = cleanText(details.expiresIn, '24 hours');
    const title = 'You are invited to PGPilot';
    const text = `Hello ${name},\n\nYou have been invited to join PGPilot as ${role}.${organization ? ` Organization: ${organization}.` : ''}${property ? ` Property: ${property}.` : ''}\n\nComplete account setup here:\n${safeInvitationUrl}\n\nThis invitation expires in ${expiresIn}.`;
    const contentHtml = `
      <p style="color:#334155">Hello <strong>${escapeHtml(name)}</strong>,</p>
      <p style="color:#475569;line-height:1.6">You have been invited to join PGPilot as <strong>${escapeHtml(role)}</strong>.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:12px 16px;background:#f8fafc;border-radius:8px">${this._detailRows(
        [
          ['Organization', organization],
          ['Property', property],
        ],
      )}</table>
      ${this._button('Complete account setup', safeInvitationUrl)}
      <p style="color:#64748b;font-size:13px">This invitation expires in ${escapeHtml(expiresIn)}. If you were not expecting it, ignore this message.</p>`;
    return this.sendMail({
      to: email,
      subject: 'Your PGPilot account invitation',
      text,
      html: this._buildEmailTemplate({ title, contentHtml }),
    });
  }

  SendStoreAdminInvitation(email, invitationLink, storeDetails = {}) {
    return this.sendAccountInvitation(email, invitationLink, {
      fullName: storeDetails.fullName,
      role: storeDetails.role || 'PG Manager',
      organizationName: storeDetails.organizationName,
      propertyName:
        storeDetails.propertyName || storeDetails.storeName || storeDetails.restaurantName,
      expiresIn: storeDetails.expiresIn || '24 hours',
    });
  }

  async sendAccountApprovedEmail(email, fullName, role = 'PG account user', propertyName) {
    const name = cleanText(fullName, 'there');
    const roleLabel = cleanText(role, 'PG account user').replace(/[_-]/g, ' ');
    const property = cleanText(propertyName);
    const loginUrl = this._frontendUrl('/login');
    const title = 'Your PGPilot account is approved';
    const text = `Hello ${name},\n\nYour ${roleLabel} account${property ? ` for ${property}` : ''} is approved. Sign in to PGPilot:\n${loginUrl}`;
    const contentHtml = `
      <p style="color:#334155">Hello <strong>${escapeHtml(name)}</strong>,</p>
      <p style="color:#475569;line-height:1.6">Your <strong>${escapeHtml(roleLabel)}</strong> account${property ? ` for <strong>${escapeHtml(property)}</strong>` : ''} has been approved.</p>
      ${this._button('Sign in to PGPilot', loginUrl)}`;
    return this.sendMail({
      to: email,
      subject: 'Your PGPilot account is approved',
      text,
      html: this._buildEmailTemplate({ title, contentHtml }),
    });
  }

  SendAccountApprovedMail(email, fullName, role = 'PG account user', propertyName) {
    return this.sendAccountApprovedEmail(email, fullName, role, propertyName);
  }

  async sendStaffAccountSetup({ email, fullName, role, organizationName, setupUrl }) {
    if (!setupUrl) throw new ApiError(400, 'A secure account setup link is required');
    return this.sendAccountInvitation(email, setupUrl, {
      fullName,
      role,
      organizationName,
      expiresIn: '24 hours',
    });
  }

  SendStaffCredentialsMail(email, fullName, role, organizationName, _temporaryPassword, setupUrl) {
    return this.sendStaffAccountSetup({
      email,
      fullName,
      role,
      organizationName,
      setupUrl,
    });
  }

  async sendRentPaymentReceipt(email, fullName, payment = {}) {
    const name = cleanText(fullName, 'there');
    const amount = assertAmount(payment.amount, 'Payment amount');
    const property = cleanText(payment.propertyName, 'your PG');
    const paymentId = cleanText(payment.paymentId || payment.transactionId, 'Not provided');
    const paidAt = formatDate(payment.paidAt || payment.paymentDate);
    const paymentUrl = payment.paymentUrl ? assertWebUrl(payment.paymentUrl, 'Payment link') : null;
    const title = 'Rent payment received';
    const text = `Hello ${name},\n\nYour rent payment of ${amount} for ${property} has been recorded.\nPayment reference: ${paymentId}\nDate: ${paidAt}${paymentUrl ? `\nView payment: ${paymentUrl}` : ''}`;
    const contentHtml = `
      <p style="color:#334155">Hello <strong>${escapeHtml(name)}</strong>,</p>
      <p style="color:#475569;line-height:1.6">Your rent payment has been recorded. Thank you.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:12px 16px;background:#f8fafc;border-radius:8px">${this._detailRows(
        [
          ['Property', property],
          ['Amount received', amount],
          ['Payment reference', paymentId],
          ['Payment date', paidAt],
        ],
      )}</table>
      ${paymentUrl ? this._button('View payment', paymentUrl) : ''}`;
    return this.sendMail({
      to: email,
      subject: 'PGPilot rent payment receipt',
      text,
      html: this._buildEmailTemplate({ title, contentHtml }),
    });
  }

  async sendElectricityBillReminder(email, fullName, bill = {}) {
    const name = cleanText(fullName, 'there');
    const amount = assertAmount(bill.amount, 'Bill amount');
    const property = cleanText(bill.propertyName, 'your PG');
    const dueDate = formatDate(bill.dueDate);
    const billUrl = bill.billUrl ? assertWebUrl(bill.billUrl, 'Bill link') : null;
    const title = 'Electricity bill due';
    const text = `Hello ${name},\n\nAn electricity bill of ${amount} is due for ${property} on ${dueDate}.${billUrl ? `\nView bill: ${billUrl}` : ''}`;
    const contentHtml = `
      <p style="color:#334155">Hello <strong>${escapeHtml(name)}</strong>,</p>
      <p style="color:#475569;line-height:1.6">An electricity bill is ready for your review.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:12px 16px;background:#f8fafc;border-radius:8px">${this._detailRows(
        [
          ['Property', property],
          ['Amount due', amount],
          ['Due date', dueDate],
          ['Units consumed', bill.unitsConsumed],
        ],
      )}</table>
      ${billUrl ? this._button('View bill details', billUrl) : ''}`;
    return this.sendMail({
      to: email,
      subject: 'PGPilot electricity bill reminder',
      text,
      html: this._buildEmailTemplate({ title, contentHtml }),
    });
  }

  async sendComplaintStatusUpdate(email, fullName, complaint = {}) {
    const name = cleanText(fullName, 'there');
    const titleText = cleanText(complaint.title, 'your complaint');
    const status = cleanText(complaint.status, 'updated').replace(/[_-]/g, ' ');
    const property = cleanText(complaint.propertyName);
    const note = cleanText(complaint.resolutionNote);
    const complaintUrl = complaint.complaintUrl
      ? assertWebUrl(complaint.complaintUrl, 'Complaint link')
      : null;
    const title = 'Complaint update';
    const text = `Hello ${name},\n\nThe status of "${titleText}" is now ${status}.${property ? ` Property: ${property}.` : ''}${note ? `\nUpdate: ${note}` : ''}${complaintUrl ? `\nView complaint: ${complaintUrl}` : ''}`;
    const contentHtml = `
      <p style="color:#334155">Hello <strong>${escapeHtml(name)}</strong>,</p>
      <p style="color:#475569;line-height:1.6">There is an update to your complaint.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:12px 16px;background:#f8fafc;border-radius:8px">${this._detailRows(
        [
          ['Complaint', titleText],
          ['Status', status],
          ['Property', property],
          ['Update', note],
        ],
      )}</table>
      ${complaintUrl ? this._button('View complaint', complaintUrl) : ''}`;
    return this.sendMail({
      to: email,
      subject: 'PGPilot complaint status update',
      text,
      html: this._buildEmailTemplate({ title, contentHtml }),
    });
  }
}

export default new MailService();

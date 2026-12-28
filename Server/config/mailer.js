import nodemailer from 'nodemailer';

let cachedTransporter = null;

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export function getAdminReceiveEmail() {
  return (
    process.env.ADMIN_RECEIVE_EMAIL ||
    process.env.ADMIN_EMAIL ||
    process.env.SMTP_USER ||
    ''
  ).trim();
}

export function getTransporter() {
  if (!isSmtpConfigured()) return null;
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== 'false',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS.replace(/\s+/g, ''),
    },
  });

  return cachedTransporter;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatINR(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function isTestRun() {
  return process.env.NODE_ENV === 'test' || process.execArgv.includes('--test');
}

export async function sendMailSafe({ to, subject, text, html }) {
  if (isTestRun()) return { skipped: true, reason: 'test-env' };
  const transporter = getTransporter();
  if (!transporter || !to) return { skipped: true, reason: 'not-configured' };

  const from = process.env.SMTP_FROM || `"SR Stitch Works" <${process.env.SMTP_USER}>`;
  return transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });
}

export async function notifyAdminNewEnquiry(enquiry) {
  const adminEmail = getAdminReceiveEmail();
  if (!adminEmail) return;

  const subject = `[SR Stitch Works] New ${enquiry.type} enquiry from ${enquiry.customerName}`;
  const digits = String(enquiry.phone || '').replace(/\D/g, '');
  const waNum = digits.length === 10 ? `91${digits}` : digits;
  const waLink = waNum ? `https://wa.me/${waNum}` : '';

  const itemLines = Array.isArray(enquiry.items) && enquiry.items.length > 0
    ? enquiry.items.map(
        (item, idx) =>
          `${idx + 1}. ${item.title} (${item.productCode}) × ${item.quantity}` +
          (item.size ? ` · Size: ${item.size}` : '') +
          (item.colour ? ` · Colour: ${item.colour}` : '') +
          (item.stitchingAdded ? ` · +Stitching (${item.stitchingStyle})` : '') +
          ` = ${formatINR(item.lineTotal)}`
      )
    : [];

  const text = [
    `New ${enquiry.type} enquiry received on SR Stitch Works:`,
    `Customer: ${enquiry.customerName}`,
    `Phone / WhatsApp: ${enquiry.phone}`,
    enquiry.serviceName ? `Service: ${enquiry.serviceName}` : '',
    `Quantity: ${enquiry.quantity || 1}`,
    `Sizing: ${
      enquiry.measurementMode === 'sample'
        ? 'Customer will give a sample garment'
        : enquiry.measurements || 'Not specified'
    }`,
    enquiry.neededByDate
      ? `Needed By: ${new Date(enquiry.neededByDate).toLocaleDateString('en-IN')}`
      : '',
    enquiry.notes ? `Notes: ${enquiry.notes}` : '',
    itemLines.length ? '\nItems:\n' + itemLines.join('\n') : '',
    `\nEstimated Total: ${formatINR(enquiry.estimatedTotal)}`,
    waLink ? `\nReply on WhatsApp: ${waLink}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; color: #2b1b22; background: #fbf6f2; padding: 24px;">
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #b8903f; border-radius: 6px; padding: 24px;">
        <h2 style="color: #5a1a3a; margin-top: 0;">New ${escapeHtml(enquiry.type)} enquiry</h2>
        <p><strong>Customer:</strong> ${escapeHtml(enquiry.customerName)}</p>
        <p><strong>Phone / WhatsApp:</strong> ${escapeHtml(enquiry.phone)}</p>
        ${enquiry.serviceName ? `<p><strong>Service:</strong> ${escapeHtml(enquiry.serviceName)}</p>` : ''}
        <p><strong>Quantity:</strong> ${enquiry.quantity || 1}</p>
        <p><strong>Sizing:</strong> ${
          enquiry.measurementMode === 'sample'
            ? 'Customer will give a sample garment'
            : escapeHtml(enquiry.measurements || 'Not specified')
        }</p>
        ${
          enquiry.neededByDate
            ? `<p><strong>Needed By:</strong> ${new Date(enquiry.neededByDate).toLocaleDateString('en-IN')}</p>`
            : ''
        }
        ${enquiry.notes ? `<p><strong>Notes:</strong> ${escapeHtml(enquiry.notes)}</p>` : ''}
        ${
          itemLines.length
            ? `<ul style="padding-left: 18px;">${itemLines
                .map((l) => `<li>${escapeHtml(l)}</li>`)
                .join('')}</ul>`
            : ''
        }
        <p style="font-size: 16px; color: #5a1a3a;"><strong>Estimated Total: ${formatINR(enquiry.estimatedTotal)}</strong></p>
        ${
          waLink
            ? `<p style="margin-top: 18px;"><a href="${waLink}" style="background: #17703f; color: #ffffff; padding: 10px 18px; border-radius: 999px; text-decoration: none; display: inline-block;">Reply on WhatsApp</a></p>`
            : ''
        }
      </div>
    </div>
  `;

  try {
    await sendMailSafe({ to: adminEmail, subject, text, html });
  } catch (err) {
    console.error('[Mailer] Failed to send admin enquiry notification:', err.message);
  }
}

export async function notifyAdminCustomerMessage(enquiry, messageText, senderName) {
  const adminEmail = getAdminReceiveEmail();
  if (!adminEmail) return;

  const subject = `[SR Stitch Works] New message from ${senderName || enquiry.customerName}`;
  const text = [
    `Customer ${senderName || enquiry.customerName} (${enquiry.phone}) sent a new message on their enquiry:`,
    '',
    `Enquiry: ${enquiry.serviceName || enquiry.type}`,
    `Message: ${messageText}`,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; color: #2b1b22; background: #fbf6f2; padding: 24px;">
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #b8903f; border-radius: 6px; padding: 24px;">
        <h2 style="color: #5a1a3a; margin-top: 0;">New Customer Message</h2>
        <p><strong>Customer:</strong> ${escapeHtml(senderName || enquiry.customerName)} (${escapeHtml(enquiry.phone)})</p>
        <p><strong>Enquiry:</strong> ${escapeHtml(enquiry.serviceName || enquiry.type)}</p>
        <blockquote style="background: #fbf6f2; border-left: 3px solid #5a1a3a; padding: 12px 16px; margin: 16px 0;">
          ${escapeHtml(messageText)}
        </blockquote>
      </div>
    </div>
  `;

  try {
    await sendMailSafe({ to: adminEmail, subject, text, html });
  } catch (err) {
    console.error('[Mailer] Failed to send admin message notification:', err.message);
  }
}

export async function notifyCustomerAdminReply(customerEmail, customerName, enquiry, messageText) {
  if (!customerEmail) return;

  const subject = `Reply from SR Stitch Works regarding your ${enquiry.serviceName || 'enquiry'}`;
  const text = [
    `Vanakkam ${customerName || enquiry.customerName},`,
    '',
    'SR Stitch Works replied to your enquiry:',
    messageText,
    '',
    `Current Status: ${enquiry.status}`,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; color: #2b1b22; background: #fbf6f2; padding: 24px;">
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #b8903f; border-radius: 6px; padding: 24px;">
        <h2 style="color: #5a1a3a; margin-top: 0;">SR Stitch Works Update</h2>
        <p>Vanakkam ${escapeHtml(customerName || enquiry.customerName)},</p>
        <p>Our Coimbatore studio sent a reply regarding your <strong>${escapeHtml(enquiry.serviceName || enquiry.type)}</strong> enquiry (Status: <strong>${escapeHtml(enquiry.status)}</strong>):</p>
        <blockquote style="background: #fbf6f2; border-left: 3px solid #5a1a3a; padding: 12px 16px; margin: 16px 0;">
          ${escapeHtml(messageText)}
        </blockquote>
      </div>
    </div>
  `;

  try {
    await sendMailSafe({ to: customerEmail, subject, text, html });
  } catch (err) {
    console.error('[Mailer] Failed to send customer reply notification:', err.message);
  }
}

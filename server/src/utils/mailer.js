import nodemailer from 'nodemailer';

let transportPromise;

async function createMailer() {
  const provider = process.env.MAIL_PROVIDER?.trim() || 'ethereal';
  if (provider === 'ethereal') {
    const account = await nodemailer.createTestAccount();
    return {
      provider,
      from: process.env.MAIL_FROM?.trim() || 'Lost and Found <no-reply@example.com>',
      transport: nodemailer.createTransport({
        host: account.smtp.host,
        port: account.smtp.port,
        secure: account.smtp.secure,
        auth: { user: account.user, pass: account.pass },
      }),
    };
  }
  if (provider === 'smtp') {
    const host = process.env.SMTP_HOST?.trim();
    const port = Number(process.env.SMTP_PORT);
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS;
    const from = process.env.MAIL_FROM?.trim();
    if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !pass || !from) {
      throw new Error('Invalid SMTP configuration');
    }
    return {
      provider,
      from,
      transport: nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } }),
    };
  }
  throw new Error('Invalid mail provider');
}

export async function sendMail({ to, subject, text }) {
  if (!transportPromise) {
    transportPromise = createMailer().catch((error) => {
      transportPromise = undefined;
      throw error;
    });
  }
  const { provider, from, transport } = await transportPromise;
  const info = await transport.sendMail({ from, to, subject, text });
  if (provider === 'ethereal') {
    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) console.log(`Email preview: ${preview}`);
  }
}

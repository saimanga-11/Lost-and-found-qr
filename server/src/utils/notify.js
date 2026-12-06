import User from '../models/User.js';
import { sendMail } from './mailer.js';

const cooldowns = new Set();
const cooldownMs = 5 * 60 * 1000;

export async function notifyOwner(report, item) {
  try {
    const key = item._id.toString();
    if (cooldowns.has(key)) {
      console.log('Owner notification skipped: item cooldown active');
      return;
    }
    cooldowns.add(key);
    const timer = setTimeout(() => cooldowns.delete(key), cooldownMs);
    timer.unref();

    const owner = await User.findById(item.ownerId).select('email');
    if (!owner?.email) throw new Error('Owner email unavailable');

    const name = item.name.replace(/[\r\n]/g, '');
    const lines = [
      'Someone sent a message about your item:',
      '',
      report.message,
    ];
    if (report.finderContact) lines.push('', `Finder contact: ${report.finderContact}`);
    if (report.location) lines.push('', `Location: https://www.google.com/maps?q=${report.location.lat},${report.location.lng}`);
    lines.push('', `Dashboard: ${process.env.PUBLIC_APP_URL}`);

    await sendMail({
      to: owner.email,
      subject: `Someone may have found your ${name}`,
      text: lines.join('\n'),
    });
  } catch {
    console.error('Owner notification failed');
  }
}

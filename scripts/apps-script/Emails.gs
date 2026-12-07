/**
 * WHISPERS OF WAR — backend email templates (same design as the website's lib/email/templates.ts).
 * Every value that came from a visitor is HTML-escaped before it goes into an email.
 * Logos are attached by sendEmailSafe (see EmailAssets.gs) and referenced as cid:wow-mark / cid:wow-wordmark.
 */

const EMAIL_RED = '#E11D2E';
const EMAIL_GOLD = '#F5C451';
const EMAIL_FONT = 'Arial, Helvetica, sans-serif';
const EMAIL_IMPACT = "Impact, 'Anton', 'Arial Narrow Bold', 'Arial Black', sans-serif";

function escHtml(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Public website address for email buttons (Project Settings → Script Properties → SITE_URL). */
function emailSiteUrl(path) {
  let base = '';
  try {
    base = PropertiesService.getScriptProperties().getProperty('SITE_URL') || '';
  } catch (e) {
    base = '';
  }
  base = String(base).trim().replace(/\/+$/, '');
  return base ? base + (path || '') : '';
}

function emailPara(html) {
  return '<p style="margin:0 0 14px 0;font-family:' + EMAIL_FONT + ';font-size:15px;line-height:1.65;color:#B4B4BC;">' + html + '</p>';
}

function emailInfoTable(rows) {
  const valid = rows.filter(function (r) { return r[1] !== undefined && r[1] !== null && String(r[1]).trim() !== ''; });
  const body = valid.map(function (r, i) {
    const sep = i < valid.length - 1 ? 'border-bottom:1px solid #1C1C1F;' : '';
    return '<tr>' +
      '<td style="padding:12px 14px;border-left:3px solid ' + EMAIL_RED + ';background:#111113;' + sep + 'font-family:' + EMAIL_FONT + ';font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#8A8A93;width:38%;vertical-align:top;">' + escHtml(r[0]) + '</td>' +
      '<td style="padding:12px 14px;background:#111113;' + sep + 'font-family:' + EMAIL_FONT + ';font-size:14px;font-weight:bold;color:' + (r[2] || '#FFFFFF') + ';vertical-align:top;">' + r[1] + '</td>' +
      '</tr>';
  }).join('');
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:22px 0;">' + body + '</table>';
}

function emailCallout(title, html, accent) {
  const a = accent || EMAIL_RED;
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0;"><tr><td style="padding:16px 18px;background:#140708;border:1px solid #2A0D10;border-left:3px solid ' + a + ';font-family:' + EMAIL_FONT + ';font-size:13px;line-height:1.65;color:#D4D4D8;">' +
    '<div style="font-size:11px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;color:' + a + ';margin-bottom:6px;">' + escHtml(title) + '</div>' + html + '</td></tr></table>';
}

function emailButton(label, url) {
  if (!url) return '';
  return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 6px 0;"><tr><td style="background:' + EMAIL_RED + ';">' +
    '<a href="' + escHtml(url) + '" style="display:inline-block;padding:15px 30px;font-family:' + EMAIL_FONT + ';font-size:13px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;color:#FFFFFF;text-decoration:none;">' + escHtml(label) + ' &#8599;</a></td></tr></table>';
}

function emailVersus(teamA, teamB) {
  const side = function (name, align) {
    return '<td width="42%" align="' + align + '" style="padding:20px 16px;background:#111113;border-top:3px solid #1C1C1F;vertical-align:middle;">' +
      '<div style="font-family:' + EMAIL_IMPACT + ';font-size:24px;line-height:1.05;text-transform:uppercase;color:#FFFFFF;">' + escHtml(name) + '</div></td>';
  };
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:24px 0;"><tr>' +
    side(teamA, 'left') +
    '<td width="16%" align="center" style="background:#0B0B0B;vertical-align:middle;"><div style="display:inline-block;background:' + EMAIL_RED + ';color:#FFFFFF;font-family:' + EMAIL_IMPACT + ';font-size:20px;padding:8px 12px;">VS</div></td>' +
    side(teamB, 'right') + '</tr></table>';
}

/** Shared shell: red header band + W mark, headline, body, wordmark footer. */
function renderEmailLayout(opts) {
  const accent = opts.accent || EMAIL_RED;
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><title>' + escHtml(opts.title) + '</title></head>' +
    '<body style="margin:0;padding:0;background-color:#050505;">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#050505;">' + escHtml(opts.preheader || '') + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#050505;"><tr><td align="center" style="padding:24px 10px;">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#0B0B0B;border:1px solid #1C1C1F;">' +
    '<tr><td style="background-color:#7F0E18;background-image:linear-gradient(120deg,#E11D2E 0%,#9B0F1B 45%,#1A0306 100%);padding:18px 24px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' +
    '<td width="52" style="vertical-align:middle;"><img src="cid:wow-mark" width="36" height="50" alt="W" style="display:block;border:0;"></td>' +
    '<td style="vertical-align:middle;padding-left:10px;"><div style="font-family:' + EMAIL_FONT + ';font-size:15px;font-weight:bold;letter-spacing:3px;color:#FFFFFF;">WHISPERS OF WAR</div>' +
    '<div style="font-family:' + EMAIL_FONT + ';font-size:10px;font-weight:bold;letter-spacing:4px;color:#FFD5D8;margin-top:3px;">INFINITY LK ESPORTS</div></td>' +
    '<td align="right" style="vertical-align:middle;font-family:' + EMAIL_FONT + ';font-size:10px;font-weight:bold;letter-spacing:3px;color:#FFFFFF;">MLBB 2026</td>' +
    '</tr></table></td></tr>' +
    '<tr><td style="padding:34px 28px 6px 28px;">' +
    '<div style="font-family:' + EMAIL_FONT + ';font-size:12px;font-weight:bold;letter-spacing:4px;text-transform:uppercase;color:' + accent + ';">' + escHtml(opts.kicker) + '</div>' +
    '<div style="font-family:' + EMAIL_IMPACT + ';font-size:42px;line-height:1;text-transform:uppercase;color:#FFFFFF;margin-top:10px;">' + escHtml(opts.title) + '</div>' +
    (opts.subtitle ? '<div style="font-family:' + EMAIL_FONT + ';font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#8A8A93;margin-top:10px;">' + escHtml(opts.subtitle) + '</div>' : '') +
    '<div style="width:56px;height:3px;background-color:' + accent + ';margin-top:18px;line-height:3px;font-size:0;">&nbsp;</div></td></tr>' +
    '<tr><td style="padding:20px 28px 34px 28px;">' + opts.body + '</td></tr>' +
    '<tr><td align="center" style="padding:26px 28px;background-color:#070707;border-top:1px solid #1C1C1F;">' +
    '<img src="cid:wow-wordmark" width="150" height="81" alt="Whispers of War" style="display:block;border:0;margin:0 auto 12px auto;">' +
    '<div style="font-family:' + EMAIL_FONT + ';font-size:11px;line-height:1.7;color:#71717A;">Official tournament email from ' + escHtml(CONFIG.ORGANIZER_NAME) + ' · Sri Lanka<br>Questions? Just reply to this email.</div>' +
    '</td></tr></table></td></tr></table></body></html>';
}

const EMAIL_CHECK_IN = 'Be ready in the match lobby at the <strong style="color:#FFFFFF;">scheduled time</strong>. A team that cannot field its lineup within 10 minutes may lose by walkover. Play on your registered accounts.';

/* ---------------- Captain emails ---------------- */

function underReviewEmail(info) {
  return renderEmailLayout({
    preheader: info.teamName + ' is under review',
    kicker: 'Registration received',
    title: 'Under review',
    subtitle: info.teamName,
    body:
      emailPara('Captain <strong style="color:#FFFFFF;">' + escHtml(info.captainName) + '</strong>, your squad has been received. Our referees are now verifying your roster and MLBB IDs.') +
      emailInfoTable([
        ['Team', escHtml(info.teamName)],
        ['Registration ID', escHtml(info.regId), EMAIL_RED],
        ['Status', 'UNDER REVIEW', EMAIL_GOLD],
      ]) +
      emailPara('You will get another email as soon as your registration is approved.') +
      emailButton('Read the rules', emailSiteUrl('/rules')),
  });
}

function approvedEmail(info) {
  return renderEmailLayout({
    preheader: info.teamName + ' is approved for Whispers of War',
    kicker: 'Registration accepted',
    title: "You're in",
    subtitle: info.teamName,
    body:
      emailPara('Captain <strong style="color:#FFFFFF;">' + escHtml(info.captainName) + '</strong>, your roster has been verified. <strong style="color:#FFFFFF;">' + escHtml(info.teamName) + '</strong> is officially in Whispers of War.') +
      emailInfoTable([
        ['Team', escHtml(info.teamName)],
        ['Registration ID', escHtml(info.regId), EMAIL_RED],
        ['Status', 'APPROVED', '#34D399'],
      ]) +
      emailCallout('Be ready', EMAIL_CHECK_IN) +
      emailButton('View your team page', emailSiteUrl('/teams/' + encodeURIComponent(info.regId || ''))),
  });
}

function rejectedEmail(info) {
  return renderEmailLayout({
    preheader: 'Update on ' + info.teamName + "'s registration",
    kicker: 'Registration update',
    title: 'Not accepted',
    subtitle: info.teamName,
    accent: '#A1A1AA',
    body:
      emailPara('Captain <strong style="color:#FFFFFF;">' + escHtml(info.captainName) + '</strong>, after review we could not accept the registration for <strong style="color:#FFFFFF;">' + escHtml(info.teamName) + '</strong> at this time.') +
      emailInfoTable([
        ['Registration ID', escHtml(info.regId), EMAIL_RED],
        ['Reason', escHtml(info.reason)],
      ]) +
      emailPara('If you can fix the issue, you are welcome to register again while registration is open.') +
      emailButton('Register again', emailSiteUrl('/register')),
  });
}

function matchScheduledEmail(info) {
  const isFinal = /grand final/i.test(info.stageName || '');
  return renderEmailLayout({
    preheader: info.teamA + ' vs ' + info.teamB + ' — ' + info.date + ' ' + info.time,
    kicker: isFinal ? 'Championship series' : 'Match scheduled',
    title: isFinal ? 'Grand Final' : 'Match day',
    subtitle: info.stageName,
    accent: isFinal ? EMAIL_GOLD : EMAIL_RED,
    body:
      emailPara((info.captainName ? 'Captain <strong style="color:#FFFFFF;">' + escHtml(info.captainName) + '</strong>, your' : 'Your') + ' next match is official.') +
      emailVersus(info.teamA, info.teamB) +
      emailInfoTable([
        ['Stage', escHtml(info.stageName || 'Tournament match')],
        ['Round', escHtml(info.groupOrBracket || '')],
        ['Format', escHtml(info.format || 'BO3'), EMAIL_RED],
        ['Date', escHtml(info.date)],
        ['Time', escHtml(info.time) + ' <span style="color:#71717A;">(Sri Lanka time)</span>'],
      ]) +
      emailCallout('Check-in', EMAIL_CHECK_IN) +
      emailButton('View the schedule', emailSiteUrl('/matches')),
  });
}

function announcementEmail(info) {
  const paragraphs = escHtml(info.messageBody || '').split(/\n{2,}/).map(function (p) { return emailPara(p.replace(/\n/g, '<br>')); }).join('');
  const hasEvent = info.importantDate || info.importantTime;
  return renderEmailLayout({
    preheader: info.subject || 'Official announcement',
    kicker: 'Official announcement',
    title: info.subject || 'Announcement',
    body:
      emailPara('Hello <strong style="color:#FFFFFF;">' + escHtml(info.recipientName || 'Team Captain') + '</strong>,') +
      paragraphs +
      (hasEvent ? emailInfoTable([
        ['Date', escHtml(info.importantDate || '')],
        ['Time', info.importantTime ? escHtml(info.importantTime) + ' <span style="color:#71717A;">(Sri Lanka time)</span>' : ''],
      ]) : '') +
      emailButton('Open the website', emailSiteUrl('/')),
  });
}

/* ---------------- Admin emails ---------------- */

function sendAdminNotificationEmail(info) {
  const subject = 'New Whispers of War Registration — ' + info.teamName;
  const html = renderEmailLayout({
    preheader: info.teamName + ' registered',
    kicker: 'Admin alert',
    title: 'New registration',
    subtitle: info.teamName,
    body:
      emailInfoTable([
        ['Registration ID', escHtml(info.regId), EMAIL_RED],
        ['Team', escHtml(info.teamName)],
        ['Clan', escHtml(info.clanName)],
        ['Captain', escHtml(info.captainName)],
        ['Captain email', escHtml(info.captainEmail)],
        ['Captain phone', escHtml(info.captainPhone)],
        ['Submitted', escHtml(info.submittedAt)],
        ['Status', 'UNDER REVIEW', EMAIL_GOLD],
      ]) +
      emailButton('Review in the admin portal', emailSiteUrl('/admin/dashboard') || ('https://docs.google.com/spreadsheets/d/' + CONFIG.SPREADSHEET_ID + '/edit')),
  });
  sendEmailSafe(CONFIG.ADMIN_EMAIL, subject, '', {
    htmlBody: html,
    name: CONFIG.ORGANIZER_NAME,
    replyTo: isValidEmail(info.captainEmail) ? info.captainEmail : CONFIG.ADMIN_EMAIL,
  });
}

function sendAdminAlertEmail(params) {
  const subject = params.subject || 'Whispers of War — Tournament Admin Alert';
  const lines = params.lines || [];
  const rows = lines.map(function (line) {
    const i = String(line).indexOf(':');
    return i > 0 && i < 40 ? [String(line).slice(0, i).trim(), escHtml(String(line).slice(i + 1).trim())] : ['Note', escHtml(line)];
  });
  const html = renderEmailLayout({
    preheader: subject,
    kicker: 'Admin alert',
    title: params.title || 'Admin alert',
    body: emailInfoTable(rows) + emailButton('Open the admin portal', emailSiteUrl('/admin/dashboard')),
  });
  sendEmailSafe(CONFIG.ADMIN_EMAIL, subject, lines.join('\n'), { htmlBody: html });
}

/**
 * WHISPERS OF WAR — EMAIL TEMPLATES
 * One shared, email-client-safe layout (tables + inline styles) in the website's
 * black / crimson style. Logos are referenced as cid:wow-mark and cid:wow-wordmark;
 * the Apps Script backend attaches them to every email, so no image hosting is needed.
 */

export const OFFICIAL_SENDER_EMAIL = 'infinitylanka.lk@gmail.com';
export const OFFICIAL_ORGANIZER_NAME = 'Infinity LK Esports';

export interface GeneratedEmail {
  from: string;
  to: string;
  subject: string;
  htmlContent: string;
  textContent: string;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const RED = '#E11D2E';
const GOLD = '#F5C451';
const FONT = "Arial, Helvetica, sans-serif";
const IMPACT = "Impact, 'Anton', 'Arial Narrow Bold', 'Arial Black', sans-serif";

export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Public website address used for buttons in emails. */
export function siteUrl(path = ''): string {
  let origin = '';
  try {
    const env = (import.meta as unknown as { env?: Record<string, string> }).env;
    origin = (env?.VITE_PUBLIC_SITE_URL || '').trim();
  } catch {
    origin = '';
  }
  if (!origin && typeof window !== 'undefined' && window.location?.origin) {
    // A local address (this computer) is useless to captains, so no button is shown until
    // the site has a public address (set VITE_PUBLIC_SITE_URL, or open the admin on the live site).
    const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0|192\.168\.|10\.)/i.test(window.location.origin);
    if (!local) origin = window.location.origin;
  }
  origin = origin.replace(/\/+$/, '');
  return origin ? origin + path : '';
}

/** Only real web links are allowed as images in email (no data: URIs). */
function safeImg(url?: string): string {
  return url && /^https:\/\//i.test(url) ? url : '';
}

function infoTable(rows: Array<[string, string, string?]>): string {
  const body = rows
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(
      ([label, value, color], i, all) => `
      <tr>
        <td style="padding:12px 14px;border-left:3px solid ${RED};background:#111113;${i < all.length - 1 ? 'border-bottom:1px solid #1C1C1F;' : ''}font-family:${FONT};font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#8A8A93;width:38%;vertical-align:top;">${esc(label)}</td>
        <td style="padding:12px 14px;background:#111113;${i < all.length - 1 ? 'border-bottom:1px solid #1C1C1F;' : ''}font-family:${FONT};font-size:14px;font-weight:bold;color:${color || '#FFFFFF'};vertical-align:top;">${value}</td>
      </tr>`
    )
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:22px 0;">${body}</table>`;
}

function callout(title: string, html: string, accent = RED): string {
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0;">
    <tr><td style="padding:16px 18px;background:#140708;border:1px solid #2A0D10;border-left:3px solid ${accent};font-family:${FONT};font-size:13px;line-height:1.65;color:#D4D4D8;">
      <div style="font-size:11px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;color:${accent};margin-bottom:6px;">${esc(title)}</div>
      ${html}
    </td></tr>
  </table>`;
}

function para(html: string): string {
  return `<p style="margin:0 0 14px 0;font-family:${FONT};font-size:15px;line-height:1.65;color:#B4B4BC;">${html}</p>`;
}

/** "Team A  VS  Team B" block, optionally with a final score and a winner. */
function versus(teamA: string, teamB: string, opts: { scoreA?: string; scoreB?: string; winner?: 'A' | 'B' } = {}): string {
  const hasScore = opts.scoreA !== undefined && opts.scoreB !== undefined;
  const side = (name: string, score: string | undefined, win: boolean, align: 'left' | 'right') => `
    <td width="42%" align="${align}" style="padding:20px 16px;background:${win ? '#2A070B' : '#111113'};border-top:3px solid ${win ? RED : '#1C1C1F'};vertical-align:middle;">
      ${win ? `<div style="font-family:${FONT};font-size:10px;font-weight:bold;letter-spacing:3px;color:${RED};margin-bottom:6px;">WINNER</div>` : ''}
      <div style="font-family:${IMPACT};font-size:24px;line-height:1.05;text-transform:uppercase;color:${win || !hasScore ? '#FFFFFF' : '#8A8A93'};">${esc(name)}</div>
      ${hasScore ? `<div style="font-family:${IMPACT};font-size:56px;line-height:1;margin-top:10px;color:${win ? '#FFFFFF' : '#52525B'};">${esc(score)}</div>` : ''}
    </td>`;
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:24px 0;">
    <tr>
      ${side(teamA, opts.scoreA, opts.winner === 'A', 'left')}
      <td width="16%" align="center" style="background:#0B0B0B;vertical-align:middle;">
        <div style="display:inline-block;background:${RED};color:#FFFFFF;font-family:${IMPACT};font-size:20px;padding:8px 12px;">VS</div>
      </td>
      ${side(teamB, opts.scoreB, opts.winner === 'B', 'right')}
    </tr>
  </table>`;
}

function button(label: string, url: string): string {
  if (!url) return '';
  return `
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 6px 0;">
    <tr><td style="background:${RED};">
      <a href="${esc(url)}" style="display:inline-block;padding:15px 30px;font-family:${FONT};font-size:13px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;color:#FFFFFF;text-decoration:none;">${esc(label)} &#8599;</a>
    </td></tr>
  </table>`;
}

interface LayoutOptions {
  preheader: string;
  kicker: string;
  title: string;
  body: string;
  accent?: string;
  /** Extra line under the title (e.g. team name) */
  subtitle?: string;
}

/** Shared email shell: red header band with the W mark, big headline, content, wordmark footer. */
export function renderEmailLayout({ preheader, kicker, title, body, accent = RED, subtitle }: LayoutOptions): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#050505;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#050505;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#050505;">
  <tr><td align="center" style="padding:24px 10px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#0B0B0B;border:1px solid #1C1C1F;">

      <!-- Header band -->
      <tr><td style="background-color:#7F0E18;background-image:linear-gradient(120deg,#E11D2E 0%,#9B0F1B 45%,#1A0306 100%);padding:18px 24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          <td width="52" style="vertical-align:middle;"><img src="cid:wow-mark" width="36" height="50" alt="W" style="display:block;border:0;"></td>
          <td style="vertical-align:middle;padding-left:10px;">
            <div style="font-family:${FONT};font-size:15px;font-weight:bold;letter-spacing:3px;color:#FFFFFF;">WHISPERS OF WAR</div>
            <div style="font-family:${FONT};font-size:10px;font-weight:bold;letter-spacing:4px;color:#FFD5D8;margin-top:3px;">INFINITY LK ESPORTS</div>
          </td>
          <td align="right" style="vertical-align:middle;font-family:${FONT};font-size:10px;font-weight:bold;letter-spacing:3px;color:#FFFFFF;">MLBB 2026</td>
        </tr></table>
      </td></tr>

      <!-- Headline -->
      <tr><td style="padding:34px 28px 6px 28px;">
        <div style="font-family:${FONT};font-size:12px;font-weight:bold;letter-spacing:4px;text-transform:uppercase;color:${accent};">${esc(kicker)}</div>
        <div style="font-family:${IMPACT};font-size:42px;line-height:1;text-transform:uppercase;color:#FFFFFF;margin-top:10px;">${esc(title)}</div>
        ${subtitle ? `<div style="font-family:${FONT};font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#8A8A93;margin-top:10px;">${esc(subtitle)}</div>` : ''}
        <div style="width:56px;height:3px;background-color:${accent};margin-top:18px;line-height:3px;font-size:0;">&nbsp;</div>
      </td></tr>

      <!-- Body -->
      <tr><td style="padding:20px 28px 34px 28px;">${body}</td></tr>

      <!-- Footer -->
      <tr><td align="center" style="padding:26px 28px;background-color:#070707;border-top:1px solid #1C1C1F;">
        <img src="cid:wow-wordmark" width="150" height="81" alt="Whispers of War" style="display:block;border:0;margin:0 auto 12px auto;">
        <div style="font-family:${FONT};font-size:11px;line-height:1.7;color:#71717A;">
          Official tournament email from ${OFFICIAL_ORGANIZER_NAME} · Sri Lanka<br>
          Questions? Just reply to this email.
        </div>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

function finish(to: string, subject: string, html: string, text: string): GeneratedEmail {
  return { from: OFFICIAL_SENDER_EMAIL, to, subject, htmlContent: html, textContent: text.trim() };
}

function parseScore(finalScore: string): [string, string] | null {
  const m = String(finalScore || '').match(/(\d+)\s*[-–:]\s*(\d+)/);
  return m ? [m[1], m[2]] : null;
}

const CHECK_IN_HTML =
  'Be ready in the match lobby at the <strong style="color:#FFFFFF;">scheduled time</strong>. A team that cannot field its lineup within 10 minutes may lose by walkover. Play on your registered accounts.';

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

export function generateRegistrationReceivedEmail(params: {
  captainName: string;
  captainEmail: string;
  teamName: string;
  registrationId: string;
}): GeneratedEmail {
  const { captainName, captainEmail, teamName, registrationId } = params;
  const subject = 'Whispers of War — Registration Received & Under Review';
  const body = [
    para(`Captain <strong style="color:#FFFFFF;">${esc(captainName)}</strong>, your squad has been received. Our referees are now verifying your roster and MLBB IDs.`),
    infoTable([
      ['Team', esc(teamName)],
      ['Registration ID', esc(registrationId), RED],
      ['Status', 'UNDER REVIEW', GOLD],
    ]),
    para('You will get another email as soon as your registration is approved.'),
    button('Read the rules', siteUrl('/rules')),
  ].join('');
  const html = renderEmailLayout({ preheader: `${teamName} is under review`, kicker: 'Registration received', title: 'Under review', subtitle: teamName, body });
  const text = `WHISPERS OF WAR — REGISTRATION RECEIVED\n\nCaptain ${captainName}, your squad ${teamName} (${registrationId}) has been received and is under review.\nYou will get another email once it is approved.`;
  return finish(captainEmail, subject, html, text);
}

export function generateApprovalEmail(params: {
  captainName: string;
  captainEmail: string;
  teamName: string;
  teamLogoUrl?: string;
  registrationId: string;
}): GeneratedEmail {
  const { captainName, captainEmail, teamName, registrationId } = params;
  const subject = 'Whispers of War — Registration Accepted';
  const body = [
    para(`Captain <strong style="color:#FFFFFF;">${esc(captainName)}</strong>, your roster has been verified. <strong style="color:#FFFFFF;">${esc(teamName)}</strong> is officially in Whispers of War.`),
    infoTable([
      ['Team', esc(teamName)],
      ['Registration ID', esc(registrationId), RED],
      ['Status', 'APPROVED', '#34D399'],
      ['Next', 'Group draw — announced once all squads are locked'],
    ]),
    callout('Be ready', CHECK_IN_HTML),
    button('View your team page', siteUrl(`/teams/${encodeURIComponent(registrationId)}`)),
  ].join('');
  const html = renderEmailLayout({ preheader: `${teamName} is approved for Whispers of War`, kicker: 'Registration accepted', title: "You're in", subtitle: teamName, body });
  const text = `WHISPERS OF WAR — REGISTRATION ACCEPTED\n\nCaptain ${captainName}, ${teamName} (${registrationId}) is officially approved.\nThe group draw will be announced once all squads are locked.`;
  return finish(captainEmail, subject, html, text);
}

export function generateGroupAssignmentEmail(params: {
  captainName: string;
  captainEmail: string;
  teamName: string;
  teamLogoUrl?: string;
  registrationId: string;
  group: 'A' | 'B' | 'C' | 'D';
  groupMembers?: string[];
}): GeneratedEmail {
  const { captainName, captainEmail, teamName, group, groupMembers = [] } = params;
  const subject = `Whispers of War — Official Group Draw Announced: Group ${group}`;
  const members = groupMembers.length
    ? infoTable(
        groupMembers.map((m, i) => [`Squad ${i + 1}`, esc(m) + (m === teamName ? ' &nbsp;<span style="color:#E11D2E;">(YOU)</span>' : '')] as [string, string])
      )
    : '';
  const body = [
    para(`Captain <strong style="color:#FFFFFF;">${esc(captainName)}</strong>, the draw is done. <strong style="color:#FFFFFF;">${esc(teamName)}</strong> plays in:`),
    `<div style="margin:18px 0 4px 0;"><span style="display:inline-block;background:${RED};color:#FFFFFF;font-family:${IMPACT};font-size:46px;line-height:1;padding:12px 22px;">GROUP ${esc(group)}</span></div>`,
    members ? `<div style="font-family:${FONT};font-size:11px;font-weight:bold;letter-spacing:3px;color:#8A8A93;margin-top:22px;">YOUR GROUP</div>${members}` : '',
    para('Every squad plays each team in its group once (BO1). The top 2 advance to the knockout stage.'),
    button('View the fixtures', siteUrl('/matches')),
  ].join('');
  const html = renderEmailLayout({ preheader: `${teamName} is in Group ${group}`, kicker: 'Official group draw', title: `Group ${group}`, subtitle: teamName, body });
  const text = `WHISPERS OF WAR — GROUP DRAW\n\nCaptain ${captainName}, ${teamName} is in Group ${group}.\n${groupMembers.length ? 'Your group: ' + groupMembers.join(', ') : ''}`;
  return finish(captainEmail, subject, html, text);
}

export function generateRejectionEmail(params: {
  captainName: string;
  captainEmail: string;
  teamName: string;
  registrationId: string;
  reason: string;
  customNote?: string;
}): GeneratedEmail {
  const { captainName, captainEmail, teamName, registrationId, reason, customNote } = params;
  const subject = 'Whispers of War — Registration Update';
  const body = [
    para(`Captain <strong style="color:#FFFFFF;">${esc(captainName)}</strong>, after review we could not accept the registration for <strong style="color:#FFFFFF;">${esc(teamName)}</strong> at this time.`),
    infoTable([
      ['Registration ID', esc(registrationId), RED],
      ['Reason', esc(reason)],
      ['Note', customNote ? esc(customNote) : ''],
    ]),
    para('If you can fix the issue, you are welcome to register again while registration is open. Reply to this email if you have questions.'),
    button('Register again', siteUrl('/register')),
  ].join('');
  const html = renderEmailLayout({ preheader: `Update on ${teamName}'s registration`, kicker: 'Registration update', title: 'Not accepted', subtitle: teamName, body, accent: '#A1A1AA' });
  const text = `WHISPERS OF WAR — REGISTRATION UPDATE\n\nCaptain ${captainName}, the registration for ${teamName} (${registrationId}) was not accepted.\nReason: ${reason}${customNote ? `\nNote: ${customNote}` : ''}`;
  return finish(captainEmail, subject, html, text);
}

export function generateDisqualificationEmail(params: {
  captainName: string;
  captainEmail: string;
  teamName: string;
  registrationId: string;
  reason?: string;
}): GeneratedEmail {
  const { captainName, captainEmail, teamName, registrationId, reason } = params;
  const subject = `Whispers of War — Official Disqualification Notice: ${teamName}`;
  const body = [
    para(`Captain <strong style="color:#FFFFFF;">${esc(captainName)}</strong>, the tournament committee has disqualified <strong style="color:#FFFFFF;">${esc(teamName)}</strong> from Whispers of War.`),
    infoTable([
      ['Registration ID', esc(registrationId), RED],
      ['Reason', esc(reason || 'Violation of the official tournament rules')],
      ['Status', 'DISQUALIFIED', RED],
    ]),
    para('If you believe this is a mistake, reply to this email to appeal. Referee decisions are final once an appeal is reviewed.'),
  ].join('');
  const html = renderEmailLayout({ preheader: `${teamName} has been disqualified`, kicker: 'Official notice', title: 'Disqualified', subtitle: teamName, body });
  const text = `WHISPERS OF WAR — DISQUALIFICATION NOTICE\n\nCaptain ${captainName}, ${teamName} (${registrationId}) has been disqualified.\nReason: ${reason || 'Violation of the official tournament rules'}\nReply to this email to appeal.`;
  return finish(captainEmail, subject, html, text);
}

export function generateMatchScheduledEmail(params: {
  captainName?: string;
  captainEmail: string;
  teamA: string;
  teamB: string;
  stageName?: string;
  groupOrBracket?: string;
  format?: string;
  date: string;
  time: string;
  venue?: string;
}): GeneratedEmail {
  const { captainName, captainEmail, teamA, teamB, stageName, groupOrBracket, format = 'BO3', date, time } = params;
  const isFinal = /grand final/i.test(stageName || '');
  const subject = isFinal ? '🏆 Whispers of War — The Grand Final Is Set' : '📅 Whispers of War — Your Match Has Been Scheduled';
  const body = [
    para(`${captainName ? `Captain <strong style="color:#FFFFFF;">${esc(captainName)}</strong>, your` : 'Your'} next match is official.`),
    versus(teamA, teamB),
    infoTable([
      ['Stage', esc(stageName || 'Tournament match')],
      ['Round', esc(groupOrBracket || '')],
      ['Format', esc(format), RED],
      ['Date', esc(date)],
      ['Time', `${esc(time)} <span style="color:#71717A;">(Sri Lanka time)</span>`],
    ]),
    callout('Check-in', CHECK_IN_HTML),
    button('View the schedule', siteUrl('/matches')),
  ].join('');
  const html = renderEmailLayout({
    preheader: `${teamA} vs ${teamB} — ${date} ${time}`,
    kicker: isFinal ? 'Championship series' : 'Match scheduled',
    title: isFinal ? 'Grand Final' : 'Match day',
    subtitle: stageName,
    body,
    accent: isFinal ? GOLD : RED,
  });
  const text = `WHISPERS OF WAR — MATCH SCHEDULED\n\n${teamA} vs ${teamB}\nStage: ${stageName || ''} ${groupOrBracket || ''}\nFormat: ${format}\nDate: ${date}\nTime: ${time} (Sri Lanka time)\n\nBe ready at the scheduled time. The maximum waiting period is 10 minutes.`;
  return finish(captainEmail, subject, html, text);
}

export function generateWinnerEmail(params: {
  captainName: string;
  captainEmail: string;
  teamName: string;
  opponentName: string;
  finalScore: string;
  stage: string;
  date: string;
  teamLogoUrl?: string;
}): GeneratedEmail {
  const { captainName, captainEmail, teamName, opponentName, finalScore, stage, date } = params;
  const champion = /grand final/i.test(stage || '');
  const sc = parseScore(finalScore);
  const subject = champion ? '🏆 Champions! You Won Whispers of War 2026' : '🏆 You Won Your Match — Whispers of War';
  const body = [
    para(
      champion
        ? `Captain <strong style="color:#FFFFFF;">${esc(captainName)}</strong> — you did it. <strong style="color:#FFFFFF;">${esc(teamName)}</strong> won the Grand Final and are the <strong style="color:${GOLD};">Whispers of War 2026 champions</strong>.`
        : `Captain <strong style="color:#FFFFFF;">${esc(captainName)}</strong>, great game. <strong style="color:#FFFFFF;">${esc(teamName)}</strong> took the win.`
    ),
    versus(teamName, opponentName, sc ? { scoreA: sc[0], scoreB: sc[1], winner: 'A' } : { winner: 'A' }),
    infoTable([
      ['Stage', esc(stage)],
      ['Final score', esc(finalScore), RED],
      ['Date', esc(date)],
    ]),
    champion
      ? callout('Champions', 'The tournament team will contact you about the trophy and prizes. Congratulations from everyone at Infinity LK Esports.', GOLD)
      : para('Standings and the bracket are updated on the website.'),
    button(champion ? 'See the final bracket' : 'View standings', siteUrl(champion ? '/brackets' : '/standings')),
  ].join('');
  const html = renderEmailLayout({
    preheader: `${teamName} ${finalScore} ${opponentName}`,
    kicker: champion ? 'Whispers of War 2026' : 'Match result',
    title: champion ? 'Champions' : 'Victory',
    subtitle: teamName,
    body,
    accent: champion ? GOLD : RED,
  });
  const text = `WHISPERS OF WAR — ${champion ? 'CHAMPIONS' : 'VICTORY'}\n\n${teamName} ${finalScore} ${opponentName}\nStage: ${stage}\nDate: ${date}`;
  return finish(captainEmail, subject, html, text);
}

export function generateLoserEmail(params: {
  captainName: string;
  captainEmail: string;
  teamName: string;
  opponentName: string;
  finalScore: string;
  stage: string;
  date: string;
  teamLogoUrl?: string;
}): GeneratedEmail {
  const { captainName, captainEmail, teamName, opponentName, finalScore, stage, date } = params;
  const runnerUp = /grand final/i.test(stage || '');
  const sc = parseScore(finalScore);
  const subject = runnerUp ? '🥈 Runners-up — Whispers of War 2026' : '⚔ Match Result — Whispers of War';
  const body = [
    para(
      runnerUp
        ? `Captain <strong style="color:#FFFFFF;">${esc(captainName)}</strong>, <strong style="color:#FFFFFF;">${esc(teamName)}</strong> fought all the way to the Grand Final and finished as <strong style="color:#FFFFFF;">runners-up</strong>. An incredible run.`
        : `Captain <strong style="color:#FFFFFF;">${esc(captainName)}</strong>, this one went to <strong style="color:#FFFFFF;">${esc(opponentName)}</strong>. Thank you for a hard-fought match.`
    ),
    versus(teamName, opponentName, sc ? { scoreA: sc[0], scoreB: sc[1], winner: 'B' } : { winner: 'B' }),
    infoTable([
      ['Stage', esc(stage)],
      ['Final score', esc(finalScore), RED],
      ['Date', esc(date)],
    ]),
    para('Check the website to see where your squad stands.'),
    button('View standings', siteUrl(runnerUp ? '/brackets' : '/standings')),
  ].join('');
  const html = renderEmailLayout({
    preheader: `${teamName} ${finalScore} ${opponentName}`,
    kicker: runnerUp ? 'Whispers of War 2026' : 'Match result',
    title: runnerUp ? 'Runners-up' : 'Match result',
    subtitle: teamName,
    body,
    accent: runnerUp ? '#D4D4D8' : RED,
  });
  const text = `WHISPERS OF WAR — MATCH RESULT\n\n${teamName} ${finalScore} ${opponentName}\nStage: ${stage}\nDate: ${date}`;
  return finish(captainEmail, subject, html, text);
}

export function generateAnnouncementEmail(params: {
  toEmail?: string;
  captainEmail?: string;
  recipientName?: string;
  captainName?: string;
  teamName?: string;
  subject: string;
  messageBody: string;
  importantDate?: string;
  importantTime?: string;
  venue?: string;
  attachmentName?: string;
}): GeneratedEmail {
  const toEmail = params.toEmail || params.captainEmail || '';
  const recipientName = params.recipientName || params.captainName || 'Team Captain';
  const { teamName, subject, messageBody, importantDate, importantTime, attachmentName } = params;
  const bodyHtml = esc(messageBody)
    .split(/\n{2,}/)
    .map((p) => para(p.replace(/\n/g, '<br>')))
    .join('');
  const hasEvent = Boolean(importantDate || importantTime || attachmentName);
  const body = [
    para(`Hello <strong style="color:#FFFFFF;">${esc(recipientName)}</strong>${teamName ? ` (${esc(teamName)})` : ''},`),
    bodyHtml,
    hasEvent
      ? infoTable([
          ['Date', esc(importantDate || '')],
          ['Time', importantTime ? `${esc(importantTime)} <span style="color:#71717A;">(Sri Lanka time)</span>` : ''],
          ['Attachment', esc(attachmentName || '')],
        ])
      : '',
    button('Open the website', siteUrl('/')),
  ].join('');
  const html = renderEmailLayout({ preheader: subject, kicker: 'Official announcement', title: subject, body });
  const text = `WHISPERS OF WAR — ${subject}\n\nHello ${recipientName},\n\n${messageBody}${importantDate ? `\n\nDate: ${importantDate}` : ''}${importantTime ? `\nTime: ${importantTime}` : ''}`;
  return finish(toEmail, subject, html, text);
}

export function generateAdminAlertEmail(params: {
  subject: string;
  title: string;
  lines: string[];
  actionUrl?: string;
  actionLabel?: string;
}): GeneratedEmail {
  const { subject, title, lines, actionUrl, actionLabel = 'Open the admin portal' } = params;
  const rows = lines.map((line) => {
    const i = line.indexOf(':');
    return i > 0 && i < 40
      ? ([line.slice(0, i).trim(), esc(line.slice(i + 1).trim())] as [string, string])
      : (['Note', esc(line)] as [string, string]);
  });
  const body = [infoTable(rows), button(actionLabel, actionUrl || siteUrl('/admin/dashboard'))].join('');
  const html = renderEmailLayout({ preheader: subject, kicker: 'Admin alert', title, body });
  const text = `WHISPERS OF WAR — ${title}\n\n${lines.join('\n')}${actionUrl ? `\n\n${actionUrl}` : ''}`;
  return finish(OFFICIAL_SENDER_EMAIL, subject, html, text);
}

/** Replaces cid: logo references with site images, for previewing emails inside the website. */
export function previewEmailHtml(html: string): string {
  return String(html || '')
    .replace(/cid:wow-mark/g, '/assets/brand/wow-mark.png')
    .replace(/cid:wow-wordmark/g, '/assets/brand/wow-wordmark-white.png');
}

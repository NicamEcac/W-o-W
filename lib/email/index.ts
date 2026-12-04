/**
 * WHISPERS OF WAR — EMAIL NOTIFICATION SYSTEM (Part 6)
 * Generates official tournament correspondence from Infinity LK Esports (infinitylanka.lk@gmail.com).
 * Enforces Requirements 10 (Rejection) and 11 (Approval).
 */

import { EmailLogEntry } from '@/types/admin';

export const OFFICIAL_SENDER_EMAIL = 'infinitylanka.lk@gmail.com';
export const OFFICIAL_ORGANIZER_NAME = 'Infinity LK Esports';

/**
 * Generates official approval notification email
 */
export function generateApprovalEmail(params: {
  captainName: string;
  captainEmail: string;
  teamName: string;
  teamLogoUrl?: string;
  registrationId: string;
  group?: string;
}): {
  from: string;
  to: string;
  subject: string;
  htmlContent: string;
  textContent: string;
} {
  const {
    captainName,
    captainEmail,
    teamName,
    teamLogoUrl,
    registrationId,
    group = 'A',
  } = params;

  const subject = 'Whispers of War — Registration Accepted';

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0A0A; color: #E4E4E7; margin: 0; padding: 24px; }
    .container { max-width: 600px; margin: 0 auto; background: #121212; border: 1px solid #27272A; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #1C0608 0%, #0D0D0D 100%); padding: 32px 24px; text-align: center; border-bottom: 2px solid #C1121F; }
    .badge { display: inline-block; padding: 4px 12px; background: rgba(193, 18, 31, 0.2); border: 1px solid #E63946; color: #E63946; border-radius: 20px; font-size: 11px; font-weight: bold; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 12px; }
    .title { color: #FFFFFF; font-size: 24px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: 1px; }
    .content { padding: 32px 24px; }
    .status-card { background: #18181B; border: 1px solid #3F3F46; border-radius: 12px; padding: 20px; margin: 20px 0; }
    .status-badge { display: inline-block; padding: 6px 14px; background: rgba(16, 185, 129, 0.15); border: 1px solid #10B981; color: #34D399; border-radius: 8px; font-weight: 800; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #27272A; font-size: 13px; }
    .info-label { color: #A1A1AA; }
    .info-value { color: #FFFFFF; font-weight: 600; }
    .reminder-box { background: rgba(193, 18, 31, 0.08); border-left: 4px solid #E63946; padding: 16px; border-radius: 4px; margin-top: 24px; font-size: 13px; line-height: 1.6; color: #D4D4D8; }
    .footer { padding: 24px; text-align: center; border-top: 1px solid #27272A; font-size: 11px; color: #71717A; background: #0A0A0A; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="badge">OFFICIAL VERIFICATION NOTICE</div>
      <h1 class="title">WHISPERS OF WAR</h1>
    </div>
    <div class="content">
      <p>Dear Captain <strong>${captainName}</strong>,</p>
      <p>Congratulations! Your squad's registration for the <strong>Whispers of War MLBB Championship</strong> has been officially reviewed and accepted by the tournament committee.</p>

      <div class="status-card">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;">
          <div>
            <div style="font-size: 11px; color: #A1A1AA; text-transform: uppercase; font-weight: bold;">Status</div>
            <span class="status-badge">APPROVED</span>
          </div>
          ${
            teamLogoUrl
              ? `<img src="${teamLogoUrl}" alt="${teamName}" style="width: 48px; height: 48px; border-radius: 8px; object-fit: cover; border: 1px solid #3F3F46;" />`
              : ''
          }
        </div>

        <div class="info-row">
          <span class="info-label">Team Name:</span>
          <span class="info-value">${teamName}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Registration ID:</span>
          <span class="info-value" style="color: #E63946; font-family: monospace;">${registrationId}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Assigned Group:</span>
          <span class="info-value">GROUP ${group}</span>
        </div>
        <div class="info-row" style="border-bottom: none;">
          <span class="info-label">Lineup:</span>
          <span class="info-value">7 Players (5 Starters + 2 Substitutes) Verified</span>
        </div>
      </div>

      <div class="reminder-box">
        <strong style="color: #FFFFFF; display: block; margin-bottom: 6px;">Tournament Reminders:</strong>
        • All players must join the official Infinity LK Esports tournament Discord voice channel at least 15 minutes before their scheduled match time.<br/>
        • In-Game Names (IGN) and Server IDs must match registered documentation strictly.<br/>
        • Ensure all devices are charged and stable internet connections are established prior to draft bans.
      </div>

      <p style="margin-top: 24px; font-size: 13px; color: #A1A1AA;">
        If you have any operational questions, reply directly to this email or reach out to the tournament referees on Discord.
      </p>
    </div>
    <div class="footer">
      <strong>Infinity LK Esports</strong><br/>
      Whispers of War Official Tournament Administration • Sri Lanka<br/>
      Official Sender: ${OFFICIAL_SENDER_EMAIL}
    </div>
  </div>
</body>
</html>
  `.trim();

  const textContent = `
WHISPERS OF WAR — REGISTRATION ACCEPTED
Infinity LK Esports (${OFFICIAL_SENDER_EMAIL})

Dear Captain ${captainName},

Congratulations! Your squad's registration for the Whispers of War MLBB Championship has been officially reviewed and accepted.

Status: APPROVED
Team Name: ${teamName}
Registration ID: ${registrationId}
Assigned Group: GROUP ${group}

Tournament Reminders:
• Check in to the designated tournament voice lobby 15 minutes prior to match schedule.
• In-Game Names (IGN) and Server IDs must strictly match registration verification.
• Official draft protocol and anti-cheat policies are in effect.

Best of luck on the battlefield,
Infinity LK Esports Tournament Administration
  `.trim();

  return {
    from: OFFICIAL_SENDER_EMAIL,
    to: captainEmail,
    subject,
    htmlContent,
    textContent,
  };
}

/**
 * Generates official rejection notification email
 * Strictly adheres to Requirement 10:
 * - From: infinitylanka.lk@gmail.com
 * - Subject: Whispers of War — Registration Update
 * - Team Name, Registration ID, Status: REJECTED, Reason: {ADMIN REASON}
 * - Message: "The team may correct the issue and apply again while registration remains open and slots are available."
 * - Respectful, non-insulting tone.
 */
export function generateRejectionEmail(params: {
  captainName: string;
  captainEmail: string;
  teamName: string;
  registrationId: string;
  reason: string;
  customNote?: string;
}): {
  from: string;
  to: string;
  subject: string;
  htmlContent: string;
  textContent: string;
} {
  const { captainName, captainEmail, teamName, registrationId, reason, customNote } =
    params;

  const subject = 'Whispers of War — Registration Update';

  const fullReason = customNote ? `${reason} (${customNote})` : reason;

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0A0A; color: #E4E4E7; margin: 0; padding: 24px; }
    .container { max-width: 600px; margin: 0 auto; background: #121212; border: 1px solid #27272A; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #1A1A1A 0%, #0D0D0D 100%); padding: 32px 24px; text-align: center; border-bottom: 2px solid #3F3F46; }
    .badge { display: inline-block; padding: 4px 12px; background: rgba(255, 255, 255, 0.05); border: 1px solid #3F3F46; color: #A1A1AA; border-radius: 20px; font-size: 11px; font-weight: bold; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 12px; }
    .title { color: #FFFFFF; font-size: 24px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: 1px; }
    .content { padding: 32px 24px; }
    .status-card { background: #18181B; border: 1px solid #3F3F46; border-radius: 12px; padding: 20px; margin: 20px 0; }
    .status-badge { display: inline-block; padding: 6px 14px; background: rgba(239, 68, 68, 0.15); border: 1px solid #EF4444; color: #F87171; border-radius: 8px; font-weight: 800; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #27272A; font-size: 13px; }
    .info-label { color: #A1A1AA; }
    .info-value { color: #FFFFFF; font-weight: 600; }
    .reason-box { background: rgba(239, 68, 68, 0.08); border-left: 4px solid #EF4444; padding: 16px; border-radius: 4px; margin: 20px 0; }
    .guidance-box { background: rgba(255, 255, 255, 0.03); border: 1px dashed #3F3F46; padding: 16px; border-radius: 8px; margin-top: 20px; font-size: 13px; line-height: 1.6; color: #D4D4D8; }
    .footer { padding: 24px; text-align: center; border-top: 1px solid #27272A; font-size: 11px; color: #71717A; background: #0A0A0A; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="badge">REGISTRATION REVIEW</div>
      <h1 class="title">WHISPERS OF WAR</h1>
    </div>
    <div class="content">
      <p>Dear Captain <strong>${captainName}</strong>,</p>
      <p>Thank you for your interest in participating in the <strong>Whispers of War MLBB Championship</strong>. The tournament administration has completed the preliminary review of your submitted registration.</p>

      <div class="status-card">
        <div style="margin-bottom: 16px;">
          <div style="font-size: 11px; color: #A1A1AA; text-transform: uppercase; font-weight: bold; margin-bottom: 4px;">Review Outcome</div>
          <span class="status-badge">REJECTED</span>
        </div>

        <div class="info-row">
          <span class="info-label">Team Name:</span>
          <span class="info-value">${teamName}</span>
        </div>
        <div class="info-row" style="border-bottom: none;">
          <span class="info-label">Registration ID:</span>
          <span class="info-value" style="font-family: monospace;">${registrationId}</span>
        </div>
      </div>

      <div class="reason-box">
        <div style="font-size: 11px; color: #F87171; text-transform: uppercase; font-weight: bold; margin-bottom: 4px;">Reason for Rejection:</div>
        <div style="color: #FFFFFF; font-weight: 700; font-size: 14px;">${fullReason}</div>
      </div>

      <div class="guidance-box">
        <strong style="color: #FFFFFF; display: block; margin-bottom: 6px;">Next Steps:</strong>
        The team may correct the issue and apply again while registration remains open and slots are available.
      </div>

      <p style="margin-top: 24px; font-size: 13px; color: #A1A1AA;">
        Should you need clarification regarding your submission details, feel free to reply to this email.
      </p>
    </div>
    <div class="footer">
      <strong>Infinity LK Esports</strong><br/>
      Whispers of War Official Tournament Administration • Sri Lanka<br/>
      Official Sender: ${OFFICIAL_SENDER_EMAIL}
    </div>
  </div>
</body>
</html>
  `.trim();

  const textContent = `
WHISPERS OF WAR — REGISTRATION UPDATE
Infinity LK Esports (${OFFICIAL_SENDER_EMAIL})

Dear Captain ${captainName},

Thank you for your interest in participating in the Whispers of War MLBB Championship. 

Team Name: ${teamName}
Registration ID: ${registrationId}
Status: REJECTED

Reason:
${fullReason}

Message:
The team may correct the issue and apply again while registration remains open and slots are available.

Sincerely,
Infinity LK Esports Tournament Administration
  `.trim();

  return {
    from: OFFICIAL_SENDER_EMAIL,
    to: captainEmail,
    subject,
    htmlContent,
    textContent,
  };
}

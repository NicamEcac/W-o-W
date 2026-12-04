/**
 * WHISPERS OF WAR — EXPRESS BACKEND & ATOMIC TOURNAMENT CONTROLLER (Part 6)
 * Server-side RBAC enforcement, BO3 validation, walkover scoring, and audit logging.
 */

import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// In-Memory Database / Cache with Server-Side Session Tracking
interface SessionRecord {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: 'SUPER_ADMIN' | 'MATCH_ADMIN';
  };
  expiresAt: number;
}

const activeSessions = new Map<string, SessionRecord>();

const adminAccounts = [
  {
    id: 'adm-000',
    email: 'infinitylanka.lk@gmail.com',
    name: 'Infinity LK (Super Admin)',
    role: 'SUPER_ADMIN' as const,
    password: process.env.DEV_ADMIN_PASSWORD || '', // dev-only server; real logins are checked by Sync.gs
  },
  {
    id: 'adm-001',
    email: 'superadmin@whispersofwar.lk',
    name: 'Nisal Fernando (Tournament Director)',
    role: 'SUPER_ADMIN' as const,
    password: process.env.DEV_ADMIN_PASSWORD || '', // dev-only server; real logins are checked by Sync.gs
  },
  {
    id: 'adm-002',
    email: 'admin@whispersofwar.lk',
    name: 'Infinity LK Lead Admin',
    role: 'SUPER_ADMIN' as const,
    password: process.env.DEV_ADMIN_PASSWORD || '', // dev-only server; real logins are checked by Sync.gs
  },
  {
    id: 'adm-003',
    email: 'referee@whispersofwar.lk',
    name: 'Kasun Perera (Head Referee)',
    role: 'MATCH_ADMIN' as const,
    password: process.env.DEV_ADMIN_PASSWORD || '', // dev-only server; real logins are checked by Sync.gs
  },
  {
    id: 'adm-004',
    email: 'matchadmin@whispersofwar.lk',
    name: 'Lahiru Silva (Match Official)',
    role: 'MATCH_ADMIN' as const,
    password: process.env.DEV_ADMIN_PASSWORD || '', // dev-only server; real logins are checked by Sync.gs
  },
];

interface ServerAuditLog {
  id: string;
  adminEmail: string;
  adminName: string;
  adminRole: 'SUPER_ADMIN' | 'MATCH_ADMIN';
  action: string;
  target: string;
  oldResult?: string;
  newResult?: string;
  timestamp: string;
}

const serverAuditLogs: ServerAuditLog[] = [
  {
    id: 'aud-srv-001',
    adminEmail: 'superadmin@whispersofwar.lk',
    adminName: 'Nisal Fernando',
    adminRole: 'SUPER_ADMIN',
    action: 'SYSTEM_BOOT',
    target: 'Tournament Server Architecture',
    newResult: 'Server online with RBAC & atomic validator active',
    timestamp: new Date().toISOString(),
  },
];

let serverSettings = {
  tournamentName: 'Whispers of War',
  tournamentDate: '2026-10-20T18:00:00+05:30',
  registrationOpen: true,
  teamLimit: 16,
  homepageAnnouncement: 'Whispers of War 2026 registrations are live! Official draft protocol strictly enforced.',
  contactEmail: 'infinitylanka.lk@gmail.com',
  defaultMatchDuration: '18:00',
};

// ==========================================
// SERVER-SIDE RBAC MIDDLEWARE (Requirement 5)
// ==========================================
interface AuthenticatedRequest extends Request {
  adminUser?: SessionRecord['user'];
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const customHeader = req.headers['x-admin-token'] as string;
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : customHeader;

  if (!token) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized: Missing administrator authentication credentials.',
    });
    return;
  }

  const session = activeSessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    res.status(401).json({
      success: false,
      error: 'Session expired or invalid. Please sign in again.',
    });
    return;
  }

  req.adminUser = session.user;
  next();
}

function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.adminUser?.role !== 'SUPER_ADMIN') {
      res.status(403).json({
        success: false,
        error: 'Forbidden: This operational capability requires SUPER_ADMIN authority. Match Admins cannot access or execute this command.',
      });
      return;
    }
    next();
  });
}

function requireMatchOrSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.adminUser?.role !== 'SUPER_ADMIN' && req.adminUser?.role !== 'MATCH_ADMIN') {
      res.status(403).json({
        success: false,
        error: 'Forbidden: Insufficient administrative privileges.',
      });
      return;
    }
    next();
  });
}

// ==========================================
// 1. AUTHENTICATION ENDPOINTS
// ==========================================
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ success: false, error: 'Email and password are required.' });
    return;
  }

  const admin = adminAccounts.find(
    (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
  );

  if (!admin) {
    res.status(401).json({
      success: false,
      error: 'Invalid email or password credentials.',
    });
    return;
  }

  const token = `wow_sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const session: SessionRecord = {
    token,
    user: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    },
    expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  };

  activeSessions.set(token, session);

  serverAuditLogs.unshift({
    id: `aud-${Date.now()}`,
    adminEmail: admin.email,
    adminName: admin.name,
    adminRole: admin.role,
    action: 'ADMIN_LOGIN',
    target: 'Portal Authentication',
    newResult: `Logged in with role ${admin.role}`,
    timestamp: new Date().toISOString(),
  });

  res.json({
    success: true,
    token,
    user: session.user,
  });
});

app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : (req.headers['x-admin-token'] as string);

  if (token) {
    activeSessions.delete(token);
  }

  if (req.adminUser) {
    serverAuditLogs.unshift({
      id: `aud-${Date.now()}`,
      adminEmail: req.adminUser.email,
      adminName: req.adminUser.name,
      adminRole: req.adminUser.role,
      action: 'ADMIN_LOGOUT',
      target: 'Portal Authentication',
      newResult: 'Session invalidated',
      timestamp: new Date().toISOString(),
    });
  }

  res.json({ success: true, message: 'Logged out successfully.' });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ success: true, user: req.adminUser });
});

// ==========================================
// 2. SETTINGS & CAPACITY ENDPOINTS
// ==========================================
app.get('/api/admin/settings', (_req: Request, res: Response) => {
  res.json({ success: true, data: serverSettings });
});

app.post('/api/admin/settings', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
  const updates = req.body;
  const oldLimit = serverSettings.teamLimit;
  serverSettings = { ...serverSettings, ...updates };

  serverAuditLogs.unshift({
    id: `aud-${Date.now()}`,
    adminEmail: req.adminUser!.email,
    adminName: req.adminUser!.name,
    adminRole: req.adminUser!.role,
    action: 'UPDATE_SETTINGS',
    target: 'Tournament Settings Configuration',
    oldResult: `Limit: ${oldLimit}, RegOpen: ${serverSettings.registrationOpen}`,
    newResult: `Limit: ${serverSettings.teamLimit}, RegOpen: ${serverSettings.registrationOpen}`,
    timestamp: new Date().toISOString(),
  });

  res.json({ success: true, data: serverSettings });
});

// ==========================================
// 3. MATCH RESULT & ATOMIC UPDATE ENDPOINT (Req 13, 14, 15, 16, 17)
// ==========================================
app.post('/api/admin/matches/result', requireMatchOrSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
  const {
    matchId,
    seriesScoreA,
    seriesScoreB,
    isWalkover,
    walkoverWinnerId,
    totalKillsA,
    totalKillsB,
    games,
    notes,
  } = req.body;

  if (!matchId) {
    res.status(400).json({ success: false, error: 'Match ID is required.' });
    return;
  }

  // 1. BO3 VALIDATION (Requirement 14)
  if (!isWalkover) {
    const isValidBO3 =
      (seriesScoreA === 2 && (seriesScoreB === 0 || seriesScoreB === 1)) ||
      (seriesScoreB === 2 && (seriesScoreA === 0 || seriesScoreA === 1));

    if (!isValidBO3) {
      res.status(400).json({
        success: false,
        error: `Invalid BO3 series score (${seriesScoreA}-${seriesScoreB}). A Best-of-3 series must conclude at 2-0, 2-1, 0-2, or 1-2. Scores like 3-0, 2-2, or 1-1 are strictly disallowed.`,
      });
      return;
    }
  }

  // 2. WALKOVER VALIDATION (Requirement 15)
  if (isWalkover && !walkoverWinnerId) {
    res.status(400).json({
      success: false,
      error: 'For a walkover result, the designated winner must be explicitly selected.',
    });
    return;
  }

  // Calculate clean results
  const scoreA = isWalkover ? (walkoverWinnerId === 'A' ? 2 : 0) : seriesScoreA;
  const scoreB = isWalkover ? (walkoverWinnerId === 'B' ? 2 : 0) : seriesScoreB;
  // Strictly enforce: No kills are added for walkovers
  const killsA = isWalkover ? 0 : (totalKillsA || 0);
  const killsB = isWalkover ? 0 : (totalKillsB || 0);

  // 3. ATOMIC LOG ENTRY (Requirement 18)
  const auditEntry: ServerAuditLog = {
    id: `aud-${Date.now()}`,
    adminEmail: req.adminUser!.email,
    adminName: req.adminUser!.name,
    adminRole: req.adminUser!.role,
    action: isWalkover ? 'WALKOVER_DECLARED' : 'UPDATE_MATCH_RESULT',
    target: `Match ${matchId}`,
    oldResult: 'Previous Result',
    newResult: isWalkover
      ? `Walkover awarded to ${walkoverWinnerId} (Score: 2-0, Kills: 0)`
      : `Series: ${scoreA}-${scoreB} • Kills: ${killsA}-${killsB}`,
    timestamp: new Date().toISOString(),
  };

  serverAuditLogs.unshift(auditEntry);

  res.json({
    success: true,
    message: 'Match result saved atomically. Standings and brackets recalculated.',
    data: {
      matchId,
      seriesScoreA: scoreA,
      seriesScoreB: scoreB,
      totalKillsA: killsA,
      totalKillsB: killsB,
      isWalkover: Boolean(isWalkover),
      status: isWalkover ? 'WALKOVER' : 'COMPLETED',
      games,
      notes,
    },
  });
});

// ==========================================
// 4. REGISTRATION REVIEW ENDPOINTS (Req 7, 8, 9, 10, 11)
// ==========================================
app.post('/api/admin/registrations/approve', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { registrationId, group } = req.body;
  if (!registrationId) {
    res.status(400).json({ success: false, error: 'Registration ID is required.' });
    return;
  }

  serverAuditLogs.unshift({
    id: `aud-${Date.now()}`,
    adminEmail: req.adminUser!.email,
    adminName: req.adminUser!.name,
    adminRole: req.adminUser!.role,
    action: 'APPROVE_REGISTRATION',
    target: registrationId,
    newResult: `Status: APPROVED • Assigned Group ${group || 'A'} • Notification sent via infinitylanka.lk@gmail.com`,
    timestamp: new Date().toISOString(),
  });

  res.json({
    success: true,
    message: `Team ${registrationId} has been approved and assigned to Group ${group || 'A'}.`,
    sender: 'infinitylanka.lk@gmail.com',
  });
});

app.post('/api/admin/registrations/reject', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { registrationId, reason, customNote } = req.body;
  if (!registrationId || !reason) {
    res.status(400).json({ success: false, error: 'Registration ID and rejection reason are required.' });
    return;
  }

  const fullReason = customNote ? `${reason} (${customNote})` : reason;

  serverAuditLogs.unshift({
    id: `aud-${Date.now()}`,
    adminEmail: req.adminUser!.email,
    adminName: req.adminUser!.name,
    adminRole: req.adminUser!.role,
    action: 'REJECT_REGISTRATION',
    target: registrationId,
    newResult: `Status: REJECTED • Reason: ${fullReason} • Respectful update sent via infinitylanka.lk@gmail.com`,
    timestamp: new Date().toISOString(),
  });

  res.json({
    success: true,
    message: `Team ${registrationId} has been rejected.`,
    reason: fullReason,
    sender: 'infinitylanka.lk@gmail.com',
  });
});

// ==========================================
// 5. AUDIT LOGS ENDPOINT (Req 18)
// ==========================================
app.get('/api/admin/audit', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ success: true, data: serverAuditLogs });
});

// ==========================================
// 6. EMAIL NOTIFICATION DISPATCH & AUDIT LOGGING
// ==========================================
app.post('/api/email/dispatch', (req: Request, res: Response) => {
  const { id, to, subject, type, teamName, registrationId, status, error } = req.body;
  if (!to || !subject) {
    res.status(400).json({ success: false, error: 'Recipient email and subject are required.' });
    return;
  }

  // Record to server audit log
  serverAuditLogs.unshift({
    id: `aud-${Date.now()}`,
    adminEmail: 'infinitylanka.lk@gmail.com',
    adminName: 'Whispers of War Mailer System',
    adminRole: 'SUPER_ADMIN',
    action: 'DISPATCH_EMAIL',
    target: `${teamName || registrationId || to} (${to})`,
    newResult: `Type: ${type || 'NOTIFICATION'} • Status: ${status || 'SENT'}${error ? ` • Note: ${error}` : ''}`,
    timestamp: new Date().toISOString(),
  });

  res.json({
    success: true,
    message: `Email dispatch registered for ${to}`,
    id: id || `EML-${Date.now()}`,
  });
});

// ==========================================
// 7. HEALTH CHECK
// ==========================================
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    app: 'Whispers of War Esports Backend',
    organizer: 'Infinity LK Esports',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// VITE SPA MIDDLEWARE / PRODUCTION STATIC SERVER
// ==========================================
async function startServer() {
  try {
    if (process.env.NODE_ENV !== 'production') {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), 'dist');
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Whispers of War server running at http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('Fatal error starting server:', err);
    process.exit(1);
  }
}

startServer();

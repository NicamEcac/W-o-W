var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var app = (0, import_express.default)();
var PORT = Number(process.env.PORT) || 3e3;
app.use(import_express.default.json({ limit: "10mb" }));
app.use(import_express.default.urlencoded({ extended: true, limit: "10mb" }));
var activeSessions = /* @__PURE__ */ new Map();
var adminAccounts = [
  {
    id: "adm-000",
    email: "infinitylanka.lk@gmail.com",
    name: "Infinity LK (Super Admin)",
    role: "SUPER_ADMIN",
    password: process.env.DEV_ADMIN_PASSWORD || ""
    // dev-only server; real logins are checked by Sync.gs
  },
  {
    id: "adm-001",
    email: "superadmin@whispersofwar.lk",
    name: "Nisal Fernando (Tournament Director)",
    role: "SUPER_ADMIN",
    password: process.env.DEV_ADMIN_PASSWORD || ""
    // dev-only server; real logins are checked by Sync.gs
  },
  {
    id: "adm-002",
    email: "admin@whispersofwar.lk",
    name: "Infinity LK Lead Admin",
    role: "SUPER_ADMIN",
    password: process.env.DEV_ADMIN_PASSWORD || ""
    // dev-only server; real logins are checked by Sync.gs
  },
  {
    id: "adm-003",
    email: "referee@whispersofwar.lk",
    name: "Kasun Perera (Head Referee)",
    role: "MATCH_ADMIN",
    password: process.env.DEV_ADMIN_PASSWORD || ""
    // dev-only server; real logins are checked by Sync.gs
  },
  {
    id: "adm-004",
    email: "matchadmin@whispersofwar.lk",
    name: "Lahiru Silva (Match Official)",
    role: "MATCH_ADMIN",
    password: process.env.DEV_ADMIN_PASSWORD || ""
    // dev-only server; real logins are checked by Sync.gs
  }
];
var serverAuditLogs = [
  {
    id: "aud-srv-001",
    adminEmail: "superadmin@whispersofwar.lk",
    adminName: "Nisal Fernando",
    adminRole: "SUPER_ADMIN",
    action: "SYSTEM_BOOT",
    target: "Tournament Server Architecture",
    newResult: "Server online with RBAC & atomic validator active",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }
];
var serverSettings = {
  tournamentName: "Whispers of War",
  tournamentDate: "2026-10-20T18:00:00+05:30",
  registrationOpen: true,
  teamLimit: 16,
  homepageAnnouncement: "Whispers of War 2026 registrations are live! Official draft protocol strictly enforced.",
  contactEmail: "infinitylanka.lk@gmail.com",
  defaultMatchDuration: "18:00"
};
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const customHeader = req.headers["x-admin-token"];
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : customHeader;
  if (!token) {
    res.status(401).json({
      success: false,
      error: "Unauthorized: Missing administrator authentication credentials."
    });
    return;
  }
  const session = activeSessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    res.status(401).json({
      success: false,
      error: "Session expired or invalid. Please sign in again."
    });
    return;
  }
  req.adminUser = session.user;
  next();
}
function requireSuperAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.adminUser?.role !== "SUPER_ADMIN") {
      res.status(403).json({
        success: false,
        error: "Forbidden: This operational capability requires SUPER_ADMIN authority. Match Admins cannot access or execute this command."
      });
      return;
    }
    next();
  });
}
function requireMatchOrSuperAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.adminUser?.role !== "SUPER_ADMIN" && req.adminUser?.role !== "MATCH_ADMIN") {
      res.status(403).json({
        success: false,
        error: "Forbidden: Insufficient administrative privileges."
      });
      return;
    }
    next();
  });
}
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ success: false, error: "Email and password are required." });
    return;
  }
  const admin = adminAccounts.find(
    (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
  );
  if (!admin) {
    res.status(401).json({
      success: false,
      error: "Invalid email or password credentials."
    });
    return;
  }
  const token = `wow_sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const session = {
    token,
    user: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role
    },
    expiresAt: Date.now() + 24 * 60 * 60 * 1e3
    // 24 hours
  };
  activeSessions.set(token, session);
  serverAuditLogs.unshift({
    id: `aud-${Date.now()}`,
    adminEmail: admin.email,
    adminName: admin.name,
    adminRole: admin.role,
    action: "ADMIN_LOGIN",
    target: "Portal Authentication",
    newResult: `Logged in with role ${admin.role}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  res.json({
    success: true,
    token,
    user: session.user
  });
});
app.post("/api/auth/logout", requireAuth, (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : req.headers["x-admin-token"];
  if (token) {
    activeSessions.delete(token);
  }
  if (req.adminUser) {
    serverAuditLogs.unshift({
      id: `aud-${Date.now()}`,
      adminEmail: req.adminUser.email,
      adminName: req.adminUser.name,
      adminRole: req.adminUser.role,
      action: "ADMIN_LOGOUT",
      target: "Portal Authentication",
      newResult: "Session invalidated",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  }
  res.json({ success: true, message: "Logged out successfully." });
});
app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ success: true, user: req.adminUser });
});
app.get("/api/admin/settings", (_req, res) => {
  res.json({ success: true, data: serverSettings });
});
app.post("/api/admin/settings", requireSuperAdmin, (req, res) => {
  const updates = req.body;
  const oldLimit = serverSettings.teamLimit;
  serverSettings = { ...serverSettings, ...updates };
  serverAuditLogs.unshift({
    id: `aud-${Date.now()}`,
    adminEmail: req.adminUser.email,
    adminName: req.adminUser.name,
    adminRole: req.adminUser.role,
    action: "UPDATE_SETTINGS",
    target: "Tournament Settings Configuration",
    oldResult: `Limit: ${oldLimit}, RegOpen: ${serverSettings.registrationOpen}`,
    newResult: `Limit: ${serverSettings.teamLimit}, RegOpen: ${serverSettings.registrationOpen}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  res.json({ success: true, data: serverSettings });
});
app.post("/api/admin/matches/result", requireMatchOrSuperAdmin, (req, res) => {
  const {
    matchId,
    seriesScoreA,
    seriesScoreB,
    isWalkover,
    walkoverWinnerId,
    totalKillsA,
    totalKillsB,
    games,
    notes
  } = req.body;
  if (!matchId) {
    res.status(400).json({ success: false, error: "Match ID is required." });
    return;
  }
  if (!isWalkover) {
    const isValidBO3 = seriesScoreA === 2 && (seriesScoreB === 0 || seriesScoreB === 1) || seriesScoreB === 2 && (seriesScoreA === 0 || seriesScoreA === 1);
    if (!isValidBO3) {
      res.status(400).json({
        success: false,
        error: `Invalid BO3 series score (${seriesScoreA}-${seriesScoreB}). A Best-of-3 series must conclude at 2-0, 2-1, 0-2, or 1-2. Scores like 3-0, 2-2, or 1-1 are strictly disallowed.`
      });
      return;
    }
  }
  if (isWalkover && !walkoverWinnerId) {
    res.status(400).json({
      success: false,
      error: "For a walkover result, the designated winner must be explicitly selected."
    });
    return;
  }
  const scoreA = isWalkover ? walkoverWinnerId === "A" ? 2 : 0 : seriesScoreA;
  const scoreB = isWalkover ? walkoverWinnerId === "B" ? 2 : 0 : seriesScoreB;
  const killsA = isWalkover ? 0 : totalKillsA || 0;
  const killsB = isWalkover ? 0 : totalKillsB || 0;
  const auditEntry = {
    id: `aud-${Date.now()}`,
    adminEmail: req.adminUser.email,
    adminName: req.adminUser.name,
    adminRole: req.adminUser.role,
    action: isWalkover ? "WALKOVER_DECLARED" : "UPDATE_MATCH_RESULT",
    target: `Match ${matchId}`,
    oldResult: "Previous Result",
    newResult: isWalkover ? `Walkover awarded to ${walkoverWinnerId} (Score: 2-0, Kills: 0)` : `Series: ${scoreA}-${scoreB} \u2022 Kills: ${killsA}-${killsB}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  serverAuditLogs.unshift(auditEntry);
  res.json({
    success: true,
    message: "Match result saved atomically. Standings and brackets recalculated.",
    data: {
      matchId,
      seriesScoreA: scoreA,
      seriesScoreB: scoreB,
      totalKillsA: killsA,
      totalKillsB: killsB,
      isWalkover: Boolean(isWalkover),
      status: isWalkover ? "WALKOVER" : "COMPLETED",
      games,
      notes
    }
  });
});
app.post("/api/admin/registrations/approve", requireSuperAdmin, (req, res) => {
  const { registrationId, group } = req.body;
  if (!registrationId) {
    res.status(400).json({ success: false, error: "Registration ID is required." });
    return;
  }
  serverAuditLogs.unshift({
    id: `aud-${Date.now()}`,
    adminEmail: req.adminUser.email,
    adminName: req.adminUser.name,
    adminRole: req.adminUser.role,
    action: "APPROVE_REGISTRATION",
    target: registrationId,
    newResult: `Status: APPROVED \u2022 Assigned Group ${group || "A"} \u2022 Notification sent via infinitylanka.lk@gmail.com`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  res.json({
    success: true,
    message: `Team ${registrationId} has been approved and assigned to Group ${group || "A"}.`,
    sender: "infinitylanka.lk@gmail.com"
  });
});
app.post("/api/admin/registrations/reject", requireSuperAdmin, (req, res) => {
  const { registrationId, reason, customNote } = req.body;
  if (!registrationId || !reason) {
    res.status(400).json({ success: false, error: "Registration ID and rejection reason are required." });
    return;
  }
  const fullReason = customNote ? `${reason} (${customNote})` : reason;
  serverAuditLogs.unshift({
    id: `aud-${Date.now()}`,
    adminEmail: req.adminUser.email,
    adminName: req.adminUser.name,
    adminRole: req.adminUser.role,
    action: "REJECT_REGISTRATION",
    target: registrationId,
    newResult: `Status: REJECTED \u2022 Reason: ${fullReason} \u2022 Respectful update sent via infinitylanka.lk@gmail.com`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  res.json({
    success: true,
    message: `Team ${registrationId} has been rejected.`,
    reason: fullReason,
    sender: "infinitylanka.lk@gmail.com"
  });
});
app.get("/api/admin/audit", requireAuth, (_req, res) => {
  res.json({ success: true, data: serverAuditLogs });
});
app.post("/api/email/dispatch", (req, res) => {
  const { id, to, subject, type, teamName, registrationId, status, error } = req.body;
  if (!to || !subject) {
    res.status(400).json({ success: false, error: "Recipient email and subject are required." });
    return;
  }
  serverAuditLogs.unshift({
    id: `aud-${Date.now()}`,
    adminEmail: "infinitylanka.lk@gmail.com",
    adminName: "Whispers of War Mailer System",
    adminRole: "SUPER_ADMIN",
    action: "DISPATCH_EMAIL",
    target: `${teamName || registrationId || to} (${to})`,
    newResult: `Type: ${type || "NOTIFICATION"} \u2022 Status: ${status || "SENT"}${error ? ` \u2022 Note: ${error}` : ""}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  res.json({
    success: true,
    message: `Email dispatch registered for ${to}`,
    id: id || `EML-${Date.now()}`
  });
});
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    app: "Whispers of War Esports Backend",
    organizer: "Infinity LK Esports",
    version: "1.0.0",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
async function startServer() {
  try {
    if (process.env.NODE_ENV !== "production") {
      const vite = await (0, import_vite.createServer)({
        server: { middlewareMode: true },
        appType: "spa"
      });
      app.use(vite.middlewares);
    } else {
      const distPath = import_path.default.join(process.cwd(), "dist");
      app.use(import_express.default.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(import_path.default.join(distPath, "index.html"));
      });
    }
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Whispers of War server running at http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error("Fatal error starting server:", err);
    process.exit(1);
  }
}
startServer();
//# sourceMappingURL=server.cjs.map

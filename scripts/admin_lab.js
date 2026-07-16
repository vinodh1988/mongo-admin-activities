const admin = db.getSiblingDB("admin");
const lab = db.getSiblingDB("consolidated_admin_lab");

print("=== HYDERABAD REPLICA SET ADMINISTRATION LAB ===");
printjson({
  startedAt: new Date(),
  hello: admin.runCommand({ hello: 1 })
});

print("\n=== PREPARE SAMPLE DATA ===");
lab.dropDatabase();

const departments = ["sales", "finance", "support", "platform", "security"];
const regions = ["HYD", "MUM", "BLR", "DEL", "CHN"];
const statuses = ["open", "closed", "pending", "escalated"];

let tickets = [];
for (let i = 1; i <= 20000; i++) {
  tickets.push({
    ticketId: i,
    department: departments[i % departments.length],
    region: regions[i % regions.length],
    status: statuses[i % statuses.length],
    priority: (i % 5) + 1,
    customerId: "CUST-" + String((i % 3500) + 1).padStart(5, "0"),
    responseMs: 40 + (i % 2500),
    openedAt: new Date(Date.now() - (i * 60000)),
    notes: "Synthetic administration lab record " + i
  });
  if (tickets.length === 1000) {
    lab.tickets.insertMany(tickets);
    tickets = [];
  }
}
if (tickets.length) lab.tickets.insertMany(tickets);

let audit = [];
for (let i = 1; i <= 8000; i++) {
  audit.push({
    eventId: i,
    user: "user" + (i % 120),
    action: ["login", "read", "update", "export", "restore-check"][i % 5],
    ip: "10.20." + (i % 255) + "." + ((i * 7) % 255),
    success: i % 11 !== 0,
    ts: new Date(Date.now() - (i * 30000))
  });
  if (audit.length === 1000) {
    lab.audit_events.insertMany(audit);
    audit = [];
  }
}
if (audit.length) lab.audit_events.insertMany(audit);

printjson({
  database: "consolidated_admin_lab",
  tickets: lab.tickets.countDocuments(),
  audit_events: lab.audit_events.countDocuments()
});

print("\n=== INDEXES FOR ADMIN QUERIES ===");
printjson(lab.tickets.createIndex({ department: 1, status: 1, openedAt: -1 }, { name: "idx_department_status_openedAt" }));
printjson(lab.audit_events.createIndex({ user: 1, ts: -1 }, { name: "idx_user_ts" }));
printjson(lab.audit_events.createIndex({ ts: 1 }, { name: "idx_ts" }));
printjson(lab.tickets.getIndexes());

print("\n=== DATABASE AND COLLECTION STATS ===");
printjson(lab.stats());
printjson(lab.tickets.stats());
printjson(lab.audit_events.stats());

print("\n=== STORAGE SIZE SUMMARY ===");
printjson({
  dbStats: lab.stats(1024 * 1024),
  ticketsStorageMB: lab.tickets.stats(1024 * 1024).storageSize,
  ticketsIndexMB: lab.tickets.stats(1024 * 1024).totalIndexSize,
  auditStorageMB: lab.audit_events.stats(1024 * 1024).storageSize,
  auditIndexMB: lab.audit_events.stats(1024 * 1024).totalIndexSize
});

print("\n=== PROFILER ENABLE AND SLOW QUERY SAMPLE ===");
printjson(lab.setProfilingLevel(1, { slowms: 15, sampleRate: 1.0 }));
lab.tickets.find({
  notes: /record/,
  responseMs: { $gt: 2100 },
  priority: { $in: [4, 5] }
}).sort({ openedAt: -1 }).limit(20).toArray();
printjson(lab.system.profile.find({}, {
  ts: 1,
  ns: 1,
  op: 1,
  millis: 1,
  docsExamined: 1,
  keysExamined: 1,
  planSummary: 1,
  command: 1
}).sort({ ts: -1 }).limit(5).toArray());
printjson(lab.setProfilingLevel(0));

print("\n=== SERVER STATUS MONITORING SNAPSHOT ===");
const s = admin.serverStatus();
printjson({
  host: s.host,
  version: s.version,
  process: s.process,
  uptimeSeconds: s.uptime,
  connections: s.connections,
  opcounters: s.opcounters,
  mem: s.mem,
  wiredTigerCache: s.wiredTiger && s.wiredTiger.cache,
  locks: s.locks
});

print("\n=== CURRENT OPERATIONS SNAPSHOT ===");
printjson(admin.aggregate([
  { $currentOp: { allUsers: true, idleConnections: false } },
  { $project: { opid: 1, active: 1, secs_running: 1, op: 1, ns: 1, waitingForLock: 1, client: 1, desc: 1 } },
  { $limit: 10 }
]).toArray());

print("\n=== REPLICA SET HEALTH AND LAG ===");
const rsStatus = rs.status();
printjson(rsStatus.members.map(m => ({
  name: m.name,
  stateStr: m.stateStr,
  health: m.health,
  optimeDate: m.optimeDate,
  pingMs: m.pingMs,
  syncSourceHost: m.syncSourceHost
})));
const primary = rsStatus.members.find(m => m.stateStr === "PRIMARY");
printjson(rsStatus.members.filter(m => m.stateStr === "SECONDARY").map(m => ({
  secondary: m.name,
  lagSeconds: primary ? (primary.optimeDate - m.optimeDate) / 1000 : null
})));

print("\n=== USERS AND ROLES CHECK ===");
printjson(admin.runCommand({ usersInfo: 1, showPrivileges: false }));
printjson(lab.runCommand({ usersInfo: 1 }));

print("\n=== VALIDATION COMPLETE ===");
printjson({ completedAt: new Date(), profilerStatus: lab.getProfilingStatus() });

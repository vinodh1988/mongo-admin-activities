print("=== RESTORE VALIDATION COUNTS ===");
printjson({
  sourceTickets: db.getSiblingDB("consolidated_admin_lab").tickets.countDocuments(),
  restoredTickets: db.getSiblingDB("consolidated_admin_lab_restore").tickets.countDocuments(),
  sourceAudit: db.getSiblingDB("consolidated_admin_lab").audit_events.countDocuments(),
  restoredAudit: db.getSiblingDB("consolidated_admin_lab_restore").audit_events.countDocuments()
});

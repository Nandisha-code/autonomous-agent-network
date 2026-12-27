import { FileClock } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
type AuditRow = {
  id: string;
  eventType: string;
  actorId?: string | null;
  taskId?: string | null;
  createdAt: string;
};
export function AuditLogTable({ rows }: { rows: AuditRow[] }) {
  return (
    <BaseCard className="audit-table">
      <div className="section-heading">
        <div>
          <span className="eyebrow">TRACEABILITY</span>
          <h3>Audit trail</h3>
        </div>
        <button className="text-button">Export CSV</button>
      </div>
      <div className="table-head">
        <span>Event</span>
        <span>Actor</span>
        <span>Resource</span>
        <span>When</span>
      </div>
      {rows.map((row) => (
        <div className="table-row" key={row.id}>
          <span className="event-code">{row.eventType}</span>
          <span>{row.actorId || "System"}</span>
          <span>{row.taskId || "Platform"}</span>
          <span>{new Date(row.createdAt).toLocaleString()}</span>
        </div>
      ))}
      {!rows.length && (
        <div className="empty-state">
          <span className="empty-icon">
            <FileClock size={18} />
          </span>
          <strong>No audit entries</strong>
          <span>Platform events will appear here as work progresses.</span>
        </div>
      )}
    </BaseCard>
  );
}

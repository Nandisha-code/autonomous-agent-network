import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
import { StatusBadge } from "../../../components/global/data-display/StatusBadge";
type SecurityEvent = {
  id: string;
  eventType: string;
  agentId?: string | null;
  status: string;
  createdAt: string;
};
export function SecurityEventList({ events }: { events: SecurityEvent[] }) {
  return (
    <BaseCard className="security-list">
      <div className="section-heading">
        <div>
          <span className="eyebrow">SECURITY EVENTS</span>
          <h3>Recent activity</h3>
        </div>
        <button className="text-button">View all</button>
      </div>
      {events.map((event) => (
        <div className="security-event" key={event.id}>
          <span
            className={`event-icon ${event.status === "OPEN" ? "event-warning" : "event-success"}`}
          >
            {event.status === "OPEN" ? (
              <AlertTriangle size={15} />
            ) : (
              <CheckCircle2 size={15} />
            )}
          </span>
          <div>
            <strong>{event.eventType}</strong>
            <span>
              {event.agentId || "Platform"} ·{" "}
              {new Date(event.createdAt).toLocaleString()}
            </span>
          </div>
          <StatusBadge status={event.status} />
        </div>
      ))}
      {!events.length && (
        <div className="empty-state">
          <span className="empty-icon">
            <CheckCircle2 size={18} />
          </span>
          <strong>No security events</strong>
          <span>
            Security events will appear here as the platform evaluates activity.
          </span>
        </div>
      )}
    </BaseCard>
  );
}

export function ProgressBar({
  value,
  tone = "teal",
}: {
  value: number;
  tone?: string;
}) {
  return (
    <div className={`progress-track progress-${tone}`}>
      <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

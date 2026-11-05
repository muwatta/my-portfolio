export default function SegmentedProgress({ total = 0, completed = 0 }) {
  const safeTotal = Math.max(0, Math.floor(Number(total) || 0));
  const safeCompleted = Math.max(
    0,
    Math.min(safeTotal, Math.floor(Number(completed) || 0)),
  );

  if (!safeTotal) return null;

  return (
    <div
      className="flex gap-1"
      aria-label={`${safeCompleted} of ${safeTotal} lessons completed`}
    >
      {Array.from({ length: safeTotal }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={`h-2 min-w-0 flex-1 rounded-full ${
            index < safeCompleted ? "bg-success" : "bg-surface-muted"
          }`}
        />
      ))}
    </div>
  );
}

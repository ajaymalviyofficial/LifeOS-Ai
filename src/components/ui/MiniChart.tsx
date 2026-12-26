export interface ChartDatum {
  label: string;
  value: number;
}

export function MiniBarChart({
  data,
  unit,
  color = '#22C55E',
  goal,
}: {
  data: ChartDatum[];
  unit: string;
  color?: string;
  goal?: number;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[#1F2937] text-xs text-[#6B7280]">
        No data recorded for this period yet.
      </div>
    );
  }

  const maxVal = Math.max(goal || 0, ...data.map((d) => d.value), 1);

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1.5 h-36 pt-4">
        {data.map((d, idx) => {
          const heightPct = Math.max(4, Math.round((d.value / maxVal) * 100));
          return (
            <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
              <div className="relative w-full flex justify-center items-end h-full">
                <div
                  title={`${d.label}: ${d.value} ${unit}`}
                  className="w-full max-w-[28px] rounded-t-md transition-all"
                  style={{
                    height: `${d.value > 0 ? heightPct : 3}%`,
                    backgroundColor: d.value > 0 ? color : '#1F2937',
                    opacity: d.value > 0 ? 0.9 : 0.4,
                  }}
                />
              </div>
              <span className="text-[10px] text-[#9CA3AF] truncate max-w-full">{d.label}</span>
            </div>
          );
        })}
      </div>
      {goal !== undefined && goal > 0 && (
        <p className="text-[11px] text-[#6B7280] text-right">
          Daily goal: {goal} {unit}
        </p>
      )}
    </div>
  );
}

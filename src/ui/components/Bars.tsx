export const COLORS = ['var(--accent)', 'var(--success)', 'var(--warning)', '#8a5cd1', '#d1507a']

export function colorAt(index: number): string {
  return COLORS[index % COLORS.length]
}

export function Bar({ percent, color }: { percent: number; color: string }) {
  return (
    <div className="bar-track" aria-hidden="true">
      <div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, percent))}%`, background: color }} />
    </div>
  )
}

export function StackedBar({ parts }: { parts: { percent: number; color: string }[] }) {
  return (
    <div className="stacked" aria-hidden="true">
      {parts.map((p, i) => (
        <div key={i} style={{ width: `${p.percent}%`, background: p.color }} />
      ))}
    </div>
  )
}

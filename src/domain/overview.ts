import type { Income, IncomeSource, Vnd } from './types'

export interface SourceRow { sourceId: string; name: string; amount: Vnd; percent: number }

export function incomeBySource(incomes: Income[], sources: IncomeSource[]): SourceRow[] {
  const sums = new Map<string, Vnd>()
  for (const i of incomes) sums.set(i.sourceId, (sums.get(i.sourceId) ?? 0) + i.amount)
  const total = [...sums.values()].reduce((a, b) => a + b, 0)
  return [...sums.entries()]
    .map(([sourceId, amount]) => ({
      sourceId,
      name: sources.find((s) => s.id === sourceId)?.name ?? 'Không rõ',
      amount,
      percent: Math.round((amount / total) * 100),
    }))
    .sort((a, b) => b.amount - a.amount)
}

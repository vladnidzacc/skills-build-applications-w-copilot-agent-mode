import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';
export default function Leaderboard() {
  return <CapabilityCard
    title="Leaderboard"
    description="Compare team point totals."
    loadData={() => getJson<Record<string, unknown>>('/api/leaderboard')}
    dataKey="leaderboard"
    emptyMessage="No leaderboard rankings yet."
  />;
}

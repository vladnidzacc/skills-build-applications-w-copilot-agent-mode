import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';
export default function Workouts() {
  return <CapabilityCard
    title="Workout suggestions"
    description="Recommend workouts from activity patterns."
    loadData={() => getJson<Record<string, unknown>>('/api/workouts/suggestions/mona%40example.com')}
    dataKey="suggestions"
    emptyMessage="No workout suggestions yet."
  />;
}

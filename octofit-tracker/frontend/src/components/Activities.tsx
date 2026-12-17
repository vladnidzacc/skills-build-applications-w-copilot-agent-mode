import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';
export default function Activities() {
  return <CapabilityCard
    title="Activities"
    description="Track student activity minutes and points."
    loadData={() => getJson<Record<string, unknown>>('/api/activities')}
    dataKey="activities"
    emptyMessage="No activities yet."
  />;
}

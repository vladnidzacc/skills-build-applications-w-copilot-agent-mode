import { useEffect, useState } from 'react';

type CapabilityKey = 'activities' | 'teams' | 'leaderboard' | 'suggestions';

type Props = {
  title: string;
  description: string;
  loadData: () => Promise<Record<string, unknown>>;
  dataKey: CapabilityKey;
  emptyMessage: string;
};

function formatItem(item: unknown) {
  if (typeof item !== 'object' || item === null) return String(item);

  return Object.entries(item)
    .filter(([key, value]) => key !== '_id' && key !== '__v' && value != null)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`)
    .join(' · ');
}

export function CapabilityCard({ title, description, loadData, dataKey, emptyMessage }: Props) {
  const [items, setItems] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);

    loadData()
      .then((response) => {
        const result = response[dataKey];
        if (!Array.isArray(result)) throw new Error(`Invalid ${dataKey} response`);
        if (active) setItems(result);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dataKey, loadData]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {loading ? (
          <p role="status">Loading {title.toLowerCase()}...</p>
        ) : failed ? (
          <p role="alert">Unable to load {title.toLowerCase()}.</p>
        ) : items.length === 0 ? (
          <p role="status">{emptyMessage}</p>
        ) : (
          <ul className="list-group">
            {items.map((item, index) => (
              <li className="list-group-item" key={index}>{formatItem(item)}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

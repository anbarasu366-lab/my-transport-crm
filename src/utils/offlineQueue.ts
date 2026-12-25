import type { BikeLogDoc, MaintenanceLogDoc } from '../crmStore';

const QUEUE_KEY = 'mtc_offline_write_queue_v1';

export type OfflineQueueItem =
  | { id: string; kind: 'bike_log'; workspaceId: string; payload: Omit<BikeLogDoc, 'id' | 'ownerId' | 'createdAt'>; queuedAt: string }
  | { id: string; kind: 'maintenance_log'; workspaceId: string; payload: Omit<MaintenanceLogDoc, 'id' | 'ownerId' | 'createdAt'>; queuedAt: string };

export function readOfflineQueue(): OfflineQueueItem[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as OfflineQueueItem[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineWrite(item: Omit<OfflineQueueItem, 'id' | 'queuedAt'>): OfflineQueueItem {
  const full = {
    ...item,
    id: `oq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    queuedAt: new Date().toISOString(),
  } as OfflineQueueItem;
  try {
    const q = readOfflineQueue();
    q.push(full);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
  } catch {
    // ignore storage quota errors
  }
  return full;
}

export function removeOfflineQueueItem(id: string) {
  try {
    const q = readOfflineQueue().filter((x) => x.id !== id);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
  } catch {
    // ignore
  }
}

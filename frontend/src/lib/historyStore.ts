export type AnalysisRecord = {
  id: string;
  createdAt: number;
  textPreview: string;
  features: [number, number, number, number];
  quantized: [number, number, number, number];
  contractAddress: string;
  txHash?: `0x${string}`;
  status: 'draft' | 'submitted' | 'confirmed' | 'failed';
  errorMessage?: string;
};

const KEY = 'emotion_ai_history_v1';

export function loadHistory(): AnalysisRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as AnalysisRecord[];
  } catch {
    return [];
  }
}

export function saveHistory(records: AnalysisRecord[]) {
  localStorage.setItem(KEY, JSON.stringify(records.slice(0, 200)));
}

export function addRecord(rec: AnalysisRecord) {
  const next = [rec, ...loadHistory()];
  saveHistory(next);
  return next;
}

export function updateRecord(id: string, patch: Partial<AnalysisRecord>) {
  const next = loadHistory().map((r) => (r.id === id ? { ...r, ...patch } : r));
  saveHistory(next);
  return next;
}

export function clearHistory() {
  localStorage.removeItem(KEY);
}

export function formatTime(ts: number) {
  return new Date(ts).toLocaleString();
}

export function shortAddr(x?: string) {
  if (!x) return '-';
  if (x.length <= 12) return x;
  return `${x.slice(0, 6)}…${x.slice(-4)}`;
}

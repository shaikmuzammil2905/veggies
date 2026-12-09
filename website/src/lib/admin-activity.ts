export interface AdminActivityRecord {
  id: string;
  adminName: string;
  action: string;
  recordId: string;
  summary: string;
  previousValue?: string | null;
  newValue?: string | null;
  createdAt: string;
}

const g = globalThis as unknown as {
  __veggiesAdminActivity?: AdminActivityRecord[];
};

export function getAdminActivities(): AdminActivityRecord[] {
  if (!g.__veggiesAdminActivity) {
    g.__veggiesAdminActivity = [];
  }
  return g.__veggiesAdminActivity;
}

export function recordAdminActivity(input: Omit<AdminActivityRecord, "id" | "createdAt">) {
  const list = getAdminActivities();
  list.unshift({
    ...input,
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  });
  if (list.length > 250) {
    list.length = 250;
  }
}

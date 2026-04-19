export function formatIssueKey(projectKey: string, number: number) {
  return `${projectKey.toUpperCase()}-${number}`;
}

export function parseIssueKey(projectKey: string, ref: string): number | null {
  const upper = ref.toUpperCase();
  const prefix = `${projectKey.toUpperCase()}-`;
  if (!upper.startsWith(prefix)) {
    return null;
  }
  const tail = upper.slice(prefix.length);
  const n = Number(tail);
  if (!Number.isFinite(n) || n <= 0) {
    return null;
  }
  return n;
}

/** "Budi Santoso, S.Pd." -> "BS" */
export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Nama depan untuk sapaan singkat. */
export function getFirstName(name: string): string {
  return name.split(/[\s,]+/)[0] ?? name;
}

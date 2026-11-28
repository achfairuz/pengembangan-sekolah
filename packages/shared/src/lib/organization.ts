import type { PositionWithHolder } from '../types/domain';

export interface PositionNode extends PositionWithHolder {
  children: PositionNode[];
}

/** Ubah daftar jabatan (parent_id) menjadi pohon struktur organisasi. */
export function buildPositionTree(positions: PositionWithHolder[]): PositionNode[] {
  const nodes = new Map<string, PositionNode>(positions.map((position) => [position.id, { ...position, children: [] }]));
  const roots: PositionNode[] = [];

  for (const node of nodes.values()) {
    const parent = node.parent_id ? nodes.get(node.parent_id) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }

  const sortTree = (list: PositionNode[]) => {
    list.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
    list.forEach((node) => sortTree(node.children));
  };
  sortTree(roots);
  return roots;
}

/** Id jabatan beserta seluruh turunannya — untuk mencegah induk melingkar saat edit. */
export function getDescendantIds(positions: PositionWithHolder[], id: string): Set<string> {
  const result = new Set<string>([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const position of positions) {
      if (position.parent_id && result.has(position.parent_id) && !result.has(position.id)) {
        result.add(position.id);
        changed = true;
      }
    }
  }
  return result;
}

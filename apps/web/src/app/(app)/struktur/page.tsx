'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Network, Plus } from 'lucide-react';
import {
  buildPositionTree,
  can,
  getDescendantIds,
  queryKeys,
  validatePosition,
  type FieldErrors,
  type PositionInput,
  type PositionNode,
  type PositionWithHolder,
} from '@sekolah/shared';
import { useProfile } from '@/hooks/use-auth';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { cn } from '@/lib/cn';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { RowActions } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/feedback';
import { SelectField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';

function PositionFormModal({
  open,
  item,
  positions,
  onClose,
}: {
  open: boolean;
  item: PositionWithHolder | null;
  positions: PositionWithHolder[];
  onClose: () => void;
}) {
  const queries = useSchoolQueries();
  const teachers = useQuery(queries.accounts('teacher'));
  const admins = useQuery(queries.accounts('admin'));
  const [form, setForm] = useState<PositionInput>({ name: '', parentId: '', holderId: '', sortOrder: 0 });
  const [errors, setErrors] = useState<FieldErrors<PositionInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      item
        ? { name: item.name, parentId: item.parent_id ?? '', holderId: item.holder_id ?? '', sortOrder: item.sort_order }
        : { name: '', parentId: '', holderId: '', sortOrder: positions.length + 1 },
    );
  }, [open, item, positions.length]);

  // Jabatan tidak boleh menjadi bawahan dirinya sendiri / turunannya.
  const parentOptions = useMemo(() => {
    const blocked = item ? getDescendantIds(positions, item.id) : new Set<string>();
    return positions.filter((position) => !blocked.has(position.id)).map((position) => ({ value: position.id, label: position.name }));
  }, [positions, item]);

  const people = [...(teachers.data ?? []), ...(admins.data ?? [])].map((person) => ({
    value: person.id,
    label: person.identity_number ? `${person.full_name} (${person.identity_number})` : person.full_name,
  }));

  const save = useSchoolMutation<PositionInput>({
    mutationFn: (input) => (item ? getApi().school.updatePosition(item.id, input) : getApi().school.createPosition(input)),
    invalidate: [queryKeys.positions()],
    successMessage: 'Jabatan disimpan.',
    onSuccess: onClose,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validatePosition(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Ubah Jabatan' : 'Tambah Jabatan'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="position-form" loading={save.isPending}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="position-form" onSubmit={submit} className="space-y-4" noValidate>
        <TextField label="Nama jabatan" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
        <SelectField
          label="Atasan langsung"
          placeholder="— Puncak struktur —"
          value={form.parentId ?? ''}
          onChange={(e) => setForm({ ...form, parentId: e.target.value })}
          options={parentOptions}
        />
        <SelectField
          label="Pejabat"
          placeholder="Belum diisi"
          value={form.holderId ?? ''}
          onChange={(e) => setForm({ ...form, holderId: e.target.value })}
          options={people}
        />
        <TextField label="Urutan" type="number" min={0} value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
      </form>
    </Modal>
  );
}

function PositionCard({ node, onEdit, onDelete }: { node: PositionNode; onEdit?: () => void; onDelete?: () => void }) {
  return (
    <div className={cn('flex min-w-60 items-center gap-3 rounded-xl border bg-white p-3 shadow-sm', node.parent_id ? 'border-slate-200' : 'border-primary-300 ring-2 ring-primary-100')}>
      {node.holder ? <Avatar name={node.holder.full_name} size="sm" /> : <div className="size-8 rounded-full bg-slate-100" aria-hidden />}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">{node.name}</p>
        <p className={cn('truncate text-sm', node.holder ? 'font-medium text-slate-900' : 'italic text-slate-400')}>
          {node.holder?.full_name ?? 'Belum diisi'}
        </p>
      </div>
      {(onEdit || onDelete) && <RowActions label={node.name} onEdit={onEdit} onDelete={onDelete} />}
    </div>
  );
}

/** Bagan bertingkat: setiap level menjorok dengan garis penghubung. */
function PositionTree({ nodes, renderCard }: { nodes: PositionNode[]; renderCard: (node: PositionNode) => React.ReactNode }) {
  return (
    <ul className="space-y-3">
      {nodes.map((node) => (
        <li key={node.id}>
          {renderCard(node)}
          {node.children.length > 0 && (
            <div className="ml-5 mt-3 border-l-2 border-slate-200 pl-5">
              <PositionTree nodes={node.children} renderCard={renderCard} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function OrganizationPage() {
  const profile = useProfile();
  const queries = useSchoolQueries();
  const positions = useQuery(queries.positions());
  const modal = useCrudModal<PositionWithHolder>();
  const canManage = can(profile.role, 'organization:manage');

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().school.removePosition(id),
    invalidate: [queryKeys.positions()],
    successMessage: 'Jabatan dihapus.',
  });

  return (
    <>
      <PageHeader
        title="Struktur Organisasi"
        description="Susunan pimpinan dan staf sekolah."
        action={
          canManage && (
            <Button icon={<Plus className="size-4" />} onClick={modal.openCreate}>
              Tambah Jabatan
            </Button>
          )
        }
      />
      <AsyncContent query={positions} isEmpty={isEmptyArray} empty={<EmptyState icon={<Network className="size-6" />} title="Struktur belum diatur" />}>
        {(items) => (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
            <PositionTree
              nodes={buildPositionTree(items)}
              renderCard={(node) => (
                <PositionCard
                  node={node}
                  onEdit={canManage ? () => modal.openEdit(node) : undefined}
                  onDelete={
                    canManage
                      ? () => confirmAction(`Hapus jabatan ${node.name}? Bawahannya akan naik ke puncak struktur.`) && remove.mutate(node.id)
                      : undefined
                  }
                />
              )}
            />
          </div>
        )}
      </AsyncContent>
      {canManage && <PositionFormModal open={modal.open} item={modal.editing} positions={positions.data ?? []} onClose={modal.close} />}
    </>
  );
}

// Menggabungkan migrasi (+ seed) menjadi satu file SQL untuk Supabase Dashboard > SQL Editor.
//
//   node scripts/build-cloud-sql.mjs
//       -> database baru: semua migrasi + seed.sql + seed_extra.sql  (dist/cloud-setup.sql)
//   node scripts/build-cloud-sql.mjs --from=20261127000004 --seeds=seed_extra.sql --out=cloud-upgrade.sql
//       -> upgrade database lama: hanya migrasi mulai versi tsb + seed tambahan
//   --no-seed  -> tanpa data contoh
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', 'supabase');
const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value = 'true'] = arg.replace(/^--/, '').split('=');
    return [key, value];
  }),
);

const from = args.from ?? '';
const seeds = args['no-seed'] ? [] : (args.seeds ?? 'seed.sql,seed_extra.sql,seed_exams.sql,seed_finance.sql').split(',').filter(Boolean);
const outName = args.out ?? 'cloud-setup.sql';

const migrations = readdirSync(join(root, 'migrations'))
  .filter((file) => file.endsWith('.sql') && file >= from)
  .sort()
  .map((file) => ({ name: `migrations/${file}`, sql: readFileSync(join(root, 'migrations', file), 'utf8') }));

const parts = [...migrations, ...seeds.map((file) => ({ name: file, sql: readFileSync(join(root, file), 'utf8') }))];

const output = [
  `-- File hasil generate: node scripts/build-cloud-sql.mjs ${process.argv.slice(2).join(' ')} (jangan diedit manual)`,
  // Tiap file dalam transaksinya sendiri: nilai enum baru (mis. role superadmin)
  // baru bisa dipakai setelah transaksi yang menambahkannya di-commit.
  ...parts.map(({ name, sql }) => `\n-- >>>>>>>>>> ${name}\nbegin;\n${sql}\ncommit;`),
  '',
].join('\n');

mkdirSync(join(root, 'dist'), { recursive: true });
const target = join(root, 'dist', outName);
writeFileSync(target, output);
console.log(`OK -> ${target}`);
parts.forEach(({ name }) => console.log(`   - ${name}`));

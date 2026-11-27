# MySQL schema and migrations

`schema.prisma` models users, separate local credentials and server sessions, manager/report and store/rep assignments, stores, visits, six stock products, stock entries and visit-image metadata. IDs are UUID strings; money/installed values are DECIMAL(10,2). User IDs keep their display case and use a separate lowercase binary-collated unique key. Store numbers preserve their leading zeros.

The scaffold baseline creates no business tables. `20261127000000_application` adds the application tables without dropping existing tables/records. All physical foreign keys RESTRICT automatic deletion. Store/visit/user business deletion remains gated while the owner chooses the dependent-record policy; this is independent of MySQL's conservative referential-integrity protection.

```sh
npm run db:validate
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run db:migrate:status
npm run db:check
```

The seed upserts only the six FRS stock products. Passwords are set separately using the approved administrator command, not in migrations or seed files. No fake production accounts are created.

Future schema changes: create a reviewed draft with `npm run db:migrate:dev -- --name <change> --create-only`, using a separate shadow database if required by your local MySQL grants. Review generated SQL before applying it. Do not edit applied migrations, run db push, or reset a shared database. Backups/restore and production retention remain deployment decisions.

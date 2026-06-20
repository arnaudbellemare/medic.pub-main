import { db } from '../db';
import { sql } from 'drizzle-orm';

const requireLocalReset = () => {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required before resetting the database.');
  }

  if (process.env.ALLOW_REMOTE_DB_RESET === 'true') {
    return;
  }

  const parsedDatabaseUrl = new URL(databaseUrl);
  const allowedHosts = new Set(['localhost', '127.0.0.1', '::1']);

  if (!allowedHosts.has(parsedDatabaseUrl.hostname)) {
    throw new Error(
      'Refusing to reset a non-local database. Set ALLOW_REMOTE_DB_RESET=true only for an intentional disposable environment.'
    );
  }
};

async function reset() {
  requireLocalReset();

  console.log('🗑️  Emptying the entire database');

  // Supprimer toutes les tables
  const dropTablesQuery = sql.raw(`
    DO $$ 
    DECLARE 
      r RECORD;
    BEGIN
      FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'DROP TABLE IF EXISTS ' || quote_ident(r.tablename) || ' CASCADE';
      END LOOP;
    END $$;
  `);

  // Supprimer tous les types enum
  const dropEnumsQuery = sql.raw(`
    DO $$ 
    DECLARE 
      r RECORD;
    BEGIN
      FOR r IN (SELECT typname FROM pg_type WHERE typtype = 'e') LOOP
        EXECUTE 'DROP TYPE IF EXISTS ' || quote_ident(r.typname) || ' CASCADE';
      END LOOP;
    END $$;
  `);

  console.log('📨 Sending delete queries...');

  await db.transaction(async (tx) => {
    await tx.execute(dropTablesQuery);
    await tx.execute(dropEnumsQuery);

    console.log('✅ Database emptied');
  });
}

reset().catch((e) => {
  console.error(e);
});

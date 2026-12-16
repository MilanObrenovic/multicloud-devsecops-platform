import { Client } from "pg";
import { describe, expect, inject, it } from "vitest";
import { runMigrations } from "./migrate";

/** Creates an empty database on the test server and returns its URL. */
async function freshDatabase(name: string): Promise<string> {
  const admin = new Client({ connectionString: inject("databaseUrl") });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${name}`);
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();
  const url = new URL(inject("databaseUrl"));
  url.pathname = `/${name}`;
  return url.toString();
}

async function queryOne<T>(databaseUrl: string, text: string): Promise<T> {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    return (await client.query(text)).rows[0] as T;
  } finally {
    await client.end();
  }
}

describe("runMigrations", () => {
  it("creates the schema on an empty database and is idempotent", async () => {
    const url = await freshDatabase("migrate_idempotent");

    await runMigrations(url);
    await runMigrations(url);

    const { count } = await queryOne<{ count: string }>(url, "SELECT count(*) FROM drizzle.__drizzle_migrations");
    expect(Number(count)).toBe(1);
    expect(await queryOne(url, "SELECT to_regclass('public.notes') AS t")).toEqual({ t: "notes" });
  });

  it("is safe to run from several processes at once", async () => {
    const url = await freshDatabase("migrate_concurrent");

    await Promise.all([runMigrations(url), runMigrations(url), runMigrations(url)]);

    const { count } = await queryOne<{ count: string }>(url, "SELECT count(*) FROM drizzle.__drizzle_migrations");
    expect(Number(count)).toBe(1);
  });
});

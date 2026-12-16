import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";
import { runMigrations } from "@/db/migrate";

let container: StartedPostgreSqlContainer | undefined;

/** Starts a throwaway PostgreSQL for the integration project and applies migrations. */
export async function setup(project: TestProject) {
  container = await new PostgreSqlContainer("postgres:18-alpine").start();
  const databaseUrl = container.getConnectionUri();
  await runMigrations(databaseUrl);

  // Inherited by the test workers, which start after global setup.
  process.env.DATABASE_URL = databaseUrl;
  project.provide("databaseUrl", databaseUrl);
}

export async function teardown() {
  await container?.stop();
}

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const notes = pgTable(
  "notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    content: text("content").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // Limits are enforced by the database too, not only by API validation.
    check("notes_title_length", sql`char_length(${table.title}) BETWEEN 1 AND 200`),
    check("notes_content_length", sql`char_length(${table.content}) <= 100000`),
    // Supports keyset pagination ordered by newest first.
    index("notes_created_at_id_idx").on(table.createdAt.desc(), table.id.desc()),
  ],
);

export type NoteRow = typeof notes.$inferSelect;

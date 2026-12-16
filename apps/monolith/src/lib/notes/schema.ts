import { z } from "zod";

export const TITLE_MAX = 200;
export const CONTENT_MAX = 100_000;

const title = z.string().trim().min(1, "Title is required.").max(TITLE_MAX);
const content = z.string().max(CONTENT_MAX);

// Strict objects reject unknown fields, so clients cannot set id or timestamps.
export const createNoteSchema = z.strictObject({
  title,
  content: content.default(""),
});

export const updateNoteSchema = z
  .strictObject({
    title: title.optional(),
    content: content.optional(),
  })
  .refine((value) => value.title !== undefined || value.content !== undefined, {
    message: "Provide at least one of: title, content.",
  });

export const listNotesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(512).optional(),
});

export const noteIdSchema = z.uuid();

export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;

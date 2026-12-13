import { z } from 'zod';
import { badRequest } from './errors.js';

const MAX_ID = 2147483647;

const idSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'Identifikuesi nuk është i vlefshëm.')
  .transform(Number)
  .refine((n) => n <= MAX_ID, 'Identifikuesi nuk është i vlefshëm.');

const noNulChar = (s) => !s.includes('\u0000');

const patchNoteSchema = z
  .object({
    title: z
      .string({ invalid_type_error: 'Titulli duhet të jetë tekst.' })
      .trim()
      .min(1, 'Titulli nuk mund të jetë bosh.')
      .max(200, 'Titulli nuk mund të kalojë 200 karaktere.')
      .refine(noNulChar, 'Titulli përmban karaktere të palejuara.')
      .optional(),
    body: z
      .string({ invalid_type_error: 'Teksti duhet të jetë tekst.' })
      .max(50000, 'Teksti nuk mund të kalojë 50,000 karaktere.')
      .refine(noNulChar, 'Teksti përmban karaktere të palejuara.')
      .optional(),
  })
  .strict('Kërkesa përmban fusha që nuk lejohen.')
  .refine((data) => data.title !== undefined || data.body !== undefined, {
    message: 'Dërgoni të paktën titullin ose tekstin për ta ndryshuar.',
  });

// Runs a zod schema and turns a failure into our own 400.
// Per-field messages go into `errors`, the first message is the main one.
function validate(schema, data) {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  const errors = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join('.') || '_';
    if (!errors[field]) errors[field] = issue.message;
  }
  const err = badRequest(result.error.issues[0].message);
  err.errors = errors;
  throw err;
}

export const parseId = (value) => validate(idSchema, value);

// req.body is undefined in Express 5 when nothing was sent
export const parsePatchNote = (body) => validate(patchNoteSchema, body ?? {});

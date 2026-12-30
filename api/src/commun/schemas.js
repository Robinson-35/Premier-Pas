import { z } from 'zod';

export const schemaId = z.object({ id: z.coerce.number().int().positive() });

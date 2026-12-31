import { z } from 'zod';

/** Numéro français, accepté sous les formes 06 12 34 56 78 ou +33 6 12 34 56 78, stocké en +33… */
export const schemaTelephone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.-]/g, ''))
  .refine(
    (v) => /^(?:0[1-9]\d{8}|\+33[1-9]\d{8})$/.test(v),
    'Numéro de téléphone français attendu.',
  )
  .transform((v) => (v.startsWith('0') ? `+33${v.slice(1)}` : v));

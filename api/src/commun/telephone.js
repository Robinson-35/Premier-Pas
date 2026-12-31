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

/** +33639980011 → 06 39 98 00 11 */
export function afficherTelephone(telephone) {
  if (!telephone) return null;
  const national = telephone.startsWith('+33') ? `0${telephone.slice(3)}` : telephone;
  return national.replace(/(\d{2})(?=\d)/g, '$1 ');
}

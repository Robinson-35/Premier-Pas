/** Valide et remplace req.body (ou les paramètres) par la version nettoyée par Zod. */
export const validerCorps = (schema) => (req, _res, next) => {
  req.corps = schema.parse(req.body ?? {});
  next();
};

export const validerParams = (schema) => (req, _res, next) => {
  req.parametres = schema.parse(req.params);
  next();
};

export const validerRequete = (schema) => (req, _res, next) => {
  req.filtres = schema.parse(req.query);
  next();
};

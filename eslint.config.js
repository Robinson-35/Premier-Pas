import js from '@eslint/js';
import globals from 'globals';
import security from 'eslint-plugin-security';

export default [
  { ignores: ['**/node_modules/**', '**/dist/**', '**/coverage/**'] },
  js.configs.recommended,
  security.configs.recommended,
  {
    files: ['api/**/*.js', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.node } },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-console': 'error',
      eqeqeq: 'error',
      'prefer-const': 'error',
      complexity: ['warn', 10],
      'max-lines-per-function': ['warn', { max: 60, skipBlankLines: true, skipComments: true }],
      // Les accès par clé viennent toujours de données validées par Zod.
      'security/detect-object-injection': 'off',
    },
  },
  {
    files: ['api/tests/**/*.js', 'api/scripts/**/*.js', 'api/seed/**/*.js'],
    rules: { 'max-lines-per-function': 'off', 'no-console': 'off' },
  },
];

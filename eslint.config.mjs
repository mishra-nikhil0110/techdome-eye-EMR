import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import sonarjs from 'eslint-plugin-sonarjs';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/coverage/**',
      '**/next-env.d.ts',
    ],
  },
  eslint.configs.recommended,
  sonarjs.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.strict, tseslint.configs.stylistic],
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true }],
      'max-params': ['error', 7],
      complexity: ['error', 8],
    },
  },
  {
    files: ['**/*.tsx', '**/use-*.ts'],
    rules: { 'max-lines-per-function': ['error', { max: 60, skipBlankLines: true }] },
  },
  {
    files: ['**/*.{test,dbtest}.{ts,tsx}'],
    rules: { 'max-lines-per-function': 'off', 'sonarjs/assertions-in-tests': 'off' },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: {
      globals: { module: 'writable', require: 'readonly', __dirname: 'readonly' },
    },
  },
  prettier,
);

import { defineConfig } from 'eslint/config';
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import importPlugin from 'eslint-plugin-import';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import reactRefreshPlugin from 'eslint-plugin-react-refresh';
// @ts-expect-error -- no type declarations shipped
import checkFilePlugin from 'eslint-plugin-check-file';
import globals from 'globals';
import pluginRouter from '@tanstack/eslint-plugin-router';

// `@finance/shared` has no root export; import through its sub-paths (CLAUDE.md, packages/shared).
const sharedRootImport = {
  name: '@finance/shared',
  message:
    'Import through a sub-path: @finance/shared/constants, /schemas/<name> or /types/<name>.',
};

// Vitest focus markers (`describe.only`, `it.only`, `test.only`, and their `.each` forms) silently
// skip the rest of a file's tests.
const focusMarkerSelectors = [
  "CallExpression > MemberExpression.callee[object.name=/^(describe|it|test)$/][property.name='only']",
  "MemberExpression[object.object.name=/^(describe|it|test)$/][object.property.name='only']",
].map((selector) => ({
  selector,
  message: 'Remove the .only focus marker before committing.',
}));

export default defineConfig(
  // ── Global ignores ─────────────────────────────────────────────────────────
  { ignores: ['**/*.d.ts', '**/dist/**', '.claude/**'] },

  // ── Base: all files ────────────────────────────────────────────────────────
  // JS-only recommended rules applied globally (no type-checking required)
  eslint.configs.recommended,
  ...pluginRouter.configs['flat/recommended'],
  tseslint.configs.strict,
  tseslint.configs.stylistic,

  // ── TypeScript: type-checked rules scoped to TS/TSX files only ─────────────
  // recommendedTypeChecked requires a TS program, so it must be scoped to files
  // covered by tsconfig. Applying it globally causes errors on .js/.mjs files.
  {
    name: 'ts/type-checked',
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
    rules: {
      // 'sort-imports': [
      //   'error',
      //   {
      //     ignoreCase: true,
      //     ignoreDeclarationSort: false,
      //     ignoreMemberSort: false,
      //     memberSyntaxSortOrder: ['none', 'all', 'multiple', 'single'],
      //   },
      // ],
      eqeqeq: ['error', 'always'],
      'no-console': 'warn',
      'no-throw-literal': 'off', // superseded by @typescript-eslint/only-throw-error (from recommendedTypeChecked)
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/return-await': ['error', 'in-try-catch'],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports' },
      ],
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: 'default',
          format: ['camelCase'],
          leadingUnderscore: 'allow',
        },
        {
          selector: 'variable',
          format: ['camelCase', 'PascalCase', 'UPPER_CASE'],
          leadingUnderscore: 'allow',
        },
        { selector: 'function', format: ['camelCase', 'PascalCase'] },
        {
          selector: 'parameter',
          format: ['camelCase'],
          leadingUnderscore: 'allow',
        },
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'enumMember', format: ['UPPER_CASE', 'PascalCase'] },
        { selector: 'objectLiteralProperty', format: null },
        { selector: 'typeProperty', format: null },
        { selector: 'variable', modifiers: ['destructured'], format: null },
        { selector: 'import', format: ['camelCase', 'PascalCase'] },
      ],
    },
  },

  {
    name: 'ts/type-checked',
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: [
            'apps/api/drizzle.config.ts',
            'apps/api/drizzle.test.config.ts',
          ],
        },
      },
    },
  },

  // ── Plain JS files: disable type-checked rules that require a TS program ──
  {
    name: 'js/disable-type-checked',
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // ── Web: feature boundary enforcement ─────────────────────────────────────
  {
    name: 'web/feature-boundaries',
    files: ['apps/web/src/**/*.{ts,tsx}'],
    plugins: { import: importPlugin },
    settings: {
      'import/resolver': {
        typescript: {
          project: './apps/web/tsconfig.json',
        },
      },
    },
    rules: {
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './apps/web/src/features/accounts',
              from: './apps/web/src/features',
              except: ['./accounts'],
            },
            {
              target: './apps/web/src/features/anticipated-budget',
              from: './apps/web/src/features',
              except: ['./anticipated-budget'],
            },
            {
              target: './apps/web/src/features/auth',
              from: './apps/web/src/features',
              except: ['./auth'],
            },
            {
              target: './apps/web/src/features/config',
              from: './apps/web/src/features',
              except: ['./config'],
            },
            {
              target: './apps/web/src/features/dashboards',
              from: './apps/web/src/features',
              except: ['./dashboards'],
            },
            {
              target: './apps/web/src/features/import',
              from: './apps/web/src/features',
              except: ['./import'],
            },
            {
              target: './apps/web/src/features/transactions',
              from: './apps/web/src/features',
              except: ['./transactions'],
            },
            {
              target: [
                './apps/web/src/components/*',
                './apps/web/src/hooks',
                './apps/web/src/lib',
                './packages/shared/src/*',
              ],
              from: ['./apps/web/src/features'],
            },
            // Cross-app isolation (merged here to avoid flat-config rule override)
            {
              target: './apps/web',
              from: './apps/api',
              message:
                'apps/web must not import from apps/api. Use @finance/shared for shared types.',
            },
          ],
        },
      ],
    },
  },

  // ── Web: .tsx filenames must be PascalCase (excludes main.tsx) ────────────
  {
    name: 'web/filename-tsx-pascal-case',
    files: ['apps/web/src/**/*.tsx'],
    ignores: [
      'apps/web/src/main.tsx',
      'apps/web/src/router.tsx',
      'apps/web/src/**/hooks/*.tsx',
    ],
    plugins: { 'check-file': checkFilePlugin },
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        { '**/*.tsx': 'PASCAL_CASE' },
        { ignoreMiddleExtensions: true },
      ],
    },
  },

  // ── Web: .ts filenames must be camelCase (excludes .d.ts) ─────────────────
  {
    name: 'web/filename-ts-camel-case',
    files: ['apps/web/src/**/*.ts'],
    ignores: ['apps/web/src/**/*.d.ts'],
    plugins: { 'check-file': checkFilePlugin },
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        { '**/*.ts': 'CAMEL_CASE' },
        { ignoreMiddleExtensions: true },
      ],
    },
  },

  // ── Web: React rules + browser globals ────────────────────────────────────
  {
    name: 'web/react',
    files: ['apps/web/src/**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooksPlugin,
      'react-refresh': reactRefreshPlugin,
    },
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      // no-console is already set in ts/type-checked; not repeated here
    },
  },

  // ── API: node globals ──────────────────────────────────────────────────────
  {
    name: 'api/node-globals',
    files: ['apps/api/src/**/*.ts'],
    languageOptions: {
      globals: globals.node,
    },
  },

  // ── API: feature boundary enforcement ─────────────────────────────────────
  {
    name: 'api/feature-boundaries',
    files: ['apps/api/src/**/*.ts'],
    plugins: { import: importPlugin },
    settings: {
      'import/resolver': {
        typescript: {
          project: './apps/api/tsconfig.json',
        },
      },
    },
    rules: {
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './apps/api/src/features/accounts',
              from: './apps/api/src/features',
              except: ['./accounts'],
            },
            {
              target: './apps/api/src/features/anticipated-budget',
              from: './apps/api/src/features',
              except: ['./anticipated-budget'],
            },
            {
              target: './apps/api/src/features/auth',
              from: './apps/api/src/features',
              except: ['./auth'],
            },
            {
              target: './apps/api/src/features/categories',
              from: './apps/api/src/features',
              except: ['./categories'],
            },
            {
              target: './apps/api/src/features/categorization-rules',
              from: './apps/api/src/features',
              except: ['./categorization-rules'],
            },
            {
              target: './apps/api/src/features/dashboards',
              from: './apps/api/src/features',
              except: ['./dashboards'],
            },
            {
              target: './apps/api/src/features/dashboards/expenses',
              from: './apps/api/src/features/dashboards',
              except: ['./expenses'],
            },
            {
              target: './apps/api/src/features/dashboards/income',
              from: './apps/api/src/features/dashboards',
              except: ['./income'],
            },
            {
              target: './apps/api/src/features/dashboards/snapshot',
              from: './apps/api/src/features/dashboards',
              except: ['./snapshot'],
            },
            {
              target: './apps/api/src/features/dashboards/ytd',
              from: './apps/api/src/features/dashboards',
              except: ['./ytd'],
            },
            {
              target: './apps/api/src/features/imports',
              from: './apps/api/src/features',
              except: ['./imports'],
            },
            {
              target: './apps/api/src/features/investments',
              from: './apps/api/src/features',
              except: ['./investments'],
            },
            {
              target: './apps/api/src/features/tags',
              from: './apps/api/src/features',
              except: ['./tags'],
            },
            {
              target: './apps/api/src/features/transactions',
              from: './apps/api/src/features',
              except: ['./transactions'],
            },
            {
              target: './apps/api/src/features/transfers',
              from: './apps/api/src/features',
              except: ['./transfers'],
            },
            {
              target: './apps/api/src/features/user-config',
              from: './apps/api/src/features',
              except: ['./user-config'],
            },
            {
              target: [
                './apps/api/src/db',
                './apps/api/src/lib',
                './apps/api/src/middleware',
                './apps/api/src/pipelines',
                './apps/api/src/routes',
                './apps/api/src/types',
                './packages/shared/src/*',
              ],
              from: ['./apps/api/src/features'],
            },
            // Cross-app isolation (merged here to avoid flat-config rule override)
            {
              target: './apps/api',
              from: './apps/web',
              message: 'apps/api must not import from apps/web.',
            },
          ],
        },
      ],
    },
  },

  // ── API: .ts filenames must be kebab-case ─────────────────────────────────
  {
    name: 'api/filename-ts-kebab-case',
    files: ['apps/api/src/**/*.ts'],
    plugins: { 'check-file': checkFilePlugin },
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        { '**/*.ts': 'KEBAB_CASE' },
        { ignoreMiddleExtensions: true },
      ],
    },
  },
  // ── API: allow req.user! assertions in route handlers ────────────────────
  // {
  //   name: 'api/routes-non-null-assertion',
  //   files: ['apps/api/src/**/*.routes.ts'],
  //   rules: {
  //     '@typescript-eslint/no-non-null-assertion': 'off',
  //   },
  // },

  // Don't need after switching to Express v5
  // ── API: allow void-returning promises in route handlers ─────────────────
  // {
  //   files: ['**/*.routes.ts'],
  //   rules: {
  //     '@typescript-eslint/no-misused-promises': [
  //       'error',
  //       {
  //         checksVoidReturn: { arguments: false },
  //       },
  //     ],
  //   },
  // }

  // ── Monorepo: shared package isolation ────────────────────────────────────
  // Enforces the dependency arrow:  apps/web → @finance/shared ← apps/api
  // Cross-app zones (web↔api) live in their respective feature-boundary configs
  // to avoid flat-config rule override (later config wins for the same rule).
  {
    name: 'monorepo/shared-pkg-isolation',
    files: ['packages/**/*.{ts,tsx}'],
    plugins: { import: importPlugin },
    rules: {
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './packages/shared',
              from: './apps',
              message:
                'packages/shared must not import from apps. It is a leaf dependency consumed by apps.',
            },
          ],
        },
      ],
    },
  },

  // ── API: seed scripts may import from features (they are dev-only orchestrators) ──
  {
    name: 'api/seed-scripts-feature-access',
    files: [
      'apps/api/src/db/seeders/**/*.ts',
      'apps/api/src/scripts/**/*.ts',
    ],
    plugins: { import: importPlugin },
    rules: {
      'import/no-restricted-paths': 'off',
    },
  },

  // ── Repo conventions: focus markers, shared root import, debugger ─────────
  // Each rule measured at 0 findings over src before going in as `error` (quality gate B1).
  {
    name: 'repo/conventions',
    files: ['**/*.{ts,tsx}'],
    rules: {
      'no-debugger': 'error',
      'no-restricted-syntax': ['error', ...focusMarkerSelectors],
      'no-restricted-imports': ['error', { paths: [sharedRootImport] }],
    },
  },

  // ── API: intra-feature layer ordering  (routes → services → db) ───────────
  // Service files sit below route handlers; they must not reach upward into routes.
  // Repeats sharedRootImport: a later config replaces an earlier one's options for the same rule.
  {
    name: 'api/layer-ordering',
    files: ['apps/api/src/features/**/*.services.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [sharedRootImport],
          patterns: [
            {
              group: ['*.routes', '*.routes.ts'],
              message:
                'Service files must not import from route files. Data flows routes → services → db.',
            },
          ],
        },
      ],
    },
  },
  // ── Web: only throw Error objects (allows TanStack Router's Redirect and NotFoundError) ───────────
  /**From Tanstack Router docs - To ensure it (typescript-eslint) does not conflict with TanStack Router,
   * you should allow redirect and notFound as throwable objects. */
  {
    name: 'web/only-throw-errors',
    files: ['apps/web/src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/only-throw-error': [
        'error',
        {
          allow: [
            {
              from: 'package',
              package: '@tanstack/router-core',
              name: 'Redirect',
            },
            {
              from: 'package',
              package: '@tanstack/router-core',
              name: 'NotFoundError',
            },
          ],
        },
      ],
    },
  }
);

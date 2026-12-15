import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { visualizer } from 'rollup-plugin-visualizer';
import {
  build,
  configDefaults,
  defineConfig,
  lazyPlugins,
  type Plugin,
} from 'vite-plus';

const BOOT_SCRIPT_TAG =
  '<script type="module" src="/src/boot/boot.ts"></script>';

/**
 * In the build, the connection screen's script (src/boot) is bundled on its
 * own and inlined in index.html: it runs as the page parses, so the sequence
 * and its skip never wait for the app bundle and its preloads.
 */
const inlineBootScreen = (): Plugin => ({
  name: 'dreadcast:inline-boot-screen',
  apply: 'build',
  transformIndexHtml: {
    order: 'pre',
    async handler(html) {
      if (!html.includes(BOOT_SCRIPT_TAG)) {
        throw new Error(`index.html lost its boot script: ${BOOT_SCRIPT_TAG}`);
      }
      const result = await build({
        configFile: false,
        logLevel: 'warn',
        build: {
          write: false,
          minify: true,
          lib: {
            entry: path.resolve(import.meta.dirname, 'src/boot/boot.ts'),
            formats: ['iife'],
            name: 'dreadcastBoot',
          },
        },
      });
      const outputs = Array.isArray(result) ? result : [result];
      const chunk = outputs
        .flatMap((output) => ('output' in output ? output.output : []))
        .find((file) => file.type === 'chunk');
      if (!chunk || chunk.type !== 'chunk') {
        throw new Error('The boot screen script did not build.');
      }
      const code = chunk.code.replaceAll('</script', '<\\/script');
      return html.replace(BOOT_SCRIPT_TAG, () => `<script>${code}</script>`);
    },
  },
});

// https://viteplus.dev/config/
export default defineConfig(({ mode }) => ({
  // Pre-commit hook (.vite-hooks): formats and lints the staged files.
  staged: {
    '*': 'vp check --fix',
  },
  lint: {
    plugins: ['oxc', 'typescript', 'unicorn', 'react', 'jsx-a11y'],
    jsPlugins: [
      '@tanstack/eslint-plugin-query',
      {
        name: 'vite-plus',
        specifier: 'vite-plus/oxlint-plugin',
      },
    ],
    categories: {
      correctness: 'warn',
    },
    env: {
      builtin: true,
    },
    ignorePatterns: [
      'dist',
      'dist-server',
      'node_modules',
      '**/*.d.ts',
      'coverage',
      '**/*.gen.ts',
      // Other checkouts of the project (git worktrees).
      '.claude/**',
      'test-results',
      'playwright-report',
    ],
    rules: {
      '@tanstack/query/exhaustive-deps': 'error',
      '@tanstack/query/no-rest-destructuring': 'warn',
      '@tanstack/query/stable-query-client': 'error',
      '@tanstack/query/no-unstable-deps': 'error',
      '@tanstack/query/infinite-query-property-order': 'error',
      '@tanstack/query/no-void-query-fn': 'error',
      '@tanstack/query/mutation-property-order': 'error',
      'vite-plus/prefer-vite-plus-imports': 'error',
    },
    overrides: [
      {
        files: ['{src,api,server,scripts}/**/*.{ts,tsx,js,jsx}'],
        rules: {
          'no-console': 'warn',
          'no-debugger': 'warn',
          'react/react-in-jsx-scope': 'off',
          'jsx-a11y/anchor-is-valid': 'warn',
          'no-unused-vars': [
            'warn',
            {
              vars: 'all',
              args: 'after-used',
              ignoreRestSiblings: true,
              varsIgnorePattern: '^_',
            },
          ],
          'react/rules-of-hooks': 'error',
          'react/exhaustive-deps': 'warn',
          'typescript/no-explicit-any': 'warn',
          'typescript/explicit-module-boundary-types': 'off',
          'typescript/consistent-type-imports': 'warn',
          'typescript/consistent-type-definitions': ['warn', 'interface'],
        },
        env: {
          es2026: true,
          browser: true,
          node: true,
        },
      },
      {
        files: ['*.config.js'],
        rules: {
          'no-console': 'off',
        },
        env: {
          es2026: true,
        },
      },
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  fmt: {
    semi: true,
    singleQuote: true,
    trailingComma: 'all',
    printWidth: 80,
    tabWidth: 2,
    endOfLine: 'lf',
    sortPackageJson: false,
    // External packages, then relative imports, then the `@/` and `@server/`
    // aliases, a blank line between groups (former ESLint import/order).
    sortImports: {
      groups: [
        ['builtin', 'external'],
        ['parent', 'sibling', 'index', 'style'],
        ['internal', 'subpath'],
        'unknown',
      ],
      internalPattern: ['@/', '@server/'],
    },
    ignorePatterns: [
      'node_modules',
      'dist',
      'dist-server',
      'coverage',
      'public/assets',
      '**/*.gen.ts',
      'test-results',
      'playwright-report',
      // Written by release-please and drizzle-kit.
      'CHANGELOG.md',
      '.release-please-manifest.json',
      'server/db/migrations/meta/**',
      // Vendored agent skills, and other checkouts (git worktrees).
      '.github/skills/**',
      '.claude/**',
    ],
  },
  // `vp pack`: the Node server with its dependencies, so the Docker image
  // needs no node_modules.
  pack: {
    entry: { index: 'server/node.ts' },
    outDir: 'dist-server',
    platform: 'node',
    format: 'esm',
    target: 'node26',
    tsconfig: 'tsconfig.server.json',
    sourcemap: true,
    dts: false,
    fixedExtension: false,
    // Rolldown gives the bundled CommonJS dependencies their require().
    deps: { alwaysBundle: [/./], onlyBundle: false },
  },
  plugins: lazyPlugins(() => [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react({ tsDecorators: true }),
    inlineBootScreen(),
    ...(mode === 'analyze'
      ? [
          visualizer({
            filename: 'dist/stats.html',
            open: false,
            gzipSize: true,
            brotliSize: true,
          }),
        ]
      : []),
  ]),
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      // API contract shared with the backend (typed client).
      '@server': path.resolve(import.meta.dirname, './server'),
    },
  },
  server: {
    proxy: {
      '/api': {
        // Production (forge) by default; API_PROXY_TARGET=http://localhost:3001
        // to use `pnpm dev:api`.
        target:
          process.env.API_PROXY_TARGET ?? 'https://dc-simulator.isilinbn.fr',
        changeOrigin: true,
        secure: true,
      },
    },
  },
  test: {
    // .claude/worktrees holds other checkouts of the project.
    exclude: [...configDefaults.exclude, '.claude/**', 'e2e/**'],
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              debugName: 'vendor-split',
              name(id) {
                if (!id.includes('node_modules')) return null;

                if (id.includes('@tanstack')) return 'tanstack';
                if (id.includes('@dnd-kit')) return 'dnd';
                if (id.includes('@base-ui')) return 'base-ui';

                return 'vendor';
              },
            },
          ],
        },
      },
    },
  },
}));

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { pathToFileURL } from 'node:url';

const apiTarget = process.env.AW_LOCAL_API_URL || 'http://localhost:7001';
const autowonderPluginPath = process.env.AUTOWONDER_VITE_PLUGIN;
const autowonderPlugin = autowonderPluginPath
  ? import(pathToFileURL(autowonderPluginPath).href).then(({ default: previewPlugin }) => previewPlugin())
  : undefined;

export default defineConfig({
  base: autowonderPluginPath ? process.env.VITE_BASE : undefined,
  plugins: [react(), autowonderPlugin, {
    name: 'autowonder-dev-server',
    apply: 'serve',
    // Hosted design previews have no backend. Serve the minimal read-only
    // endpoints the shell needs to boot so the prototype is navigable.
    configureServer(server) {
      if (!autowonderPluginPath) return;
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';
        const assetBase = process.env.VITE_BASE || '/';
        const send = (data: unknown) => {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify({ success: true, data }));
        };
        if (url.startsWith('/api/platform/branding/public')) {
          return send({
            platformName: 'AutoWonder',
            logoUrl: `${assetBase}logo.svg`,
            themeKey: 'aliyun-orange',
            primaryColor: '#f97316',
            domain: null,
            mcpBaseUrl: '',
            recommendedRuntimeVersion: '0.3.48',
            deploymentVersion: 'design-preview',
            communityEdition: false,
            canManage: false,
          });
        }
        if (url.startsWith('/api/workspaces/current/membership')) {
          return send({ accessLevel: 'ADMIN', readOnlyDomains: [] });
        }
        if (url.startsWith('/api/workspace-guide')) {
          return send({
            eligible: false,
            status: null,
            stage: null,
            substep: null,
            conversationId: null,
            clientMessageId: null,
            version: null,
            globallyDisabled: true,
            capabilityReady: false,
          });
        }
        next();
      });
    },
    config(config, { mode, isPreview }) {
      const hostedPreview = config.base?.startsWith('/design-preview/');
      return {
        ...(hostedPreview && mode === 'autowonder' && !isPreview && {
          experimental: { bundledDev: true },
        }),
        server: {
          strictPort: config.server?.strictPort ?? (mode !== 'autowonder'),
          ...(!hostedPreview && {
            // CLI --port has been merged before this hook.
            origin: `http://127.0.0.1:${config.server?.port ?? 3000}`,
            proxy: {
              '/design-preview': { target: apiTarget, changeOrigin: true, ws: true },
            },
          }),
        },
      };
    },
  }],
  // Java deployments replace the entire asset set. Keep all executable code and
  // styles in the initial load so open tabs never need retired release chunks.
  // Measured 2026-11-05: entry JS gzip ~1.75 -> ~2.97 MB (+1.22 MB); all JS
  // stays ~2.98 MB. This trades first-load cost for uninterrupted later navigation.
  // Restore splitting only with cross-release asset retention; see docs/frontend-deployment.md.
  build: {
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: autowonderPluginPath ? Number(process.env.PORT ?? 3000) : 3000,
    cors: {
      origin: [
        /^https?:\/\/(?:(?:[^:]+\.)?localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/,
        new URL(apiTarget).origin,
      ],
    },
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/ws': {
        target: apiTarget.replace(/^http/, 'ws'),
        ws: true,
      },
      '/preview-inspector': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    testTimeout: 10000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      // 本仓基线存在既有失败用例，默认 false 会让覆盖率报告永远不落盘。
      reportOnFailure: true,
      // 不设全局阈值：存量覆盖率未知，全局门槛会让构建直接红掉。
      // 增量覆盖率靠 `pnpm run test:coverage` 的报告逐文件核对。
      exclude: [
        'src/test/**',
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/*.d.ts',
        '**/main.tsx',
      ],
    },
  },
});

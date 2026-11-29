import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { buildRobotsTxt, buildSitemapXml, normalizeSiteUrl } from './scripts/generate-seo-files.mjs'

function seoEnvPlugin(rawSiteUrl: string, siteLastmod: string | undefined, outDirName: string): Plugin {
  const siteUrl = normalizeSiteUrl(rawSiteUrl)
  return {
    name: 'ateevibes-seo-env',
    transformIndexHtml(html) {
      return html.replace(/https:\/\/ateevibes\.com/g, siteUrl)
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), outDirName)
      if (fs.existsSync(distDir)) {
        fs.writeFileSync(path.join(distDir, 'robots.txt'), buildRobotsTxt(siteUrl), 'utf8')
        fs.writeFileSync(
          path.join(distDir, 'sitemap.xml'),
          buildSitemapXml(siteUrl, siteLastmod),
          'utf8',
        )
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (mode === 'production') {
    if (!env.VITE_SITE_URL) {
      throw new Error('VITE_SITE_URL must be set for production builds (see .env.example).')
    }
    if (!env.VITE_API_BASE_URL || !env.VITE_API_BASE_URL.trim().startsWith('https://')) {
      throw new Error('VITE_API_BASE_URL must be set to an https:// URL for production builds (see .env.example).')
    }
  }
  const outDirName = 'dist'
  return {
    plugins: [react(), seoEnvPlugin(env.VITE_SITE_URL || '', env.SITE_LASTMOD, outDirName)],
    build: {
      outDir: outDirName,
      chunkSizeWarningLimit: 800,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router-dom/')
            ) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/framer-motion/') || id.includes('node_modules/lenis/')) {
              return 'vendor-motion';
            }
            if (id.includes('node_modules/lucide-react/')) {
              return 'vendor-icons';
            }
          },
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/setupTests.ts'],
    },
  }
})

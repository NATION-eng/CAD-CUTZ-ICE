import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react-swc'

/**
 * Injects the live deployment's absolute HTTPS URL into Open Graph / Twitter
 * meta tags during production builds on Vercel so link previews always resolve
 * to the deployed domain's own /icons/og-image.png.
 */
function absoluteOgMetaPlugin(): Plugin {
  const host =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    ''

  return {
    name: 'absolute-og-meta',
    transformIndexHtml(html) {
      if (!host) return html
      const origin = host.startsWith('http') ? host : `https://${host}`
      const ogImageUrl = `${origin}/icons/og-image.png`
      return html
        .replace(
          'https://cad-cutz-ice.vercel.app/',
          `${origin}/`
        )
        .replaceAll(
          'https://raw.githubusercontent.com/NATION-eng/CAD-CUTZ-ICE/main/public/icons/og-image.png',
          ogImageUrl
        )
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), absoluteOgMetaPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    cors: true,
  },
})

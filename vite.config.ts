import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

function publicMetadata(): Plugin {
  const description = '面向自托管 Umami 的独立分析工作台。'
  const schema = {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication',
    name: 'Umami Lens', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', description,
  }
  return {
    name: 'umami-lens-metadata',
    transformIndexHtml(html) {
      return html.replace('noindex, nofollow', 'index, follow').replace('</head>', `
    <meta property="og:type" content="website" />
    <meta property="og:title" content="Umami Lens" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="/favicon.svg" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="Umami Lens" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="/favicon.svg" />
    <script type="application/ld+json">${JSON.stringify(schema)}</script>
  </head>`)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')
  const target = env.VITE_PROXY_TARGET?.trim()
  return {
    plugins: [vue(), env.VITE_ALLOW_INDEX === 'true' && publicMetadata()],
    server: {
      host: '127.0.0.1',
      port: 4173,
      proxy: target ? { '/api': { target, changeOrigin: true } } : undefined,
    },
  }
})

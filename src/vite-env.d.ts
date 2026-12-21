interface ImportMetaEnv {
  readonly VITE_PROXY_TARGET?: string
  readonly VITE_UMAMI_URL?: string
  readonly VITE_ALLOW_INDEX?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

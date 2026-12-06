/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Supabase project URL. Leave unset to run in local-only mode. */
  readonly VITE_SUPABASE_URL?: string
  /** Supabase publishable (anon) key — safe to ship to the browser. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

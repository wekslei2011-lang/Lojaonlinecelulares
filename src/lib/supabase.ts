import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface PublicSupabaseConfig {
  url: string;
  anonKey: string;
  configured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
  schemaReady: boolean;
  allowedAdminEmail: string;
}

declare global {
  interface Window {
    __VOLTHUB_PUBLIC_CONFIG__?: {
      supabaseUrl?: string;
      supabaseAnonKey?: string;
      backendConfigured?: boolean;
      hasUrl?: boolean;
      hasAnonKey?: boolean;
      hasServiceRoleKey?: boolean;
      schemaReady?: boolean;
      allowedAdminEmail?: string;
    };
  }
}

let cachedClient: SupabaseClient | null = null;
let cachedConfig: PublicSupabaseConfig | null = null;

export function getBootstrappedPublicConfig(): PublicSupabaseConfig {
  const injected = typeof window !== 'undefined' ? window.__VOLTHUB_PUBLIC_CONFIG__ : undefined;
  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  const url = injected?.supabaseUrl || envUrl;
  const anonKey = injected?.supabaseAnonKey || envKey;
  const backendConfigured = injected ? Boolean(injected.backendConfigured) : false;

  return {
    url,
    anonKey,
    configured: Boolean(url && anonKey && backendConfigured),
    hasUrl: Boolean(injected?.hasUrl ?? url),
    hasAnonKey: Boolean(injected?.hasAnonKey ?? anonKey),
    hasServiceRoleKey: Boolean(injected?.hasServiceRoleKey ?? backendConfigured),
    schemaReady: Boolean(injected?.schemaReady),
    allowedAdminEmail: injected?.allowedAdminEmail || 'wekslei8@gmail.com',
  };
}

export async function getPublicConfig(forceRefresh = false): Promise<PublicSupabaseConfig> {
  if (cachedConfig && cachedConfig.configured && !forceRefresh) {
    return cachedConfig;
  }

  const fallback = getBootstrappedPublicConfig();

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(`/api/public-config?t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: {
          'Cache-Control': 'no-cache',
          Accept: 'application/json',
        },
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        const url = data.supabaseUrl || fallback.url;
        const anonKey = data.supabaseAnonKey || fallback.anonKey;
        const configured = Boolean(url && anonKey && data.backendConfigured);
        const result: PublicSupabaseConfig = {
          url,
          anonKey,
          configured,
          hasUrl: Boolean(data.hasUrl ?? url),
          hasAnonKey: Boolean(data.hasAnonKey ?? anonKey),
          hasServiceRoleKey: Boolean(data.hasServiceRoleKey ?? data.backendConfigured),
          schemaReady: Boolean(data.schemaReady),
          allowedAdminEmail: data.allowedAdminEmail || fallback.allowedAdminEmail,
        };
        if (configured) {
          cachedConfig = result;
        }
        return result;
      }
    } catch {
      await new Promise((r) => setTimeout(r, 350));
    }
  }

  if (fallback.configured) {
    cachedConfig = fallback;
    return fallback;
  }

  return fallback;
}

export async function getSupabaseBrowserClient(): Promise<SupabaseClient | null> {
  if (cachedClient) return cachedClient;
  const cfg = await getPublicConfig();
  if (!cfg.url || !cfg.anonKey) return null;
  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return cachedClient;
}

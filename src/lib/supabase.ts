import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface PublicSupabaseConfig {
  url: string;
  anonKey: string;
  configured: boolean;
  schemaReady: boolean;
  allowedAdminEmail: string;
}

let cachedClient: SupabaseClient | null = null;
let cachedConfig: PublicSupabaseConfig | null = null;

export async function getPublicConfig(forceRefresh = false): Promise<PublicSupabaseConfig> {
  if (cachedConfig && cachedConfig.configured && !forceRefresh) {
    return cachedConfig;
  }

  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(`/api/public-config?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (res.ok) {
        const data = await res.json();
        const url = data.supabaseUrl || envUrl;
        const anonKey = data.supabaseAnonKey || envKey;
        const configured = Boolean(url && anonKey && data.backendConfigured);
        const result: PublicSupabaseConfig = {
          url,
          anonKey,
          configured,
          schemaReady: Boolean(data.schemaReady),
          allowedAdminEmail: data.allowedAdminEmail || 'wekslei8@gmail.com',
        };
        if (configured) {
          cachedConfig = result;
        }
        return result;
      }
    } catch {
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  return {
    url: envUrl,
    anonKey: envKey,
    configured: Boolean(envUrl && envKey),
    schemaReady: false,
    allowedAdminEmail: 'wekslei8@gmail.com',
  };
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

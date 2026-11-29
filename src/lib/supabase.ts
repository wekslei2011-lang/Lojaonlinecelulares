import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedConfig: { url: string; anonKey: string; configured: boolean; allowedAdminEmail: string } | null = null;

export async function getPublicConfig(): Promise<{
  url: string;
  anonKey: string;
  configured: boolean;
  allowedAdminEmail: string;
}> {
  if (cachedConfig) return cachedConfig;

  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

  try {
    const res = await fetch('/api/public-config');
    if (res.ok) {
      const data = await res.json();
      cachedConfig = {
        url: data.supabaseUrl || envUrl,
        anonKey: data.supabaseAnonKey || envKey,
        configured: Boolean((data.supabaseUrl || envUrl) && (data.supabaseAnonKey || envKey) && data.backendConfigured),
        allowedAdminEmail: data.allowedAdminEmail || 'wekslei8@gmail.com',
      };
      return cachedConfig;
    }
  } catch {
    // Fallback to Vite env
  }

  cachedConfig = {
    url: envUrl,
    anonKey: envKey,
    configured: Boolean(envUrl && envKey),
    allowedAdminEmail: 'wekslei8@gmail.com',
  };
  return cachedConfig;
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

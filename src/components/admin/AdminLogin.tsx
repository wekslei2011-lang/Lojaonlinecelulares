import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Database, Loader2, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  getBootstrappedPublicConfig,
  getPublicConfig,
  getSupabaseBrowserClient,
  type PublicSupabaseConfig,
} from '../../lib/supabase';

interface AdminLoginProps {
  onBackToStore: () => void;
  onAuthenticated: (token: string, email: string, name: string) => void;
}

export function AdminLogin({ onBackToStore, onAuthenticated }: AdminLoginProps) {
  const [checking, setChecking] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [configState, setConfigState] = useState<PublicSupabaseConfig>(() => getBootstrappedPublicConfig());

  const verifyServerSession = useCallback(
    async (accessToken: string) => {
      const res = await fetch('/api/admin/me', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const supabase = await getSupabaseBrowserClient();
        await supabase?.auth.signOut();
        throw new Error(data.error || 'Acesso negado pelo servidor.');
      }
      onAuthenticated(accessToken, data.email, data.name);
    },
    [onAuthenticated]
  );

  const loadConfigAndSession = useCallback(
    async (forceRefresh = false) => {
      setChecking(true);
      setErrorMsg('');
      try {
        const cfg = await getPublicConfig(forceRefresh);
        setConfigState(cfg);

        const hasAuthCallback =
          window.location.hash.includes('access_token=') || window.location.search.includes('code=');
        const supabase = await getSupabaseBrowserClient();

        if (!supabase) {
          setChecking(false);
          return;
        }

        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session?.access_token) {
          if (hasAuthCallback && window.opener && !window.opener.closed) {
            window.opener.postMessage(
              { type: 'SUPABASE_OAUTH_SUCCESS', access_token: sessionData.session.access_token },
              window.location.origin
            );
            window.close();
            return;
          }
          await verifyServerSession(sessionData.session.access_token);
          return;
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Erro ao verificar sessão.');
      } finally {
        setChecking(false);
      }
    },
    [verifyServerSession]
  );

  useEffect(() => {
    let active = true;
    let unsubscribeAuth: (() => void) | null = null;

    loadConfigAndSession(true).then(async () => {
      if (!active) return;
      const supabase = await getSupabaseBrowserClient();
      if (!supabase || !active) return;

      const { data: authSub } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!active) return;
        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.access_token) {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage(
              { type: 'SUPABASE_OAUTH_SUCCESS', access_token: session.access_token },
              window.location.origin
            );
            window.close();
            return;
          }
          try {
            await verifyServerSession(session.access_token);
          } catch (err: any) {
            setErrorMsg(err.message || 'Conta não autorizada.');
          }
        }
      });
      unsubscribeAuth = () => authSub.subscription.unsubscribe();
    });

    const onPopupMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'SUPABASE_OAUTH_SUCCESS' && event.data?.access_token) {
        setSigningIn(true);
        setErrorMsg('');
        try {
          await verifyServerSession(event.data.access_token);
        } catch (err: any) {
          setErrorMsg(err.message || 'Conta Google não autorizada.');
        } finally {
          setSigningIn(false);
        }
      }
    };

    window.addEventListener('message', onPopupMessage);

    return () => {
      active = false;
      unsubscribeAuth?.();
      window.removeEventListener('message', onPopupMessage);
    };
  }, [loadConfigAndSession, verifyServerSession]);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      const supabase = await getSupabaseBrowserClient();
      if (!supabase) {
        setErrorMsg('Variáveis do Supabase ainda não foram carregadas. Clique em "Verificar Conexão Novamente".');
        setSigningIn(false);
        return;
      }

      const redirectUrl = `${window.location.origin}/admin`;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (error || !data?.url) {
        throw new Error(error?.message || 'Não foi possível iniciar o login com Google no Supabase.');
      }

      const popup = window.open(data.url, 'volthub_google_oauth', 'width=520,height=640,scrollbars=yes');
      if (!popup) {
        window.location.href = data.url;
        return;
      }

      const timer = setInterval(async () => {
        if (popup.closed) {
          clearInterval(timer);
          const { data: sessionRes } = await supabase.auth.getSession();
          if (sessionRes.session?.access_token) {
            try {
              await verifyServerSession(sessionRes.session.access_token);
            } catch (err: any) {
              setErrorMsg(err.message || 'Conta Google não autorizada.');
            }
          }
          setSigningIn(false);
        }
      }, 600);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao autenticar com o Google.');
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para a Loja</span>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl p-7 sm:p-9 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-blue-600/20">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-display font-bold text-2xl text-slate-950">Painel Administrativo</h1>
            <p className="text-sm text-slate-500">
              Acesso exclusivo para gerenciamento completo da loja virtual.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-100 flex items-start gap-2.5 text-xs text-blue-900">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Proteção por Conta Google Autorizada</p>
              <p className="text-blue-700 mt-0.5">
                Somente o Gmail <strong>{configState.allowedAdminEmail}</strong> possui permissão validada no servidor.
              </p>
            </div>
          </div>

          {!checking && !configState.configured && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Configuração do Supabase pendente nos Secrets</span>
              </div>
              <p className="leading-relaxed">
                Verifique as variáveis{' '}
                <code translate="no" className="bg-amber-100 px-1 rounded">SUPABASE_URL</code>,{' '}
                <code translate="no" className="bg-amber-100 px-1 rounded">SUPABASE_SERVICE_ROLE_KEY</code>,{' '}
                <code translate="no" className="bg-amber-100 px-1 rounded">VITE_SUPABASE_URL</code> e{' '}
                <code translate="no" className="bg-amber-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code> nos Secrets do AI Studio.
              </p>
              <ul className="space-y-1 text-[11px] bg-amber-100/60 rounded-lg p-2.5">
                <li>• URL do Supabase: {configState.hasUrl ? 'OK' : 'Pendente'}</li>
                <li>• Chave Pública (Anon Key): {configState.hasAnonKey ? 'OK' : 'Pendente'}</li>
                <li>• Chave de Serviço (Service Role): {configState.hasServiceRoleKey ? 'OK' : 'Pendente'}</li>
              </ul>
              <button
                type="button"
                onClick={() => loadConfigAndSession(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Verificar Conexão Novamente</span>
              </button>
            </div>
          )}

          {!checking && configState.configured && !configState.schemaReady && (
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2 text-xs text-blue-900">
              <div className="flex items-center gap-2 font-bold">
                <Database className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Supabase conectado! Falta criar as tabelas</span>
              </div>
              <p className="leading-relaxed">
                Execute o conteúdo do arquivo <code className="bg-blue-100 px-1 rounded">supabase/schema.sql</code> no
                SQL Editor do Supabase para liberar o banco de dados do painel.
              </p>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {checking ? (
            <div className="py-6 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>Verificando sessão administrativa...</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={signingIn || !configState.configured}
              onClick={handleGoogleSignIn}
              className="w-full inline-flex items-center justify-center gap-3 py-3.5 px-5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-semibold text-sm shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {signingIn ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c6.9 0 9.6-4.8 9.6-7.3 0-.5 0-.9-.1-1.3H12z"
                  />
                </svg>
              )}
              <span>{signingIn ? 'Autenticando com Google...' : 'Entrar com Conta Google'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

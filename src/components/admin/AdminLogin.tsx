import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { ArrowLeft, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { ALLOWED_ADMIN_EMAIL, auth, googleAuthProvider } from '../../lib/firebase';

interface AdminLoginProps {
  onBackToStore: () => void;
  onAuthenticated: (token: string, email: string, name: string) => void;
}

export function AdminLogin({ onBackToStore, onAuthenticated }: AdminLoginProps) {
  const [checking, setChecking] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const verifyAdminUser = useCallback(
    async (user: User) => {
      const email = String(user.email || '').trim().toLowerCase();
      if (email !== ALLOWED_ADMIN_EMAIL || !user.emailVerified) {
        await signOut(auth);
        throw new Error(
          `Acesso negado para ${user.email || 'esta conta'}. Apenas o Gmail autorizado (${ALLOWED_ADMIN_EMAIL}) pode acessar o painel.`
        );
      }

      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        await signOut(auth);
        throw new Error(data.error || 'Acesso negado pelo servidor.');
      }

      onAuthenticated(idToken, data.email || user.email || ALLOWED_ADMIN_EMAIL, data.name || user.displayName || 'Administrador');
    },
    [onAuthenticated]
  );

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        setChecking(false);
        return;
      }
      try {
        await verifyAdminUser(user);
      } catch (err: any) {
        if (active) {
          setErrorMsg(err.message || 'Conta Google não autorizada.');
          setChecking(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [verifyAdminUser]);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      await verifyAdminUser(result.user);
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        setErrorMsg('Login cancelado antes da conclusão.');
      } else if (err?.code === 'auth/popup-blocked') {
        setErrorMsg('O navegador bloqueou o pop-up do Google. Permita pop-ups para este site e tente novamente.');
      } else {
        setErrorMsg(err?.message || 'Erro ao autenticar com o Google.');
      }
    } finally {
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
                Somente o Gmail <strong>{ALLOWED_ADMIN_EMAIL}</strong> possui permissão validada no servidor.
              </p>
            </div>
          </div>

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
              disabled={signingIn}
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

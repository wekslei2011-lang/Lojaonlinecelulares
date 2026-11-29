import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Eye,
  Loader2,
  MessageCircle,
  Package,
  PackageCheck,
  PackageX,
  Star,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatBRL, getEffectivePrice } from '../../lib/format';
import type { AnalyticsSummary, AuditLog } from '../../types/store';

export function AdminDashboard({
  accessToken,
  auditLogs,
}: {
  accessToken: string;
  auditLogs: AuditLog[];
}) {
  const [period, setPeriod] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`/api/admin/analytics?period=${period}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Falha ao carregar métricas');
        if (active) setAnalytics(data);
      } catch (err: any) {
        if (active) setError(err.message || 'Erro ao carregar analytics');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [accessToken, period]);

  const kpis = analytics
    ? [
        { label: 'Produtos Cadastrados', value: analytics.total_products, icon: Package, color: 'text-blue-600 bg-blue-50' },
        { label: 'Em Estoque', value: analytics.in_stock_products, icon: PackageCheck, color: 'text-emerald-600 bg-emerald-50' },
        { label: 'Esgotados', value: analytics.out_of_stock_products, icon: PackageX, color: 'text-red-600 bg-red-50' },
        { label: 'Avaliações', value: analytics.total_reviews, icon: Star, color: 'text-amber-600 bg-amber-50' },
        { label: 'Visualizações', value: analytics.total_views, icon: Eye, color: 'text-indigo-600 bg-indigo-50' },
        { label: 'Cliques WhatsApp', value: analytics.total_whatsapp_clicks, icon: MessageCircle, color: 'text-emerald-700 bg-emerald-50' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-950">Dashboard de Desempenho</h2>
          <p className="text-sm text-slate-500">Métricas em tempo real direto do banco Supabase.</p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 self-start">
          {[
            { id: '7d', label: '7 dias' },
            { id: '30d', label: '30 dias' },
            { id: '90d', label: '90 dias' },
            { id: 'all', label: 'Tudo' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                period === p.id ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Carregando métricas do Supabase...</span>
        </div>
      ) : analytics ? (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${kpi.color}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>
                  <p className="font-display font-bold text-2xl text-slate-950 tabular-nums">{kpi.value}</p>
                </div>
              );
            })}
          </div>

          {/* Chart & Top Products */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  Visualizações vs. Cliques no WhatsApp
                </h3>
                <p className="text-xs text-slate-500">Interações reais registradas na vitrine da loja</p>
              </div>
              <div className="h-64 w-full">
                {analytics.daily_series.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                    Ainda não há eventos registrados neste período. As visitas e cliques aparecerão aqui automaticamente.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.daily_series}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="views"
                        name="Visualizações"
                        stroke="#2563EB"
                        fill="#DBEAFE"
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="whatsapp_clicks"
                        name="Cliques WhatsApp"
                        stroke="#16A34A"
                        fill="#DCFCE7"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h3 className="font-display font-bold text-base text-slate-900">Produtos Mais Visualizados</h3>
              <div className="divide-y divide-slate-100">
                {analytics.top_products.map((prod) => (
                  <div key={prod.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{prod.name}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {formatBRL(getEffectivePrice(prod.original_price, prod.promo_price))}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs tabular-nums shrink-0">
                      <span className="text-blue-600 font-semibold">{prod.views_count} views</span>
                      <span className="text-emerald-600 font-semibold">{prod.whatsapp_clicks_count} WhatsApp</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Admin Audit Log */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900">
              Histórico de Alterações Administrativas
            </h3>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-400">Nenhuma alteração registrada ainda.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-4">Data / Hora</th>
                      <th className="py-2 pr-4">Administrador</th>
                      <th className="py-2 pr-4">Ação</th>
                      <th className="py-2">Entidade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.slice(0, 10).map((log) => (
                      <tr key={log.id}>
                        <td className="py-2 pr-4 text-slate-500 tabular-nums">
                          {new Date(log.created_at).toLocaleString('pt-BR')}
                        </td>
                        <td className="py-2 pr-4 font-medium text-slate-800">{log.admin_email}</td>
                        <td className="py-2 pr-4 font-semibold text-blue-600">{log.action}</td>
                        <td className="py-2 text-slate-600">{log.entity_type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

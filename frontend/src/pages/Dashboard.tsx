import React, { useEffect, useState, useCallback } from 'react';
import { Users, TrendingUp, AlertTriangle, Star, Sparkles, RefreshCw, ShoppingBag } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { customerAPI, campaignAPI, activityAPI, aiAPI } from '../services/api';
import { DashboardStats, ActivityLog } from '../types';
import { format } from 'date-fns';

interface CampaignSummary {
  total_campaigns: number;
  completed: number;
  running: number;
  draft: number;
  total_sent: number;
  total_delivered: number;
  total_opened: number;
  total_clicked: number;
  avg_open_rate: number;
}

const RISK_COLORS: Record<string, string> = {
  low: '#22c55e',
  medium: '#eab308',
  high: '#ef4444',
};

const StatCard = ({ icon: Icon, label, value, sub, color }: {
  icon: React.ElementType; label: string; value: string; sub?: string; color: string;
}) => (
  <div className="card p-5 flex items-start gap-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700">
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
      <Icon size={20} className="text-white" />
    </div>
    <div>
      <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{label}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      {sub && <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">{sub}</p>}
    </div>
  </div>
);

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [campaignSummary, setCampaignSummary] = useState<CampaignSummary | null>(null);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [aiInsight, setAiInsight] = useState<string>('');
  const [insightLoading, setInsightLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [cs, camS, act] = await Promise.all([
        customerAPI.stats(),
        campaignAPI.stats(),
        activityAPI.list(),
      ]);
      setStats(cs.data);
      setCampaignSummary(camS.data.summary as CampaignSummary);
      setActivity(act.data as ActivityLog[]);
    } catch (e) {
      console.error('Dashboard fetch error:', e);
    }
    setLoading(false);
  }, []);

  const fetchInsight = async () => {
    setInsightLoading(true);
    try {
      const res = await aiAPI.churnInsight();
      setAiInsight(res.data.insight as string);
    } catch {
      setAiInsight('Unable to generate insight. Please check your Anthropic API key in the backend .env file.');
    }
    setInsightLoading(false);
  };

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-xeno-600" />
      </div>
    );
  }

  const s = stats?.summary;
  const openRate = campaignSummary && campaignSummary.total_sent > 0
    ? ((campaignSummary.total_opened / campaignSummary.total_sent) * 100).toFixed(1)
    : '0';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Your customer engagement overview</p>
        </div>
        <button onClick={fetchData} className="btn-secondary text-sm">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label="Total Customers"
          value={s?.total_customers?.toLocaleString() ?? '0'}
          sub={`${s?.active_last_30d ?? 0} active in last 30 days`}
          color="bg-xeno-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Total Revenue"
          value={`₹${Number(s?.total_revenue ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
          sub={`Avg ₹${Number(s?.avg_spend ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })} per customer`}
          color="bg-emerald-500"
        />
        <StatCard
          icon={AlertTriangle}
          label="High Churn Risk"
          value={s?.high_risk_count?.toString() ?? '0'}
          sub={`${s?.medium_risk_count ?? 0} at medium risk`}
          color="bg-red-500"
        />
        <StatCard
          icon={Star}
          label="Campaign Open Rate"
          value={`${openRate}%`}
          sub={`${campaignSummary?.total_campaigns ?? 0} total campaigns`}
          color="bg-amber-500"
        />
      </div>

      <div className="card p-5 bg-gradient-to-r from-xeno-50 to-purple-50 border border-xeno-200 dark:bg-gradient-to-r dark:from-slate-900 dark:to-slate-950 dark:border-gray-700">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 bg-xeno-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <Sparkles size={18} className="text-white" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <p className="font-semibold text-xeno-800 dark:text-xeno-200 text-sm">AI Churn Analysis</p>
              <span className="text-[10px] bg-xeno-100 text-xeno-700 px-2 py-0.5 rounded-full font-medium dark:bg-slate-800 dark:text-slate-200">
                Powered by Gemini
              </span>
            </div>
            {insightLoading ? (
              <div className="h-10 ai-loading rounded-lg" />
            ) : aiInsight ? (
              <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">{aiInsight}</p>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                Click "Generate Insight" to get an AI-powered churn analysis of your customer base.
              </p>
            )}
          </div>
          <button
            onClick={fetchInsight}
            disabled={insightLoading}
            className="btn-primary text-sm flex-shrink-0"
          >
            <Sparkles size={14} />
            {insightLoading ? 'Analyzing...' : 'Generate Insight'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700">
          <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-4">Churn Risk Breakdown</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={stats?.riskBreakdown ?? []}
                dataKey="count"
                nameKey="churn_risk"
                cx="50%"
                cy="50%"
                outerRadius={70}
                label={({ churn_risk, count }: { churn_risk: string; count: number }) =>
                  `${churn_risk}: ${count}`
                }
              >
                {(stats?.riskBreakdown ?? []).map((entry) => (
                  <Cell key={entry.churn_risk} fill={RISK_COLORS[entry.churn_risk] ?? '#94a3b8'} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5 lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700">
          <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-4">Top Spenders</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats?.topSpenders ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#6b7280' }}
                tickFormatter={(n: string) => n.split(' ')[0]}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#6b7280' }}
                tickFormatter={(v: number) => `₹${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                formatter={(v: number) => [`₹${v.toLocaleString('en-IN')}`, 'Total Spent']}
              />
              <Bar dataKey="total_spent" fill="#5163f5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-4">
            <ShoppingBag size={16} className="text-gray-500 dark:text-gray-300" />
            <h3 className="font-semibold text-gray-800 dark:text-gray-100">Recent Orders</h3>
          </div>
          <div className="space-y-3">
            {(stats?.recentOrders ?? []).slice(0, 5).map((order) => (
              <div key={order.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-100">{order.customer_name}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-400">
                    {order.channel} · {format(new Date(order.created_at), 'dd MMM yyyy')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    ₹{Number(order.total_amount).toLocaleString('en-IN')}
                  </p>
                  <span className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                    order.status === 'delivered'
                      ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                      : 'bg-blue-100 text-blue-700 dark:bg-slate-800 dark:text-blue-200'
                  }`}>
                    {order.status}
                  </span>
                </div>
              </div>
            ))}
            {(stats?.recentOrders ?? []).length === 0 && (
              <p className="text-sm text-gray-400 dark:text-gray-400 text-center py-4">No orders yet</p>
            )}
          </div>
        </div>

        <div className="card p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-700">
          <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-4">Activity Feed</h3>
          <div className="space-y-3">
            {activity.slice(0, 6).map((log) => (
              <div key={log._id} className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-xeno-500 mt-1.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-100">{log.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{log.description}</p>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                    {format(new Date(log.createdAt), 'dd MMM, h:mm a')}
                  </p>
                </div>
              </div>
            ))}
            {activity.length === 0 && (
              <p className="text-sm text-gray-400 dark:text-gray-400 text-center py-6">
                No activity yet. Launch a campaign to see events here!
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

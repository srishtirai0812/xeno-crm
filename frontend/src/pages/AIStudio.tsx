import React, { useState } from 'react';
import { Sparkles, Wand2, Target, MessageSquare, Brain } from 'lucide-react';
import { aiAPI } from '../services/api';
import toast from 'react-hot-toast';

const AIFeatureCard = ({ icon: Icon, title, badge, children }: {
  icon: React.ElementType; title: string; badge?: string; children: React.ReactNode;
}) => (
  <div className="card p-6">
    <div className="flex items-center gap-3 mb-4">
      <div className="w-10 h-10 bg-gradient-to-br from-xeno-500 to-purple-500 rounded-xl flex items-center justify-center">
        <Icon size={18} className="text-white" />
      </div>
      <div>
        <h3 className="font-semibold text-gray-900">{title}</h3>
        {badge && <span className="text-[10px] bg-xeno-100 text-xeno-700 px-2 py-0.5 rounded-full font-medium">{badge}</span>}
      </div>
    </div>
    {children}
  </div>
);

// 1. Campaign Copy Generator
const CopGenerator = () => {
  const [form, setForm] = useState({ productName: '', segmentName: '', channel: 'whatsapp', tone: 'friendly', goal: '' });
  const [result, setResult] = useState<{ subject?: string; body: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const res = await aiAPI.generateCopy(form);
      setResult(res.data);
    } catch { toast.error('Generation failed — check API key'); }
    setLoading(false);
  };

  return (
    <AIFeatureCard icon={MessageSquare} title="Campaign Copy Generator" badge="Gemini AI">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label text-xs">Product / Offer</label>
            <input className="input text-sm" value={form.productName}
              onChange={e => setForm(p => ({ ...p, productName: e.target.value }))}
              placeholder="e.g. 30% off ethnic wear" />
          </div>
          <div>
            <label className="label text-xs">Target Segment</label>
            <input className="input text-sm" value={form.segmentName}
              onChange={e => setForm(p => ({ ...p, segmentName: e.target.value }))}
              placeholder="e.g. VIP customers" />
          </div>
          <div>
            <label className="label text-xs">Channel</label>
            <select className="input text-sm" value={form.channel}
              onChange={e => setForm(p => ({ ...p, channel: e.target.value }))}>
              <option value="whatsapp">WhatsApp</option>
              <option value="email">Email</option>
              <option value="sms">SMS</option>
              <option value="push">Push</option>
            </select>
          </div>
          <div>
            <label className="label text-xs">Tone</label>
            <select className="input text-sm" value={form.tone}
              onChange={e => setForm(p => ({ ...p, tone: e.target.value }))}>
              <option value="friendly">Friendly</option>
              <option value="urgent">Urgent</option>
              <option value="luxurious">Luxurious</option>
              <option value="professional">Professional</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="label text-xs">Campaign Goal</label>
            <input className="input text-sm" value={form.goal}
              onChange={e => setForm(p => ({ ...p, goal: e.target.value }))}
              placeholder="e.g. Win back lapsed customers before the festive season" />
          </div>
        </div>
        <button onClick={generate} disabled={loading || !form.goal} className="btn-primary w-full justify-center">
          <Sparkles size={14} /> {loading ? 'Generating...' : 'Generate Copy'}
        </button>

        {loading && <div className="h-20 ai-loading rounded-xl" />}
        {result && !loading && (
          <div className="bg-xeno-50 rounded-xl p-4 border border-xeno-100">
            <p className="text-[11px] text-xeno-600 font-bold uppercase mb-2">Generated Copy</p>
            {result.subject && <p className="text-xs font-semibold text-gray-700 mb-1">Subject: {result.subject}</p>}
            <p className="text-sm text-gray-800 whitespace-pre-wrap font-mono">{result.body}</p>
            <button onClick={() => { navigator.clipboard.writeText(result.body); toast.success('Copied!'); }}
              className="mt-2 text-xs text-xeno-600 hover:text-xeno-800 font-medium">
              Copy to clipboard
            </button>
          </div>
        )}
      </div>
    </AIFeatureCard>
  );
};

// 2. Natural Language Segment Builder
const NLSegment = () => {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<{ rules: object; query: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const convert = async () => {
    setLoading(true);
    try {
      const res = await aiAPI.nlToSegment(query);
      setResult(res.data);
    } catch { toast.error('Conversion failed'); }
    setLoading(false);
  };

  const examples = [
    'Customers who spent more than ₹15000 and haven\'t bought in 45 days',
    'High churn risk customers in Mumbai with over 5 visits',
    'Loyal customers with 500+ loyalty points bought within last 30 days',
  ];

  return (
    <AIFeatureCard icon={Wand2} title="Natural Language → Segment Rules" badge="Gemini AI">
      <div className="space-y-3">
        <div>
          <label className="label text-xs">Describe your audience</label>
          <textarea className="input h-20 resize-none text-sm" value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="e.g. customers who spent over ₹10000 and haven\'t bought in 2 months" />
        </div>
        <div className="flex flex-wrap gap-2">
          {examples.map((ex, i) => (
            <button key={i} onClick={() => setQuery(ex)}
              className="text-xs bg-gray-100 hover:bg-xeno-50 hover:text-xeno-700 text-gray-600 px-2.5 py-1.5 rounded-lg transition-colors">
              {ex.substring(0, 45)}…
            </button>
          ))}
        </div>
        <button onClick={convert} disabled={loading || !query} className="btn-primary w-full justify-center">
          <Wand2 size={14} /> {loading ? 'Converting...' : 'Convert to Rules'}
        </button>

        {loading && <div className="h-16 ai-loading rounded-xl" />}
        {result && !loading && (
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-[11px] text-gray-500 font-bold uppercase mb-2">Generated Rules (JSON)</p>
            <pre className="text-xs text-gray-800 overflow-x-auto">{JSON.stringify(result.rules, null, 2)}</pre>
            <p className="text-[11px] text-gray-400 mt-2">These rules are ready to use in the Segments builder →</p>
          </div>
        )}
      </div>
    </AIFeatureCard>
  );
};

// 3. Customer Next Best Action
const NextBestAction = () => {
  const [customerId, setCustomerId] = useState('');
  const [result, setResult] = useState<{ action: string; reason: string; priority: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await aiAPI.nextBestAction(customerId);
      setResult(res.data);
    } catch { toast.error('Customer not found or API error'); }
    setLoading(false);
  };

  const priorityColor: Record<string, string> = {
    high: 'bg-red-50 border-red-200 text-red-800',
    medium: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    low: 'bg-green-50 border-green-200 text-green-800',
  };

  return (
    <AIFeatureCard icon={Target} title="Next Best Action" badge="Gemini AI">
      <p className="text-xs text-gray-500 mb-3">Enter a customer ID to get an AI-powered recommendation on what to do next.</p>
      <div className="flex gap-2 mb-3">
        <input className="input flex-1 text-sm font-mono" value={customerId}
          onChange={e => setCustomerId(e.target.value)}
          placeholder="Customer UUID (copy from Customers table)" />
        <button onClick={fetch} disabled={loading || !customerId} className="btn-primary text-sm">
          <Brain size={14} /> {loading ? 'Thinking...' : 'Analyze'}
        </button>
      </div>
      {loading && <div className="h-20 ai-loading rounded-xl" />}
      {result && !loading && (
        <div className={`rounded-xl p-4 border ${priorityColor[result.priority] || 'bg-gray-50 border-gray-200'}`}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wide">{result.priority} priority action</span>
          </div>
          <p className="font-semibold text-sm">{result.action}</p>
          <p className="text-xs mt-1 opacity-75">{result.reason}</p>
        </div>
      )}
    </AIFeatureCard>
  );
};

// 4. Churn Insight
const ChurnInsight = () => {
  const [insight, setInsight] = useState('');
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const res = await aiAPI.churnInsight();
      setInsight(res.data.insight);
    } catch { toast.error('Failed to generate insight'); }
    setLoading(false);
  };

  return (
    <AIFeatureCard icon={Brain} title="Churn Risk Analysis" badge="Gemini AI">
      <p className="text-xs text-gray-500 mb-3">
        Get a 2-sentence actionable insight based on your current customer churn metrics.
      </p>
      <button onClick={generate} disabled={loading} className="btn-primary mb-3">
        <Sparkles size={14} /> {loading ? 'Analyzing...' : 'Generate Churn Analysis'}
      </button>
      {loading && <div className="h-16 ai-loading rounded-xl" />}
      {insight && !loading && (
        <div className="bg-xeno-50 rounded-xl p-4 border border-xeno-100">
          <p className="text-sm text-gray-800 leading-relaxed">{insight}</p>
          <p className="text-[11px] text-xeno-500 mt-2 font-medium">Powered by Gemini AI · Based on live customer data</p>
        </div>
      )}
    </AIFeatureCard>
  );
};

export default function AIStudio() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-2xl font-bold text-gray-900">AI Studio</h1>
          <span className="bg-gradient-to-r from-xeno-500 to-purple-500 text-white text-xs font-bold px-3 py-1 rounded-full">
            Powered by Gemini
          </span>
        </div>
        <p className="text-sm text-gray-500">
          All AI features in one place — generate copy, build segments, predict churn, and get customer recommendations using Gemini AI.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CopGenerator />
        <NLSegment />
        <NextBestAction />
        <ChurnInsight />
      </div>

      <div className="card p-5 bg-gradient-to-r from-xeno-950 to-xeno-800 border-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
            <Sparkles size={18} className="text-white" />
          </div>
          <div>
            <p className="text-white font-semibold">All AI features use Anthropic Gemini</p>
            <p className="text-xeno-300 text-sm">Campaign copy · Segment naming · NL→Rules · Next best action · Churn analysis</p>
          </div>
        </div>
      </div>
    </div>
  );
}

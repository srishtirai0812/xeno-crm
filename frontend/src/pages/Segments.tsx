import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Sparkles, Trash2, X, Users, Wand2, Eye } from 'lucide-react';
import { segmentAPI, aiAPI } from '../services/api';
import { Segment, SegmentRule, SegmentRules } from '../types';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const FIELD_OPTIONS = [
  { value: 'total_spent', label: 'Total Spent (₹)' },
  { value: 'visit_count', label: 'Visit Count' },
  { value: 'last_purchase_date', label: 'Last Purchase' },
  { value: 'loyalty_points', label: 'Loyalty Points' },
  { value: 'churn_risk', label: 'Churn Risk' },
  { value: 'city', label: 'City' },
];

const OPERATOR_OPTIONS: Record<string, { value: string; label: string }[]> = {
  total_spent: [
    { value: 'gte', label: 'at least' }, { value: 'lte', label: 'at most' },
    { value: 'gt', label: 'more than' }, { value: 'lt', label: 'less than' },
  ],
  visit_count: [
    { value: 'gte', label: 'at least' }, { value: 'lte', label: 'at most' },
    { value: 'gt', label: 'more than' }, { value: 'lt', label: 'less than' },
  ],
  loyalty_points: [
    { value: 'gte', label: 'at least' }, { value: 'lte', label: 'at most' },
  ],
  last_purchase_date: [
    { value: 'days_ago_gt', label: 'more than X days ago' },
    { value: 'days_ago_lt', label: 'within last X days' },
  ],
  churn_risk: [{ value: 'eq', label: 'is' }, { value: 'neq', label: 'is not' }],
  city: [{ value: 'eq', label: 'is' }],
};

const emptyRule = (): SegmentRule => ({ field: 'total_spent', operator: 'gte', value: '' });

const CreateSegmentModal = ({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [match, setMatch] = useState<'all' | 'any'>('all');
  const [conditions, setConditions] = useState<SegmentRule[]>([emptyRule()]);
  const [nlQuery, setNlQuery] = useState('');
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [previewCustomers, setPreviewCustomers] = useState<{ name: string; email: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNameLoading, setAiNameLoading] = useState(false);

  const rules: SegmentRules = { match, conditions };

  const addCondition = () => setConditions(p => [...p, emptyRule()]);
  const removeCondition = (i: number) => setConditions(p => p.filter((_, idx) => idx !== i));
  const updateCondition = (i: number, key: keyof SegmentRule, val: string) => {
    setConditions(p => p.map((c, idx) => idx === i ? { ...c, [key]: val } : c));
  };

  const handleNLConvert = async () => {
    if (!nlQuery.trim()) return;
    setAiLoading(true);
    try {
      const res = await aiAPI.nlToSegment(nlQuery);
      const r = res.data.rules as SegmentRules;
      setMatch(r.match);
      setConditions(r.conditions);
      toast.success('Rules generated from your description!');
    } catch { toast.error('AI conversion failed'); }
    setAiLoading(false);
  };

  const handleAIName = async () => {
    setAiNameLoading(true);
    try {
      const res = await aiAPI.generateSegmentName(rules);
      setName(res.data.name);
      setDescription(res.data.description);
      toast.success('AI named your segment!');
    } catch { toast.error('AI naming failed'); }
    setAiNameLoading(false);
  };

  const handlePreview = async () => {
    try {
      const res = await segmentAPI.preview(rules);
      setPreviewCount(res.data.count);
      setPreviewCustomers(res.data.preview);
    } catch { toast.error('Preview failed'); }
  };

  const handleCreate = async () => {
    if (!name.trim()) { toast.error('Segment name is required'); return; }
    setLoading(true);
    try {
      await segmentAPI.create({ name, description, rules, aiGenerated: false });
      toast.success('Segment created!');
      onCreated();
      onClose();
    } catch { toast.error('Failed to create segment'); }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl my-4">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-lg font-bold text-gray-900">Create Segment</h2>
          <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
        </div>

        <div className="p-6 space-y-5">
          {/* NL input */}
          <div className="bg-gradient-to-r from-xeno-50 to-purple-50 rounded-xl p-4 border border-xeno-100">
            <div className="flex items-center gap-2 mb-2">
              <Wand2 size={15} className="text-xeno-600" />
              <span className="text-sm font-semibold text-xeno-800">Describe your segment in plain English</span>
              <span className="text-[10px] bg-xeno-100 text-xeno-700 px-2 py-0.5 rounded-full">AI-powered</span>
            </div>
            <div className="flex gap-2">
              <input className="input flex-1 text-sm" placeholder="e.g. customers who spent over ₹10000 and haven't bought in 60 days"
                value={nlQuery} onChange={e => setNlQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleNLConvert()} />
              <button onClick={handleNLConvert} disabled={aiLoading || !nlQuery} className="btn-primary text-sm">
                <Sparkles size={13} /> {aiLoading ? 'Converting...' : 'Convert'}
              </button>
            </div>
          </div>

          {/* Rules Builder */}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-sm font-medium text-gray-700">Match</span>
              <select className="input w-auto text-sm" value={match} onChange={e => setMatch(e.target.value as 'all' | 'any')}>
                <option value="all">ALL of these conditions</option>
                <option value="any">ANY of these conditions</option>
              </select>
            </div>

            <div className="space-y-2">
              {conditions.map((cond, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select className="input flex-1 text-sm" value={cond.field}
                    onChange={e => updateCondition(i, 'field', e.target.value)}>
                    {FIELD_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <select className="input flex-1 text-sm" value={cond.operator}
                    onChange={e => updateCondition(i, 'operator', e.target.value)}>
                    {(OPERATOR_OPTIONS[cond.field] || []).map(o =>
                      <option key={o.value} value={o.value}>{o.label}</option>
                    )}
                  </select>
                  {cond.field === 'churn_risk' ? (
                    <select className="input flex-1 text-sm" value={String(cond.value)}
                      onChange={e => updateCondition(i, 'value', e.target.value)}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  ) : (
                    <input className="input flex-1 text-sm" value={String(cond.value)}
                      onChange={e => updateCondition(i, 'value', e.target.value)}
                      placeholder="value" />
                  )}
                  <button onClick={() => removeCondition(i)} disabled={conditions.length === 1}
                    className="p-2 text-gray-300 hover:text-red-500 disabled:opacity-30">
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
            <button onClick={addCondition} className="mt-2 text-sm text-xeno-600 hover:text-xeno-800 font-medium flex items-center gap-1">
              <Plus size={14} /> Add condition
            </button>
          </div>

          {/* Preview */}
          <div className="flex gap-3 items-center">
            <button onClick={handlePreview} className="btn-secondary text-sm">
              <Eye size={14} /> Preview Audience
            </button>
            {previewCount !== null && (
              <span className="text-sm font-semibold text-xeno-700">
                {previewCount} customers match
              </span>
            )}
          </div>

          {previewCustomers.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-3 max-h-32 overflow-y-auto">
              {previewCustomers.map((c, i) => (
                <p key={i} className="text-xs text-gray-600">{c.name} · {c.email}</p>
              ))}
            </div>
          )}

          {/* Name */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <label className="label mb-0">Segment Name</label>
              <button onClick={handleAIName} disabled={aiNameLoading}
                className="text-[11px] text-xeno-600 hover:text-xeno-800 flex items-center gap-1 font-medium">
                <Sparkles size={11} /> {aiNameLoading ? 'Naming...' : 'AI Name'}
              </button>
            </div>
            <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. High-Value Mumbai Customers" />
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input" value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional description" />
          </div>
        </div>

        <div className="p-6 border-t flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
          <button onClick={handleCreate} disabled={loading} className="btn-primary flex-1 justify-center">
            {loading ? 'Creating...' : 'Create Segment'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default function Segments() {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState<any>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await segmentAPI.list();
      setSegments(res.data);
    } catch { toast.error('Failed to load segments'); }
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete segment "${name}"?`)) return;
    try {
      await segmentAPI.delete(id);
      toast.success('Segment deleted');
      fetch();
    } catch { toast.error('Failed to delete'); }
  };

  const handleSegmentClick = async (id: string) => {

  try {

    setInsightsLoading(true);

    const res =
      await segmentAPI.getInsights(id);

    setSelectedSegment(
      res.data.data
    );

  }

  catch {

    toast.error(
      'Failed to load insights'
    );

  }

  finally {

    setInsightsLoading(false);

  }

};

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Segments</h1>
          <p className="text-sm text-gray-500">Group customers with smart rules</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus size={16} /> New Segment
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="card h-36 ai-loading" />)}
        </div>
      ) : segments.length === 0 ? (
        <div className="card p-12 text-center">
          <Users size={40} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No segments yet</p>
          <p className="text-sm text-gray-400 mt-1">Create your first segment to target specific customers</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary mx-auto mt-4">
            <Plus size={16} /> Create Segment
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {segments.map(seg => (
<div

key={seg.id}

onClick={() =>

handleSegmentClick(

seg.id

)}

className=

"card p-5 hover:shadow-md transition-shadow cursor-pointer"

>              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900">{seg.name}</h3>
                    {seg.ai_generated && (
                      <span className="text-[10px] bg-xeno-100 text-xeno-700 px-1.5 py-0.5 rounded-full font-medium flex items-center gap-0.5">
                        <Sparkles size={9} /> AI
                      </span>
                    )}
                  </div>
                  {seg.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{seg.description}</p>}
                </div>
                <button onClick={() => handleDelete(seg.id, seg.name)} className="text-gray-300 hover:text-red-500 ml-2">
                  <Trash2 size={15} />
                </button>
              </div>

              <div className="flex items-center gap-2 mb-3">
                <Users size={14} className="text-xeno-500" />
                <span className="text-2xl font-bold text-xeno-700">{seg.customer_count.toLocaleString()}</span>
                <span className="text-sm text-gray-400">customers</span>
              </div>

              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>{format(new Date(seg.created_at), 'dd MMM yyyy')}</span>
                {seg.created_by_name && <span>by {seg.created_by_name}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && <CreateSegmentModal onClose={() => setShowCreate(false)} onCreated={fetch} />}
      {

selectedSegment && (

<div

className=

"fixed inset-0 bg-black/30 flex items-center justify-center z-50"

>

<div

className=

"bg-white rounded-2xl shadow-xl w-full max-w-2xl p-6"

>

<div className="flex justify-between mb-4">

<h2

className= "text-xl font-bold"

>

{

selectedSegment?.segment?.name || 'Segment'

}

</h2>

<button

onClick={()=>

setSelectedSegment(

null

)

}

>

<X size={20}/>

</button>

</div>

<div className="grid grid-cols-2 gap-4 mb-6">

<div>

<p className="text-gray-500 text-sm">

Customers

</p>

<p className="text-2xl font-bold">

{

selectedSegment?.summary?.total_customers || 0

}

</p>

</div>

<div>

<p className="text-gray-500 text-sm">

Avg Spend

</p>

<p className="text-2xl font-bold">

₹

{

Math.round(

selectedSegment

.summary

.avg_spent

||0

)

}

</p>

</div>

<div>

<p className="text-gray-500 text-sm">

High Risk

</p>

<p className="text-red-600 font-bold">

{

selectedSegment?.summary?.high_risk || 0
}

</p>

</div>

<div>

<p className="text-gray-500 text-sm">

Medium Risk

</p>

<p className="text-yellow-600 font-bold">

{

selectedSegment?.summary?.medium_risk || 0

}

</p>

</div>

</div>

<h3

className=

"font-semibold mb-2"

>

Top Customers

</h3>

<div className="space-y-2">

{

(selectedSegment?.topCustomers || []).map(

(

c:any,

i:number

)=>(

<div

key={i}

className=

"flex justify-between bg-gray-50 rounded-lg p-3"

>

<div>

<p className="font-medium">

{

c.name

}

</p>

<p

className=

"text-xs text-gray-500"

>

{

c.email

}

</p>

</div>

<div className="text-right">

<p>

₹

{

c.total_spent

}

</p>

<p

className=

"text-xs text-gray-500"

>

{

c.churn_risk

}

</p>

</div>

</div>

)

)

}

</div>

</div>

</div>

)

}
    </div>
  );
}

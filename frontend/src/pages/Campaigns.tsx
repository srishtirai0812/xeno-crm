import React, { useEffect, useState, useCallback } from 'react';
import {
Plus,
Sparkles,
Rocket,
X,
BarChart2,
CheckCircle,
Clock,
FileText,
Pencil,
Trash2
} from 'lucide-react';
import { Campaign, Segment } from '../types';
import toast from 'react-hot-toast';
import {

campaignAPI,

segmentAPI,

aiAPI

} from '../services/api';
import { format } from 'date-fns';


const STATUS_STYLES: Record<string, string> = {
  draft:     'bg-gray-100 text-gray-700',
  running:   'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  paused:    'bg-yellow-100 text-yellow-700',
  scheduled: 'bg-purple-100 text-purple-700',
};

const CHANNEL_EMOJI: Record<string, string> = {
  email: '📧', sms: '💬', whatsapp: '📱', push: '🔔'
};

const CreateCampaignModal = ({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) => {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [form, setForm] = useState({
    name: '', description: '', segmentId: '', channel: 'email', messageTemplate: '', aiGeneratedCopy: false,
  });
  const [aiForm, setAiForm] = useState({ productName: '', tone: 'friendly', goal: '' });
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    segmentAPI.list().then(r => setSegments(r.data));
  }, []);

  const setField = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const handleGenerateCopy = async () => {
    if (!aiForm.goal) { toast.error('Please describe the goal'); return; }
    setAiLoading(true);
    try {
      const segment = segments.find(s => s.id === form.segmentId);
      const res = await aiAPI.generateCopy({
        productName: aiForm.productName || 'our latest offer',
        segmentName: segment?.name || 'All Customers',
        channel: form.channel,
        tone: aiForm.tone,
        goal: aiForm.goal,
      });
      const copy = res.data;
      let finalMessage = copy.body;
      if (copy.subject && form.channel === 'email') finalMessage = `Subject: ${copy.subject}\n\n${copy.body}`;
      setForm(p => ({ ...p, messageTemplate: finalMessage, aiGeneratedCopy: true }));
      toast.success('AI generated your campaign copy!');
    } catch { toast.error('AI copy generation failed'); }
    setAiLoading(false);
  };

  const handleCreate = async () => {
    if (!form.name || !form.messageTemplate) { toast.error('Name and message are required'); return; }
    setLoading(true);
    try {
      await campaignAPI.create({ ...form, segmentId: form.segmentId || undefined });
      toast.success('Campaign created!');
      onCreated();
      onClose();
    } catch { toast.error('Failed to create campaign'); }
    setLoading(false);
  };


  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl my-4">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-lg font-bold text-gray-900">Create Campaign</h2>
          <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Campaign Name</label>
              <input className="input" value={form.name} onChange={setField('name')} placeholder="e.g. Summer Re-engagement 2025" />
            </div>
            <div>
              <label className="label">Target Segment</label>
              <select className="input" value={form.segmentId} onChange={setField('segmentId')}>
                <option value="">All Customers</option>
                {segments.map(s => <option key={s.id} value={s.id}>{s.name} ({s.customer_count})</option>)}
              </select>
            </div>
            <div>
              <label className="label">Channel</label>
              <select className="input" value={form.channel} onChange={setField('channel')}>
                <option value="email">📧 Email</option>
                <option value="sms">💬 SMS</option>
                <option value="whatsapp">📱 WhatsApp</option>
                <option value="push">🔔 Push</option>
              </select>
            </div>
          </div>

          {/* AI Copy Generator */}
          <div className="bg-gradient-to-r from-xeno-50 to-purple-50 rounded-xl p-4 border border-xeno-100">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={15} className="text-xeno-600" />
              <span className="text-sm font-semibold text-xeno-800">AI Copy Generator</span>
              <span className="text-[10px] bg-xeno-100 text-xeno-700 px-2 py-0.5 rounded-full">Gemini AI</span>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="label text-xs">Product / Offer</label>
                <input className="input text-sm" value={aiForm.productName}
                  onChange={e => setAiForm(p => ({ ...p, productName: e.target.value }))}
                  placeholder="e.g. 20% off summer collection" />
              </div>
              <div>
                <label className="label text-xs">Tone</label>
                <select className="input text-sm" value={aiForm.tone}
                  onChange={e => setAiForm(p => ({ ...p, tone: e.target.value }))}>
                  <option value="friendly">Friendly</option>
                  <option value="urgent">Urgent</option>
                  <option value="luxurious">Luxurious</option>
                  <option value="casual">Casual</option>
                  <option value="professional">Professional</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="label text-xs">Campaign Goal</label>
                <input className="input text-sm" value={aiForm.goal}
                  onChange={e => setAiForm(p => ({ ...p, goal: e.target.value }))}
                  placeholder="e.g. Re-engage lapsed customers with a limited-time discount" />
              </div>
            </div>
            <button onClick={handleGenerateCopy} disabled={aiLoading || !aiForm.goal} className="btn-primary text-sm">
              <Sparkles size={13} /> {aiLoading ? 'Generating...' : 'Generate Copy with AI'}
            </button>
          </div>

          {/* Message Template */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="label mb-0">Message Template</label>
              {form.aiGeneratedCopy && (
                <span className="text-[11px] text-xeno-600 flex items-center gap-1 font-medium">
                  <Sparkles size={10} /> AI-generated
                </span>
              )}
            </div>
            <textarea className="input h-28 resize-none font-mono text-sm" value={form.messageTemplate}
              onChange={setField('messageTemplate')}
              placeholder="Write your message. Use {{name}} for personalization." />
            <p className="text-xs text-gray-400 mt-1">Use {'{{name}}'} to personalize with customer name</p>
          </div>
        </div>

        <div className="p-6 border-t flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
          <button onClick={handleCreate} disabled={loading} className="btn-primary flex-1 justify-center">
            {loading ? 'Creating...' : 'Create Campaign'}
          </button>
        </div>
      </div>
    </div>
  );
};

const CampaignStatsModal = ({ campaign, onClose }: { campaign: Campaign; onClose: () => void }) => {
  const deliveryRate = campaign.sent_count > 0 ? ((campaign.delivered_count / campaign.sent_count) * 100).toFixed(1) : '0';
  const openRate    = campaign.sent_count > 0 ? ((campaign.opened_count / campaign.sent_count) * 100).toFixed(1) : '0';
  const clickRate   = campaign.sent_count > 0 ? ((campaign.clicked_count / campaign.sent_count) * 100).toFixed(1) : '0';

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900">{campaign.name}</h2>
          <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-5">
          {[
            { label: 'Audience', value: campaign.audience_size, icon: '👥' },
            { label: 'Sent', value: campaign.sent_count, icon: '📤' },
            { label: `Delivered (${deliveryRate}%)`, value: campaign.delivered_count, icon: '✅' },
            { label: `Opened (${openRate}%)`, value: campaign.opened_count, icon: '👁️' },
            { label: `Clicked (${clickRate}%)`, value: campaign.clicked_count, icon: '🖱️' },
            { label: 'Channel', value: `${CHANNEL_EMOJI[campaign.channel]} ${campaign.channel}`, icon: '' },
          ].map((stat, i) => (
            <div key={i} className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
              <p className="text-xl font-bold text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="bg-gray-50 rounded-xl p-4">
          <p className="text-xs font-medium text-gray-500 mb-2">Message Template</p>
          <p className="text-sm text-gray-700 font-mono whitespace-pre-wrap">{campaign.message_template}</p>
        </div>
      </div>
    </div>
  );
};
const EditCampaignModal=({

campaign,

onClose,

onSaved

}:{

campaign:any;

onClose:()=>void;

onSaved:()=>void;

})=>{

const[

form,

setForm

]

=

useState({

name:

campaign.name,

description:

campaign.description

||

'',

channel:

campaign.channel,

messageTemplate:

campaign.message_template

||

''

});

const handleChange=(

e:any

)=>{

setForm({

...form,

[e.target.name]:

e.target.value

});

};

const save=async()=>{

try{

await campaignAPI.update(

campaign.id,

form

);

toast.success(

'Campaign updated'

);

onSaved();

}

catch{

toast.error(

'Failed to update'

);

}

};

return(

<div

className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center"

>

<div

className="bg-white rounded-2xl p-6 w-full max-w-lg"

>

<div

className="flex justify-between items-center mb-5"

>

<h2

className="text-xl font-bold"

>

Edit Campaign

</h2>

<button

onClick={onClose}

>

<X size={20}/>

</button>

</div>

<input

name="name"

value={form.name}

onChange={handleChange}

placeholder="Campaign Name"

className="input mb-3"

/>

<textarea

name="description"

value={form.description}

onChange={handleChange}

placeholder="Description"

className="input mb-3"

/>

<select

name="channel"

value={form.channel}

onChange={handleChange}

className="input mb-3"

>

<option value="email">

📧 Email

</option>

<option value="sms">

💬 SMS

</option>

<option value="whatsapp">

📱 WhatsApp

</option>

<option value="push">

🔔 Push

</option>

</select>

<textarea

name="messageTemplate"

value={form.messageTemplate}

onChange={handleChange}

rows={6}

placeholder="Message"

className="input mb-5"

/>

<div

className="flex gap-3"

>

<button

onClick={onClose}

className="btn-secondary flex-1"

>

Cancel

</button>

<button

onClick={save}

className="btn-primary flex-1"

>

Save Changes

</button>

</div>

</div>

</div>

);

};
export default function Campaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [launching, setLaunching] = useState<string | null>(null);
  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await campaignAPI.list();
      setCampaigns(res.data);
    } catch { toast.error('Failed to load campaigns'); }
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);
const handleDelete = async (

id: string,

name: string

) => {

const ok = window.confirm(

`Delete "${name}" ?`

);

if (!ok) return;

try {

await campaignAPI.delete(id);

toast.success(

'Campaign deleted'

);

fetch();

}

catch {

toast.error(

'Failed to delete campaign'

);

}

};



const handleEdit=(

campaign:Campaign

)=>{

setEditingCampaign(

campaign

);

};

  const handleLaunch = async (id: string, name: string) => {
    if (!window.confirm(`Launch campaign "${name}"? This will send messages to the target segment.`)) return;
    setLaunching(id);
    try {
      const res = await campaignAPI.launch(id);
      const d = res.data;
      toast.success(`Campaign launched! Sent: ${d.sentCount} · Delivered: ${d.deliveredCount} · Opened: ${d.openedCount}`);
      fetch();
    } catch { toast.error('Failed to launch campaign'); }
    setLaunching(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campaigns</h1>
          <p className="text-sm text-gray-500">Create, launch, and track campaigns</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus size={16} /> New Campaign
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="card h-24 ai-loading" />)}</div>
      ) : campaigns.length === 0 ? (
        <div className="card p-12 text-center">
          <FileText size={40} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No campaigns yet</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary mx-auto mt-4">
            <Plus size={16} /> Create Campaign
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map(c => (
            <div key={c.id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap mb-1">
                    <h3 className="font-semibold text-gray-900">{c.name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLES[c.status]}`}>{c.status}</span>
                    <span className="text-xs text-gray-400">{CHANNEL_EMOJI[c.channel]} {c.channel}</span>
                    {c.ai_generated_copy && (
                      <span className="text-[10px] bg-xeno-100 text-xeno-700 px-1.5 py-0.5 rounded-full font-medium flex items-center gap-0.5">
                        <Sparkles size={9} /> AI copy
                      </span>
                    )}
                  </div>
                  {c.segment_name && <p className="text-xs text-gray-400 mb-2">Segment: {c.segment_name}</p>}

                  {c.status === 'completed' && (
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>👥 {c.audience_size} audience</span>
                      <span>📤 {c.sent_count} sent</span>
                      <span>✅ {c.delivered_count} delivered</span>
                      <span>👁️ {c.opened_count} opened</span>
                      <span>🖱️ {c.clicked_count} clicked</span>
                    </div>
                  )}
                  {c.status === 'draft' && (
                    <p className="text-xs text-gray-400">👥 {c.audience_size} audience · Ready to launch</p>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">

<button

onClick={()=>

setSelectedCampaign(c)

}

className="btn-secondary text-sm py-1.5 px-3"

>

<BarChart2 size={13}/>

Stats

</button>



<button

onClick={()=>

handleEdit(c)

}

className="btn-secondary text-sm py-1.5 px-3"

>

<Pencil size={13}/>

Edit

</button>



<button

onClick={()=>

handleDelete(

c.id,

c.name

)

}

className="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-sm hover:bg-red-100 flex items-center gap-1"

>

<Trash2 size={13}/>

Delete

</button>



{

c.status==='draft' && (

<button

onClick={()=>

handleLaunch(

c.id,

c.name

)

}

disabled={

launching===c.id

}

className="btn-primary text-sm py-1.5 px-3"

>

{

launching===c.id

?

<>

<span

className="animate-spin"

>

⚙️

</span>

Launching...

</>

:

<>

<Rocket size={13}/>

Launch

</>

}

</button>

)

}



{

c.status==='completed'

&&

<CheckCircle

size={18}

className="text-green-500"

/>

}



{

c.status==='running'

&&

<Clock

size={18}

className="text-blue-500 animate-pulse"

/>

}

</div>
              </div>
              <div className="mt-2 text-xs text-gray-400">
                Created {format(new Date(c.created_at), 'dd MMM yyyy')}
                {c.created_by_name && ` by ${c.created_by_name}`}
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && <CreateCampaignModal onClose={() => setShowCreate(false)} onCreated={fetch} />}
      {selectedCampaign && <CampaignStatsModal campaign={selectedCampaign} onClose={() => setSelectedCampaign(null)} />}
        {

editingCampaign &&

<EditCampaignModal

campaign={

editingCampaign

}

onClose={()=>

setEditingCampaign(

null

)

}

onSaved={()=>{

setEditingCampaign(

null

);

fetch();

}}

/>

}
    </div>
  );
}

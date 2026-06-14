import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Plus,
  ChevronUp,
  ChevronDown,
  Sparkles,
  X,
  Pencil
} from 'lucide-react';
import { customerAPI, aiAPI } from '../services/api';
import { Customer } from '../types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const ChurnBadge = ({ risk }: { risk: string }) => (
  <span className={`badge-${risk}`}>{risk} risk</span>
);

const AddCustomerModal = ({ onClose, onAdd }: { onClose: () => void; onAdd: () => void }) => {
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '' });
  const [loading, setLoading] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(p => ({ ...p, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await customerAPI.create(form);
      toast.success('Customer added!');
      onAdd();
      onClose();
    } catch {
      toast.error('Failed to add customer');
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add Customer</h2>
          <button onClick={onClose}><X size={20} className="text-gray-400 dark:text-gray-300" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {['name', 'email', 'phone', 'city'].map(k => (
            <div key={k}>
              <label className="label capitalize">{k}</label>
              <input
                className="input"
                type={k === 'email' ? 'email' : 'text'}
                value={(form as Record<string, string>)[k]}
                onChange={set(k)}
                required={k === 'name' || k === 'email'}
              />
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? 'Adding...' : 'Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const EditCustomerModal = ({
  customer,
  onClose,
  onUpdate
}: {
  customer: Customer;
  onClose: () => void;
  onUpdate: () => void;
}) => {
  const [form, setForm] = useState({
    name: customer.name || '',
    phone: customer.phone || '',
    city: customer.city || ''
  });
  const [loading, setLoading] = useState(false);

  const setField =
    (key: string) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm(prev => ({
        ...prev,
        [key]: e.target.value
      }));
    };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await customerAPI.update(customer.id, form);
      toast.success('Customer updated');
      onUpdate();
      onClose();
    } catch {
      toast.error('Failed to update customer');
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Edit Customer</h2>
          <button onClick={onClose}><X size={20} className="text-gray-400 dark:text-gray-300" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={setField('name')} required />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" value={form.phone} onChange={setField('phone')} />
          </div>
          <div>
            <label className="label">City</label>
            <input className="input" value={form.city} onChange={setField('city')} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const AIInsightPanel = ({ customer, onClose }: { customer: Customer; onClose: () => void }) => {
  const [insight, setInsight] = useState<{ action: string; reason: string; priority: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    aiAPI.nextBestAction(customer.id)
      .then(r => setInsight(r.data))
      .catch(() => setInsight({ action: 'Review manually', reason: 'AI unavailable', priority: 'low' }))
      .finally(() => setLoading(false));
  }, [customer.id]);

  const priorityColor: Record<string, string> = {
    high: 'text-red-700 bg-red-50 border-red-200',
    medium: 'text-yellow-700 bg-yellow-50 border-yellow-200',
    low: 'text-green-700 bg-green-50 border-green-200',
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-xeno-600" />
            <h2 className="font-bold text-gray-900 dark:text-white">AI Recommendation</h2>
          </div>
          <button onClick={onClose}><X size={20} className="text-gray-400 dark:text-gray-300" /></button>
        </div>
        <div className="bg-xeno-50 dark:bg-xeno-950 rounded-xl p-4 mb-4">
          <p className="text-sm font-semibold text-xeno-800 dark:text-xeno-200">{customer.name}</p>
          <p className="text-xs text-gray-500 dark:text-gray-300">{customer.email}</p>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div><p className="text-xs text-gray-400 dark:text-gray-300">Spent</p><p className="text-sm font-bold text-gray-800 dark:text-white">₹{Number(customer.total_spent).toLocaleString('en-IN')}</p></div>
            <div><p className="text-xs text-gray-400 dark:text-gray-300">Visits</p><p className="text-sm font-bold text-gray-800 dark:text-white">{customer.visit_count}</p></div>
            <div><p className="text-xs text-gray-400 dark:text-gray-300">Points</p><p className="text-sm font-bold text-gray-800 dark:text-white">{customer.loyalty_points}</p></div>
          </div>
        </div>
        {loading ? (
          <div className="h-24 ai-loading rounded-xl" />
        ) : insight ? (
          <div>
            <div className={`rounded-xl p-4 border ${priorityColor[insight.priority]}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold uppercase tracking-wide">{insight.priority} priority</span>
              </div>
              <p className="font-semibold text-sm">{insight.action}</p>
              <p className="text-xs mt-1 opacity-80">{insight.reason}</p>
            </div>
            <p className="text-[11px] text-gray-400 mt-3 text-center">Powered by Gemini AI · Xeno CRM</p>
          </div>
        ) : null}
      </div>
    </div>
  );
};

const CustomerDrawer = ({ customer, onClose }: { customer:any; onClose:()=>void; }) => (
  <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
    <div className="absolute right-0 top-0 h-full w-[450px] bg-white dark:bg-gray-800 shadow-2xl p-6 overflow-y-auto">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{customer?.name}</h2>
          <p className="text-gray-500 text-sm dark:text-gray-300">{customer?.email}</p>
        </div>
        <button onClick={onClose} className="text-gray-500 dark:text-gray-300 hover:text-black dark:hover:text-white">
          <X size={22} />
        </button>
      </div>
      <div className="space-y-5">
        <div><p className="text-sm text-gray-500 dark:text-gray-300">UUID</p><p>{customer?.id}</p></div>
        <div><p className="text-sm text-gray-500 dark:text-gray-300">Phone</p><p>{customer?.phone || '-'}</p></div>
        <div><p className="text-sm text-gray-500 dark:text-gray-300">City</p><p>{customer?.city || '-'}</p></div>
        <hr />
        <div className="grid grid-cols-2 gap-4">
          <div><p className="text-gray-500 text-sm dark:text-gray-300">Spent</p><p className="font-bold text-lg">₹{Number(customer?.total_spent || 0).toLocaleString()}</p></div>
          <div><p className="text-gray-500 text-sm dark:text-gray-300">Visits</p><p className="font-bold text-lg">{customer?.visit_count || 0}</p></div>
          <div><p className="text-gray-500 text-sm dark:text-gray-300">Loyalty</p><p className="font-bold text-lg">{customer?.loyalty_points || 0}</p></div>
          <div><p className="text-gray-500 text-sm dark:text-gray-300">Risk</p><p className="font-bold text-lg capitalize">{customer?.churn_risk}</p></div>
        </div>
        <hr />
        <h3 className="font-bold text-gray-900 dark:text-white">Recent Orders</h3>
        {customer?.orders?.length ? customer.orders.map((order:any) => (
          <div key={order.id} className="flex justify-between py-2 border-b">
            <div>#{order.id.slice(0,6)}</div>
            <div>₹{Number(order.total_amount).toLocaleString()}</div>
          </div>
        )) : <p className="text-gray-500 dark:text-gray-300">No orders</p>}
      </div>
    </div>
  </div>
);

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [churnFilter, setChurnFilter] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [aiCustomer, setAiCustomer] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerDetails, setCustomerDetails] = useState<any>(null);

  const openCustomer = async (customer: Customer) => {
    try {
      const res = await customerAPI.get(customer.id);
      setCustomerDetails(res.data);
      setSelectedCustomer(customer);
    } catch (err) {
      console.log(err);
      toast.error('Failed to fetch customer');
    }
  };

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await customerAPI.list({ page, limit: 15, search, churnRisk: churnFilter, sortBy, sortOrder });
      setCustomers(res.data);
      setTotal(res.pagination.total);
    } catch {
      toast.error('Failed to load customers');
    }
    setLoading(false);
  }, [page, search, churnFilter, sortBy, sortOrder]);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const toggleSort = (col: string) => {
    if (sortBy === col) setSortOrder(o => o === 'ASC' ? 'DESC' : 'ASC');
    else { setSortBy(col); setSortOrder('DESC'); }
  };

  const SortIcon = ({ col }: { col: string }) =>
    sortBy === col
      ? sortOrder === 'ASC' ? <ChevronUp size={13} /> : <ChevronDown size={13} />
      : <ChevronDown size={13} className="text-gray-300" />;

  const totalPages = Math.ceil(total / 15);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Customers</h1>
          <p className="text-sm text-gray-500 dark:text-gray-300">{total.toLocaleString()} total customers</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">
          <Plus size={16} /> Add Customer
        </button>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9" placeholder="Search by name, email, phone…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="input w-auto" value={churnFilter} onChange={e => { setChurnFilter(e.target.value); setPage(1); }}>
          <option value="">All Churn Risk</option>
          <option value="low">Low Risk</option>
          <option value="medium">Medium Risk</option>
          <option value="high">High Risk</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Customer</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                  onClick={() => toggleSort('total_spent')}>
                  <span className="flex items-center gap-1">Spent <SortIcon col="total_spent" /></span>
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                  onClick={() => toggleSort('visit_count')}>
                  <span className="flex items-center gap-1">Visits <SortIcon col="visit_count" /></span>
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                  onClick={() => toggleSort('loyalty_points')}>
                  <span className="flex items-center gap-1">Points <SortIcon col="loyalty_points" /></span>
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                  onClick={() => toggleSort('last_purchase_date')}>
                  <span className="flex items-center gap-1">Last Purchase <SortIcon col="last_purchase_date" /></span>
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Churn Risk</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">AI Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}><td colSpan={7} className="px-4 py-3"><div className="h-5 ai-loading rounded w-full" /></td></tr>
                ))
              ) : customers.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400 dark:text-gray-300">No customers found</td></tr>
              ) : customers.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <td className="px-4 py-3">
                    <div>
                      <button onClick={() => openCustomer(c)} className="font-medium text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-300">
                        {c.name}
                      </button>
                      <p className="text-xs text-gray-400 dark:text-gray-300">{c.email} {c.city && `· ${c.city}`}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-white">₹{Number(c.total_spent).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-200">{c.visit_count}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-200">{c.loyalty_points.toLocaleString()}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-300 text-xs">
                    {c.last_purchase_date ? format(new Date(c.last_purchase_date), 'dd MMM yyyy') : '—'}
                  </td>
                  <td className="px-4 py-3"><ChurnBadge risk={c.churn_risk} /></td>
                  <td className="px-4 py-3">
                    <button onClick={() => setAiCustomer(c)} className="flex items-center gap-1 text-xs text-xeno-600 hover:text-xeno-800 font-medium">
                      <Sparkles size={12} /> Suggest
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => setEditingCustomer(c)} className="flex items-center gap-1 text-blue-500 dark:text-blue-300 hover:text-blue-700 dark:hover:text-blue-200">
                      <Pencil size={14} /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm py-1.5 px-3">Prev</button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary text-sm py-1.5 px-3">Next</button>
            </div>
          </div>
        )}
      </div>

      {showAdd && <AddCustomerModal onClose={() => setShowAdd(false)} onAdd={fetchCustomers} />}

      {aiCustomer ? <AIInsightPanel customer={aiCustomer} onClose={() => setAiCustomer(null)} /> : null}

      {editingCustomer ? <EditCustomerModal customer={editingCustomer} onClose={() => setEditingCustomer(null)} onUpdate={fetchCustomers} /> : null}

      {selectedCustomer && customerDetails ? (
        <CustomerDrawer customer={customerDetails} onClose={() => { setSelectedCustomer(null); setCustomerDetails(null); }} />
      ) : null}
    </div>
  );
}

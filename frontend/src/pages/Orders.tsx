import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, X } from 'lucide-react';

import {
  orderAPI,
  customerAPI
} from '../services/api';

interface Customer {

  id:string;

  name:string;

}

interface Order {

  id:string;

  customer_name:string;

  total_amount:number;

  channel:string;

  status:string;

  created_at:string;

}

const AddOrderModal = ({

onClose,

onCreated,

customers

}:{

onClose:()=>void;

onCreated:()=>void;

customers:Customer[];

})=>{

const [form,setForm]=

useState({

customerId:'',

totalAmount:'',

channel:'online',

status:'delivered'

});

const [loading,setLoading]=

useState(false);

const submit=async(

e:React.FormEvent

)=>{

e.preventDefault();

setLoading(true);

try{

await orderAPI.create({

customerId:

form.customerId,

totalAmount:

Number(

form.totalAmount

),

channel:

form.channel,

status:

form.status

});

toast.success(

'Order created'

);

onCreated();

onClose();

}

catch{

toast.error(

'Failed to create order'

);

}

setLoading(false);

};

return(

<div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">

<div className="bg-white rounded-2xl p-6 w-full max-w-md">

<div className="flex justify-between items-center mb-5">

<h2 className="text-xl font-bold">

Add Order

</h2>

<button onClick={onClose}>

<X size={20}/>

</button>

</div>

<form

onSubmit={submit}

className="space-y-4"

>

<select

className="input w-full"

required

value={form.customerId}

onChange={e=>

setForm({

...form,

customerId:

e.target.value

})

}

>

<option value="">

Select Customer

</option>

{

customers.map(c=>(

<option

key={c.id}

value={c.id}

>

{c.name}

</option>

))

}

</select>

<input

type="number"

placeholder="Order Amount"

className="input w-full"

required

value={form.totalAmount}

onChange={e=>

setForm({

...form,

totalAmount:

e.target.value

})

}

/>

<select

className="input w-full"

value={form.channel}

onChange={e=>

setForm({

...form,

channel:

e.target.value

})

}

>

<option>

online

</option>

<option>

in-store

</option>

</select>

<select

className="input w-full"

value={form.status}

onChange={e=>

setForm({

...form,

status:

e.target.value

})

}

>

<option>

pending

</option>

<option>

confirmed

</option>

<option>

shipped

</option>

<option>

delivered

</option>

<option>

cancelled

</option>

</select>

<div className="flex gap-3 pt-2">

<button

type="button"

onClick={onClose}

className="btn-secondary flex-1"

>

Cancel

</button>

<button

type="submit"

disabled={loading}

className="btn-primary flex-1"

>

{

loading

?

'Creating...'

:

'Create Order'

}

</button>

</div>

</form>

</div>

</div>

);

};

export default function Orders(){

const [orders,setOrders]=

useState<Order[]>([]);

const [customers,setCustomers]=

useState<Customer[]>([]);

const [showAdd,setShowAdd]=

useState(false);

const [loading,setLoading]=

useState(true);

const fetchOrders=async()=>{

try{

const res=

await orderAPI.list();

setOrders(

res.data

);

}

catch{

toast.error(

'Failed to load orders'

);

}

setLoading(false);

};

const fetchCustomers=async()=>{

try{

const res=

await customerAPI.list({

limit:1000

});

setCustomers(

res.data

);

}

catch{}

};

useEffect(()=>{

fetchOrders();

fetchCustomers();

},[]);

return(

<div className="space-y-6">

<div className="flex justify-between items-center">

<div>

<h1 className="text-3xl font-bold">

Orders

</h1>

<p className="text-gray-500">

Manage customer orders

</p>

</div>

<button

onClick={()=>

setShowAdd(true)

}

className="btn-primary"

>

<Plus size={16}/>

Add Order

</button>

</div>

<div className="card overflow-hidden">

<table className="w-full">

<thead>

<tr className="border-b">

<th className="px-4 py-3 text-left">

Customer

</th>

<th className="px-4 py-3 text-left">

Amount

</th>

<th className="px-4 py-3 text-left">

Channel

</th>

<th className="px-4 py-3 text-left">

Status

</th>

<th className="px-4 py-3 text-left">

Date

</th>

</tr>

</thead>

<tbody>

{

loading

?

<tr>

<td

colSpan={5}

className="text-center py-8"

>

Loading...

</td>

</tr>

:

orders.map(o=>(

<tr

key={o.id}

className="border-b"

>

<td className="px-4 py-3">

{o.customer_name}

</td>

<td className="px-4 py-3">

₹

{

Number(

o.total_amount

).toLocaleString()

}

</td>

<td className="px-4 py-3">

{o.channel}

</td>

<td className="px-4 py-3">

{o.status}

</td>

<td className="px-4 py-3">

{

new Date(

o.created_at

)

.toLocaleDateString()

}

</td>

</tr>

))

}

</tbody>

</table>

</div>

{

showAdd &&

<AddOrderModal

customers={customers}

onClose={()=>

setShowAdd(false)

}

onCreated={

fetchOrders

}

/>

}

</div>

);

}
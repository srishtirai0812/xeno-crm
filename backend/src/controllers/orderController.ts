import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { mysqlPool } from '../config/database';
import { AuthRequest } from '../middleware/auth';

const calculateRisk = (date: Date | null) => {

  if (!date) return 'high';

  const diff = Math.floor(

    (Date.now() - new Date(date).getTime())

    / (1000 * 60 * 60 * 24)

  );

  if (diff <= 30) return 'low';

  if (diff <= 90) return 'medium';

  return 'high';

};

export const getOrders = async (

req: Request,

res: Response

): Promise<void> => {

try {

const [rows] =

await mysqlPool.execute(`

SELECT

o.*,

c.name as customer_name

FROM orders o

JOIN customers c

ON o.customer_id=c.id

ORDER BY

o.created_at DESC

`);

res.json({

success:true,

data:rows

});

}

catch(error){

console.log(error);

res.status(500).json({

success:false,

message:'Failed to fetch orders'

});

}

};

export const getOrder = async (

req: Request,

res: Response

): Promise<void> => {

try {

const [rows] =

await mysqlPool.execute(

`

SELECT

o.*,

c.name as customer_name,

c.email

FROM orders o

JOIN customers c

ON o.customer_id=c.id

WHERE o.id=?

`,

[req.params.id]

);

if(

(rows as unknown[])

.length===0

){

res.status(404).json({

success:false,

message:'Order not found'

});

return;

}

res.json({

success:true,

data:

(rows as unknown[])[0]

});

}

catch{

res.status(500).json({

success:false,

message:'Failed'

});

}

};

export const createOrder = async (

req: AuthRequest,

res: Response

): Promise<void> => {

try{

const {

customerId,

totalAmount,

channel,

status='delivered',

items=[]

}=req.body;

if(

!customerId ||

!totalAmount

){

res.status(400)

.json({

success:false,

message:

'customerId and amount required'

});

return;

}

const id=uuidv4();

await mysqlPool.execute(

`

INSERT INTO orders

(

id,

customer_id,

total_amount,

items,

status,

channel

)

VALUES

(

?,

?,

?,

?,

?,

?

)

`,

[

id,

customerId,

totalAmount,

JSON.stringify(items),

status,

channel || 'online'

]

);

const [customerRows]=

await mysqlPool.execute(

`

SELECT

total_spent,

visit_count,

loyalty_points

FROM customers

WHERE id=?

`,

[customerId]

);

const customer=

(customerRows as any[])[0];

const totalSpent=

Number(

customer.total_spent

)

+

Number(

totalAmount

);

const visits=

Number(

customer.visit_count

)

+

1;

const points=

Number(

customer.loyalty_points

)

+

Math.floor(

Number(totalAmount)/100

);

const lastPurchase=

new Date();

const risk=

calculateRisk(

lastPurchase

);

await mysqlPool.execute(

`

UPDATE customers

SET

total_spent=?,

visit_count=?,

loyalty_points=?,

last_purchase_date=?,

churn_risk=?

WHERE id=?

`,

[

totalSpent,

visits,

points,

lastPurchase,

risk,

customerId

]

);

res.status(201)

.json({

success:true,

data:{

id,

customerId,

totalAmount,

status

}

});

}

catch(error){

console.log(error);

res.status(500)

.json({

success:false,

message:

'Failed to create order'

});

}

};

export const getOrderStats = async (

_req:Request,

res:Response

):Promise<void>=>{

try{

const [stats]=

await mysqlPool.execute(`

SELECT

COUNT(*) as total_orders,

SUM(total_amount)

as revenue,

AVG(total_amount)

as avg_order,

SUM(

CASE

WHEN

status='delivered'

THEN 1

ELSE 0

END

)

as delivered

FROM orders

`);

res.json({

success:true,

data:

(stats as unknown[])[0]

});

}

catch{

res.status(500)

.json({

success:false,

message:

'Failed'

});

}

};
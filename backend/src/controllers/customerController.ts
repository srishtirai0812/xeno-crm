import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { mysqlPool } from '../config/database';
import { ActivityLog } from '../models/mongoModels';
import { AuthRequest } from '../middleware/auth';

export const getCustomers = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      page = 1, limit = 20, search = '', churnRisk = '', sortBy = 'created_at', sortOrder = 'DESC'
    } = req.query;

const pageNum = parseInt(String(page), 10) || 1;

const limitNum = parseInt(String(limit), 10) || 20;

const offset = (pageNum - 1) * limitNum;    const allowedSort = ['name', 'email', 'total_spent', 'visit_count', 'last_purchase_date', 'created_at', 'loyalty_points'];
    const safeSort = allowedSort.includes(String(sortBy)) ? String(sortBy) : 'created_at';
    const safeOrder = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    let whereClause = 'WHERE 1=1';
    const params: unknown[] = [];

    if (search) {
      whereClause += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }
    if (churnRisk) {
      whereClause += ' AND churn_risk = ?';
      params.push(churnRisk);
    }

    const [countResult] = await mysqlPool.execute(
      `SELECT COUNT(*) as total FROM customers ${whereClause}`, params
    );
    const total = (countResult as Array<{ total: number }>)[0].total;

    const query = `
  SELECT *
  FROM customers
  ${whereClause}
  ORDER BY ${safeSort} ${safeOrder}
  LIMIT ${limitNum}
  OFFSET ${offset}
`;

console.log(query);
console.log(params);

const [rows] = await mysqlPool.execute(
  query,
  params
);

    res.json({
      success: true,
      data: rows,
pagination: {
  total,
  page: pageNum,
  limit: limitNum,
  totalPages: Math.ceil(total / limitNum)
}    });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch customers' });
  }
};

export const getCustomer = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const [rows] = await mysqlPool.execute('SELECT * FROM customers WHERE id = ?', [id]);
    const customers = rows as unknown[];
    if (customers.length === 0) {
      res.status(404).json({ success: false, message: 'Customer not found' });
      return;
    }

    const [orders] = await mysqlPool.execute(
      'SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT 10', [id]
    );
    const [loyalty] = await mysqlPool.execute(
      'SELECT * FROM loyalty_transactions WHERE customer_id = ? ORDER BY created_at DESC LIMIT 20', [id]
    );

    res.json({ success: true, data: { ...customers[0] as object, orders, loyaltyHistory: loyalty } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch customer' });
  }
};

export const createCustomer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, email, phone, city, tags } = req.body;
    if (!name || !email) {
      res.status(400).json({ success: false, message: 'Name and email are required' });
      return;
    }

    const [existing] = await mysqlPool.execute('SELECT id FROM customers WHERE email = ?', [email]);
    if ((existing as unknown[]).length > 0) {
      res.status(409).json({ success: false, message: 'Customer with this email already exists' });
      return;
    }

    const id = uuidv4();
    await mysqlPool.execute(
      'INSERT INTO customers (id, name, email, phone, city, tags) VALUES (?, ?, ?, ?, ?, ?)',
      [id, name, email, phone || null, city || null, tags ? JSON.stringify(tags) : null]
    );

    await ActivityLog.create({
      type: 'customer_added',
      title: 'New Customer Added',
      description: `${name} (${email}) was added to the CRM`,
      entityId: id,
      entityType: 'customer',
      userId: req.user?.id,
    });

    const [newCustomer] = await mysqlPool.execute('SELECT * FROM customers WHERE id = ?', [id]);
    res.status(201).json({ success: true, data: (newCustomer as unknown[])[0] });
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({ success: false, message: 'Failed to create customer' });
  }
};

export const updateCustomer = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, phone, city, tags } = req.body;

    await mysqlPool.execute(
      'UPDATE customers SET name = COALESCE(?, name), phone = COALESCE(?, phone), city = COALESCE(?, city), tags = COALESCE(?, tags) WHERE id = ?',
      [name || null, phone || null, city || null, tags ? JSON.stringify(tags) : null, id]
    );

    const [updated] = await mysqlPool.execute('SELECT * FROM customers WHERE id = ?', [id]);
    res.json({ success: true, data: (updated as unknown[])[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update customer' });
  }
};

export const getCustomerStats = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [stats] = await mysqlPool.execute(`
      SELECT
        COUNT(*) as total_customers,
        SUM(total_spent) as total_revenue,
        AVG(total_spent) as avg_spend,
        SUM(CASE WHEN churn_risk = 'high' THEN 1 ELSE 0 END) as high_risk_count,
        SUM(CASE WHEN churn_risk = 'medium' THEN 1 ELSE 0 END) as medium_risk_count,
        SUM(CASE WHEN last_purchase_date >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as active_last_30d,
        SUM(loyalty_points) as total_loyalty_points
      FROM customers
    `);

    const [topSpenders] = await mysqlPool.execute(
      'SELECT id, name, email, total_spent, loyalty_points FROM customers ORDER BY total_spent DESC LIMIT 5'
    );

    const [riskBreakdown] = await mysqlPool.execute(
      'SELECT churn_risk, COUNT(*) as count FROM customers GROUP BY churn_risk'
    );

    const [recentOrders] = await mysqlPool.execute(`
      SELECT o.*, c.name as customer_name, c.email as customer_email
      FROM orders o JOIN customers c ON o.customer_id = c.id
      ORDER BY o.created_at DESC LIMIT 5
    `);

    res.json({
      success: true,
      data: {
        summary: (stats as unknown[])[0],
        topSpenders,
        riskBreakdown,
        recentOrders,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
};

export const deleteCustomer = async (

req:Request,

res:Response

)=>{

try{

await mysqlPool.execute(

'DELETE FROM customers WHERE id=?',

[req.params.id]

);

res.json({

success:true,

message:'Customer deleted'

});

}

catch{

res.status(500).json({

success:false,

message:'Failed to delete customer'

});

}

}

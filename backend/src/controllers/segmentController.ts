import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { mysqlPool } from '../config/database';
import { ActivityLog } from '../models/mongoModels';
import { AuthRequest } from '../middleware/auth';

// Rule types supported
export interface SegmentRule {
  field: 'total_spent' | 'visit_count' | 'last_purchase_date' | 'loyalty_points' | 'churn_risk' | 'city';
  operator: 'gt' | 'lt' | 'gte' | 'lte' | 'eq' | 'neq' | 'in' | 'days_ago_gt' | 'days_ago_lt';
  value: string | number | string[];
}

export interface SegmentRules {
  match: 'all' | 'any';
  conditions: SegmentRule[];
}

const buildSegmentQuery = (rules: SegmentRules): { whereClause: string; params: unknown[] } => {
  const conditions: string[] = [];
  const params: unknown[] = [];

  for (const cond of rules.conditions) {
    const { field, operator, value } = cond;
    const allowedFields = ['total_spent', 'visit_count', 'last_purchase_date', 'loyalty_points', 'churn_risk', 'city'];
    if (!allowedFields.includes(field)) continue;

    switch (operator) {
      case 'gt': conditions.push(`${field} > ?`); params.push(value); break;
      case 'lt': conditions.push(`${field} < ?`); params.push(value); break;
      case 'gte': conditions.push(`${field} >= ?`); params.push(value); break;
      case 'lte': conditions.push(`${field} <= ?`); params.push(value); break;
      case 'eq': conditions.push(`${field} = ?`); params.push(value); break;
      case 'neq': conditions.push(`${field} != ?`); params.push(value); break;
      case 'in':
        if (Array.isArray(value)) {
          conditions.push(`${field} IN (${value.map(() => '?').join(',')})`);
          params.push(...value);
        }
        break;
      case 'days_ago_gt':
        conditions.push(`${field} < DATE_SUB(NOW(), INTERVAL ? DAY)`);
        params.push(value);
        break;
      case 'days_ago_lt':
        conditions.push(`${field} > DATE_SUB(NOW(), INTERVAL ? DAY)`);
        params.push(value);
        break;
    }
  }

  const joinOp = rules.match === 'all' ? ' AND ' : ' OR ';
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(joinOp)}` : '';
  return { whereClause, params };
};

export const getSegments = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [rows] = await mysqlPool.execute(
      'SELECT s.*, u.name as created_by_name FROM segments s LEFT JOIN users u ON s.created_by = u.id ORDER BY s.created_at DESC'
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch segments' });
  }
};

export const getSegment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const [rows] = await mysqlPool.execute('SELECT * FROM segments WHERE id = ?', [id]);
    if ((rows as unknown[]).length === 0) {
      res.status(404).json({ success: false, message: 'Segment not found' }); return;
    }
    const segment = (rows as Array<{ rules: string | object }>)[0];
    const rules: SegmentRules = typeof segment.rules === 'string' ? JSON.parse(segment.rules) : segment.rules;
    const { whereClause, params } = buildSegmentQuery(rules);

    const [customers] = await mysqlPool.execute(
      `SELECT id, name, email, total_spent, churn_risk, loyalty_points FROM customers ${whereClause} LIMIT 50`,
      params
    );
    res.json({ success: true, data: { ...segment, previewCustomers: customers } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch segment' });
  }
};

export const createSegment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, rules, aiGenerated = false } = req.body;
    if (!name || !rules) {
      res.status(400).json({ success: false, message: 'Name and rules are required' }); return;
    }

    const { whereClause, params } = buildSegmentQuery(rules as SegmentRules);
    const [countResult] = await mysqlPool.execute(
      `SELECT COUNT(*) as count FROM customers ${whereClause}`, params
    );
    const customerCount = (countResult as Array<{ count: number }>)[0].count;

    const id = uuidv4();
    await mysqlPool.execute(
      'INSERT INTO segments (id, name, description, rules, customer_count, created_by, ai_generated) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, name, description || null, JSON.stringify(rules), customerCount, req.user?.id || null, aiGenerated]
    );

    await ActivityLog.create({
      type: 'segment_created',
      title: 'Segment Created',
      description: `Segment "${name}" created with ${customerCount} customers`,
      entityId: id,
      entityType: 'segment',
      userId: req.user?.id,
    });

    res.status(201).json({ success: true, data: { id, name, description, rules, customer_count: customerCount } });
  } catch (error) {
    console.error('Create segment error:', error);
    res.status(500).json({ success: false, message: 'Failed to create segment' });
  }
};

export const previewSegment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { rules } = req.body;
    if (!rules) { res.status(400).json({ success: false, message: 'Rules required' }); return; }

    const { whereClause, params } = buildSegmentQuery(rules as SegmentRules);
    const [countResult] = await mysqlPool.execute(
      `SELECT COUNT(*) as count FROM customers ${whereClause}`, params
    );
    const count = (countResult as Array<{ count: number }>)[0].count;

    const [preview] = await mysqlPool.execute(
      `SELECT id, name, email, total_spent, churn_risk, loyalty_points, last_purchase_date FROM customers ${whereClause} LIMIT 10`,
      params
    );

    res.json({ success: true, data: { count, preview } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to preview segment' });
  }
};

export const deleteSegment = async (req: Request, res: Response): Promise<void> => {
  try {
    await mysqlPool.execute('DELETE FROM segments WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Segment deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete segment' });
  }
};

export const getSegmentInsights = async (
  req: Request,
  res: Response
): Promise<void> => {

  try {

    const { id } = req.params;

    const [segments] = await mysqlPool.execute(
      'SELECT * FROM segments WHERE id = ?',
      [id]
    );

    if ((segments as unknown[]).length === 0) {

      res.status(404).json({
        success: false,
        message: 'Segment not found'
      });

      return;
    }

    const segment = (segments as any[])[0];

    const rules: SegmentRules =
      typeof segment.rules === 'string'
        ? JSON.parse(segment.rules)
        : segment.rules;

    const {
      whereClause,
      params
    } = buildSegmentQuery(rules);

    const [summary] = await mysqlPool.execute(

      `
      SELECT

      COUNT(*) as total_customers,

      AVG(total_spent) as avg_spent,

      SUM(
        CASE
        WHEN churn_risk='high'
        THEN 1
        ELSE 0
        END
      ) as high_risk,

      SUM(
        CASE
        WHEN churn_risk='medium'
        THEN 1
        ELSE 0
        END
      ) as medium_risk,

      SUM(
        CASE
        WHEN churn_risk='low'
        THEN 1
        ELSE 0
        END
      ) as low_risk

      FROM customers

      ${whereClause}

      `,

      params

    );

    const [cities] = await mysqlPool.execute(

      `
      SELECT

      city,

      COUNT(*) as count

      FROM customers

      ${whereClause}

      GROUP BY city

      ORDER BY count DESC

      LIMIT 5
      `,

      params

    );

    const [topCustomers] = await mysqlPool.execute(

      `
      SELECT

      name,

      email,

      total_spent,

      churn_risk

      FROM customers

      ${whereClause}

      ORDER BY total_spent DESC

      LIMIT 5
      `,

      params

    );

    res.json({

      success: true,

      data: {

        segment,

        summary: (summary as any[])[0],

        cities,

        topCustomers

      }

    });

  }

  catch (error) {

    console.error(
      'Segment insight error:',
      error
    );

    res.status(500).json({

      success: false,

      message:
        'Failed to fetch insights'

    });

  }

};

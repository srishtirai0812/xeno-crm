import { Request, Response } from 'express';
import {
  generateCampaignCopy,
  generateSegmentName,
  getNextBestAction,
  nlToSegmentRules,
  generateChurnInsight,
} from '../services/aiService';
import { mysqlPool } from '../config/database';

export const aiGenerateCampaignCopy = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productName, segmentName, channel, tone, goal } = req.body;
    if (!productName || !goal) {
      res.status(400).json({ success: false, message: 'productName and goal are required' });
      return;
    }

    const result = await generateCampaignCopy({
      productName,
      segmentName: segmentName || 'All Customers',
      channel: channel || 'email',
      tone: tone || 'friendly',
      goal,
    });

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('AI campaign copy error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate campaign copy' });
  }
};

export const aiGenerateSegmentName = async (req: Request, res: Response): Promise<void> => {
  try {
    const { rules } = req.body;
    if (!rules) {
      res.status(400).json({ success: false, message: 'rules are required' });
      return;
    }

    const result = await generateSegmentName(rules);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('AI segment name error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate segment name' });
  }
};

export const aiNextBestAction = async (req: Request, res: Response): Promise<void> => {
  try {
    const { customerId } = req.params;
    const [rows] = await mysqlPool.execute(
      'SELECT name, total_spent, visit_count, last_purchase_date, loyalty_points, churn_risk FROM customers WHERE id = ?',
      [customerId]
    );

    const customers = rows as Array<{
      name: string; total_spent: number; visit_count: number;
      last_purchase_date: string | null; loyalty_points: number; churn_risk: string;
    }>;

    if (customers.length === 0) {
      res.status(404).json({ success: false, message: 'Customer not found' });
      return;
    }

    const result = await getNextBestAction(customers[0]);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('AI next best action error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate recommendation' });
  }
};

export const aiNlToSegment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { query } = req.body;
    if (!query) {
      res.status(400).json({ success: false, message: 'query is required' });
      return;
    }

    const rules = await nlToSegmentRules(query);
    res.json({ success: true, data: { rules, query } });
  } catch (error) {
    console.error('AI NL to segment error:', error);
    res.status(500).json({ success: false, message: 'Failed to parse query' });
  }
};

export const aiChurnInsight = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [stats] = await mysqlPool.execute(`
      SELECT
        SUM(CASE WHEN churn_risk = 'high' THEN 1 ELSE 0 END) as high_risk,
        SUM(CASE WHEN churn_risk = 'medium' THEN 1 ELSE 0 END) as medium_risk,
        COUNT(*) as total,
        AVG(DATEDIFF(NOW(), last_purchase_date)) as avg_days
      FROM customers WHERE last_purchase_date IS NOT NULL
    `);

    const s = (stats as Array<{ high_risk: number; medium_risk: number; total: number; avg_days: number }>)[0];
    const insight = await generateChurnInsight({
      highRisk: s.high_risk || 0,
      mediumRisk: s.medium_risk || 0,
      totalCustomers: s.total || 0,
      avgDaysSinceLastPurchase: Math.round(s.avg_days || 0),
    });

    res.json({ success: true, data: { insight } });
  } catch (error) {
    console.error('AI churn insight error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate insight' });
  }
};

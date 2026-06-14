import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { mysqlPool } from '../config/database';
import { CampaignLog, ActivityLog } from '../models/mongoModels';
import { AuthRequest } from '../middleware/auth';
import { SegmentRules } from './segmentController';

export const getCampaigns = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [rows] = await mysqlPool.execute(`
      SELECT c.*, s.name as segment_name, u.name as created_by_name
      FROM campaigns c
      LEFT JOIN segments s ON c.segment_id = s.id
      LEFT JOIN users u ON c.created_by = u.id
      ORDER BY c.created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch campaigns' });
  }
};

export const getCampaign = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const [rows] = await mysqlPool.execute(`
      SELECT c.*, s.name as segment_name FROM campaigns c
      LEFT JOIN segments s ON c.segment_id = s.id WHERE c.id = ?
    `, [id]);
    if ((rows as unknown[]).length === 0) {
      res.status(404).json({ success: false, message: 'Campaign not found' }); return;
    }

    const logs = await CampaignLog.find({ campaignId: id })
      .sort({ sentAt: -1 }).limit(100).lean();

    res.json({ success: true, data: { ...(rows as unknown[])[0] as object, deliveryLogs: logs } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch campaign' });
  }
};

export const createCampaign = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, segmentId, channel, messageTemplate, scheduledAt, aiGeneratedCopy } = req.body;
    if (!name || !messageTemplate) {
      res.status(400).json({ success: false, message: 'Name and message template required' }); return;
    }

    let audienceSize = 0;
    if (segmentId) {
      const [segRows] = await mysqlPool.execute('SELECT rules, customer_count FROM segments WHERE id = ?', [segmentId]);
      const segments = segRows as Array<{ rules: string; customer_count: number }>;
      if (segments.length > 0) audienceSize = segments[0].customer_count;
    }

    const id = uuidv4();
    await mysqlPool.execute(
      `INSERT INTO campaigns (id, name, description, segment_id, channel, message_template, ai_generated_copy, scheduled_at, audience_size, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, description || null, segmentId || null, channel || 'email',
       messageTemplate, aiGeneratedCopy || false, scheduledAt || null, audienceSize, req.user?.id || null]
    );

    res.status(201).json({ success: true, data: { id, name, channel, audienceSize, status: 'draft' } });
  } catch (error) {
    console.error('Create campaign error:', error);
    res.status(500).json({ success: false, message: 'Failed to create campaign' });
  }
};

export const updateCampaign = async (
  req: Request,
  res: Response
): Promise<void> => {

  try {

    const { id } = req.params;

    const {
      name,
      description,
      channel,
      messageTemplate
    } = req.body;

    const [existing] = await mysqlPool.execute(
      'SELECT id FROM campaigns WHERE id=?',
      [id]
    );

    if ((existing as unknown[]).length === 0) {

      res.status(404).json({
        success:false,
        message:'Campaign not found'
      });

      return;

    }

    await mysqlPool.execute(

      `

      UPDATE campaigns

      SET

      name=?,

      description=?,

      channel=?,

      message_template=?

      WHERE id=?

      `,

      [

        name,

        description,

        channel,

        messageTemplate,

        id

      ]

    );

    const [updated] =

    await mysqlPool.execute(

      'SELECT * FROM campaigns WHERE id=?',

      [id]

    );

    res.json({

      success:true,

      data:(updated as unknown[])[0]

    });

  }

  catch(error){

    console.error(

      'Update campaign error:',

      error

    );

    res.status(500).json({

      success:false,

      message:

      'Failed to update campaign'

    });

  }

};

export const launchCampaign = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const [rows] = await mysqlPool.execute(
      'SELECT c.*, s.rules FROM campaigns c LEFT JOIN segments s ON c.segment_id = s.id WHERE c.id = ?', [id]
    );
    const campaigns = rows as Array<{ id: string; name: string; segment_id: string; message_template: string; channel: string; rules: string }>;
    if (campaigns.length === 0) {
      res.status(404).json({ success: false, message: 'Campaign not found' }); return;
    }

    const campaign = campaigns[0];

    // Update status to running
    await mysqlPool.execute('UPDATE campaigns SET status = ?, sent_at = NOW() WHERE id = ?', ['running', id]);

    // Fetch target customers from segment
    let customers: Array<{ id: string; name: string; email: string }> = [];
    if (campaign.segment_id && campaign.rules) {
      const rules: SegmentRules = typeof campaign.rules === 'string' ? JSON.parse(campaign.rules) : campaign.rules;
      const conditions: string[] = [];
      const params: unknown[] = [];
      for (const cond of rules.conditions) {
        if (cond.operator === 'gt') { conditions.push(`${cond.field} > ?`); params.push(cond.value); }
        else if (cond.operator === 'lt') { conditions.push(`${cond.field} < ?`); params.push(cond.value); }
        else if (cond.operator === 'gte') { conditions.push(`${cond.field} >= ?`); params.push(cond.value); }
        else if (cond.operator === 'lte') { conditions.push(`${cond.field} <= ?`); params.push(cond.value); }
        else if (cond.operator === 'eq') { conditions.push(`${cond.field} = ?`); params.push(cond.value); }
        else if (cond.operator === 'days_ago_gt') { conditions.push(`${cond.field} < DATE_SUB(NOW(), INTERVAL ? DAY)`); params.push(cond.value); }
        else if (cond.operator === 'days_ago_lt') { conditions.push(`${cond.field} > DATE_SUB(NOW(), INTERVAL ? DAY)`); params.push(cond.value); }
      }
      const joinOp = rules.match === 'all' ? ' AND ' : ' OR ';
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(joinOp)}` : '';
      const [customerRows] = await mysqlPool.execute(
        `SELECT id, name, email FROM customers ${whereClause}`, params
      );
      customers = customerRows as Array<{ id: string; name: string; email: string }>;
    } else {
      const [allCustomers] = await mysqlPool.execute('SELECT id, name, email FROM customers LIMIT 1000');
      customers = allCustomers as Array<{ id: string; name: string; email: string }>;
    }

    // Simulate campaign delivery with realistic success/fail rates
    const deliveryLogs = customers.map(customer => ({
      campaignId: id,
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      channel: campaign.channel,
      status: Math.random() > 0.1 ? 'delivered' : 'failed',
      message: campaign.message_template.replace('{{name}}', customer.name),
      sentAt: new Date(),
      deliveredAt: Math.random() > 0.1 ? new Date(Date.now() + Math.random() * 5000) : undefined,
      failureReason: Math.random() <= 0.1 ? 'Delivery failed - invalid contact' : undefined,
    }));

    if (deliveryLogs.length > 0) {
      await CampaignLog.insertMany(deliveryLogs);
    }

    const sentCount = deliveryLogs.length;
    const deliveredCount = deliveryLogs.filter(l => l.status === 'delivered').length;
    const openedCount = Math.floor(deliveredCount * (0.2 + Math.random() * 0.3));
    const clickedCount = Math.floor(openedCount * (0.1 + Math.random() * 0.2));

    await mysqlPool.execute(
      `UPDATE campaigns SET status = 'completed', completed_at = NOW(),
       sent_count = ?, delivered_count = ?, opened_count = ?, clicked_count = ? WHERE id = ?`,
      [sentCount, deliveredCount, openedCount, clickedCount, id]
    );

    await ActivityLog.create({
      type: 'campaign_sent',
      title: 'Campaign Launched',
      description: `Campaign "${campaign.name}" sent to ${sentCount} customers`,
      entityId: id,
      entityType: 'campaign',
      userId: req.user?.id,
    });

    res.json({
      success: true,
      data: { sentCount, deliveredCount, openedCount, clickedCount, status: 'completed' }
    });
  } catch (error) {
    console.error('Launch campaign error:', error);
    res.status(500).json({ success: false, message: 'Failed to launch campaign' });
  }
};

export const getCampaignStats = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [stats] = await mysqlPool.execute(`
      SELECT
        COUNT(*) as total_campaigns,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'running' THEN 1 ELSE 0 END) as running,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft,
        SUM(sent_count) as total_sent,
        SUM(delivered_count) as total_delivered,
        SUM(opened_count) as total_opened,
        SUM(clicked_count) as total_clicked,
        AVG(CASE WHEN sent_count > 0 THEN (opened_count / sent_count * 100) ELSE 0 END) as avg_open_rate
      FROM campaigns
    `);

    const [recentCampaigns] = await mysqlPool.execute(`
      SELECT id, name, status, sent_count, delivered_count, opened_count, created_at
      FROM campaigns ORDER BY created_at DESC LIMIT 5
    `);

    res.json({ success: true, data: { summary: (stats as unknown[])[0], recentCampaigns } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch campaign stats' });
  }
};

export const deleteCampaign = async (

req: Request,

res: Response

): Promise<void> => {

try{

await mysqlPool.execute(

'DELETE FROM campaigns WHERE id=?',

[req.params.id]

);

res.json({

success:true,

message:

'Campaign deleted'

});

}

catch(error){

console.error(error);

res.status(500).json({

success:false,

message:

'Failed to delete campaign'

});

}

};
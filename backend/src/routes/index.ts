import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController';
import {
  getCustomers, getCustomer, createCustomer,
  updateCustomer, getCustomerStats
} from '../controllers/customerController';
import {
  getSegments, getSegment, createSegment,
  previewSegment, deleteSegment,
  getSegmentInsights
} from '../controllers/segmentController';
import {

getCampaigns,

getCampaign,

createCampaign,

updateCampaign,

deleteCampaign,

launchCampaign,

getCampaignStats

}

from '../controllers/campaignController';

import {

getOrders,

getOrder,

createOrder,

getOrderStats

}

from '../controllers/orderController';
import {
  aiGenerateCampaignCopy, aiGenerateSegmentName,
  aiNextBestAction, aiNlToSegment, aiChurnInsight
} from '../controllers/aiController';
import { authenticate } from '../middleware/auth';
import { ActivityLog } from '../models/mongoModels';

const router = Router();

// ─── Auth ─────────────────────────────────────────────────────────────────────
router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/auth/me', authenticate, getMe);

// ─── Customers ────────────────────────────────────────────────────────────────
// IMPORTANT: /stats must be before /:id to prevent "stats" being treated as an id
router.get('/customers', authenticate, getCustomers);
router.get('/customers/stats', authenticate, getCustomerStats);
router.get('/customers/:id', authenticate, getCustomer);
router.post('/customers', authenticate, createCustomer);
router.put('/customers/:id', authenticate, updateCustomer);

// ─── Segments ─────────────────────────────────────────────────────────────────
// IMPORTANT: /preview must be before /:id
router.get('/segments', authenticate, getSegments);
router.post('/segments/preview', authenticate, previewSegment);
router.post('/segments', authenticate, createSegment);
router.get('/segments/:id', authenticate, getSegment);
router.delete('/segments/:id', authenticate, deleteSegment);
router.get(
  '/segments/:id/insights',
  authenticate,
  getSegmentInsights
);
// ─── Campaigns ────────────────────────────────────────────────────────────────
// IMPORTANT: /stats must be before /:id
router.get(

'/campaigns',

authenticate,

getCampaigns

);

router.get(

'/campaigns/stats',

authenticate,

getCampaignStats

);

router.post(

'/campaigns',

authenticate,

createCampaign

);

router.put(

'/campaigns/:id',

authenticate,

updateCampaign

);

router.delete(

'/campaigns/:id',

authenticate,

deleteCampaign

);

router.get(

'/campaigns/:id',

authenticate,

getCampaign

);

router.post(

'/campaigns/:id/launch',

authenticate,

launchCampaign

);

router.get('/orders', authenticate, getOrders);

router.post('/orders', authenticate, createOrder);

router.get('/orders/stats', authenticate, getOrderStats);

router.get('/orders/:id', authenticate, getOrder);

// ─── AI Features ──────────────────────────────────────────────────────────────
router.post('/ai/campaign-copy', authenticate, aiGenerateCampaignCopy);
router.post('/ai/segment-name', authenticate, aiGenerateSegmentName);
router.get('/ai/next-best-action/:customerId', authenticate, aiNextBestAction);
router.post('/ai/nl-to-segment', authenticate, aiNlToSegment);
router.get('/ai/churn-insight', authenticate, aiChurnInsight);

// ─── Activity Feed ────────────────────────────────────────────────────────────
router.get('/activity', authenticate, async (_req, res) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(20).lean();
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch activity' });
  }
});

export default router;

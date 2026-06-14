import mongoose, { Schema, Document } from 'mongoose';

// Campaign Delivery Log (MongoDB - high-volume write)
export interface ICampaignLog extends Document {
  campaignId: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  channel: string;
  status: 'sent' | 'delivered' | 'opened' | 'clicked' | 'failed' | 'bounced';
  message: string;
  sentAt: Date;
  deliveredAt?: Date;
  openedAt?: Date;
  clickedAt?: Date;
  failureReason?: string;
  metadata?: Record<string, unknown>;
}

const CampaignLogSchema = new Schema<ICampaignLog>({
  campaignId: { type: String, required: true, index: true },
  customerId: { type: String, required: true, index: true },
  customerName: { type: String, required: true },
  customerEmail: { type: String, required: true },
  channel: { type: String, required: true },
  status: {
    type: String,
    enum: ['sent', 'delivered', 'opened', 'clicked', 'failed', 'bounced'],
    default: 'sent',
  },
  message: { type: String, required: true },
  sentAt: { type: Date, default: Date.now },
  deliveredAt: { type: Date },
  openedAt: { type: Date },
  clickedAt: { type: Date },
  failureReason: { type: String },
  metadata: { type: Schema.Types.Mixed },
});

// Activity Feed (MongoDB - flexible schema per event type)
export interface IActivityLog extends Document {
  type: 'campaign_sent' | 'customer_added' | 'segment_created' | 'customer_purchased' | 'ai_insight';
  title: string;
  description: string;
  entityId: string;
  entityType: 'campaign' | 'customer' | 'segment' | 'order';
  userId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>({
  type: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  entityId: { type: String, required: true },
  entityType: { type: String, required: true },
  userId: { type: String },
  metadata: { type: Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now, index: true },
});

// TTL index: auto-delete activity logs older than 90 days
ActivityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 });

export const CampaignLog = mongoose.model<ICampaignLog>('CampaignLog', CampaignLogSchema);
export const ActivityLog = mongoose.model<IActivityLog>('ActivityLog', ActivityLogSchema);

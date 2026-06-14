export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'marketer' | 'viewer';
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  city?: string;
  total_spent: number;
  visit_count: number;
  last_purchase_date?: string;
  first_purchase_date?: string;
  loyalty_points: number;
  churn_risk: 'low' | 'medium' | 'high';
  tags?: string[];
  created_at: string;
}

export interface SegmentRule {
  field: string;
  operator: string;
  value: string | number | string[];
}

export interface SegmentRules {
  match: 'all' | 'any';
  conditions: SegmentRule[];
}

export interface Segment {
  id: string;
  name: string;
  description?: string;
  rules: SegmentRules;
  customer_count: number;
  created_by?: string;
  created_by_name?: string;
  ai_generated: boolean;
  created_at: string;
}

export interface Campaign {
  id: string;
  name: string;
  description?: string;
  segment_id?: string;
  segment_name?: string;
  channel: 'email' | 'sms' | 'whatsapp' | 'push';
  status: 'draft' | 'scheduled' | 'running' | 'completed' | 'paused';
  message_template: string;
  ai_generated_copy: boolean;
  audience_size: number;
  sent_count: number;
  delivered_count: number;
  opened_count: number;
  clicked_count: number;
  created_by_name?: string;
  created_at: string;
  completed_at?: string;
}

export interface Order {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  total_amount: number;
  status: string;
  channel?: string;
  created_at: string;
}

export interface ActivityLog {
  _id: string;
  type: string;
  title: string;
  description: string;
  entityId: string;
  entityType: string;
  createdAt: string;
}

export interface DashboardStats {
  summary: {
    total_customers: number;
    total_revenue: number;
    avg_spend: number;
    high_risk_count: number;
    medium_risk_count: number;
    active_last_30d: number;
    total_loyalty_points: number;
  };
  topSpenders: Customer[];
  riskBreakdown: Array<{ churn_risk: string; count: number }>;
  recentOrders: Order[];
}

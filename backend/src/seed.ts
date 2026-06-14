import dotenv from 'dotenv';
dotenv.config();

import { mysqlPool, connectMongoDB } from './config/database';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

const cities = ['Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Hyderabad', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Surat'];
const firstNames = ['Ravi', 'Priya', 'Amit', 'Sneha', 'Rahul', 'Ananya', 'Vikram', 'Pooja', 'Arjun', 'Meera',
  'Kabir', 'Shreya', 'Dev', 'Nisha', 'Rohan', 'Kavya', 'Aditya', 'Divya', 'Sanjay', 'Aarti'];
const lastNames = ['Sharma', 'Patel', 'Kumar', 'Singh', 'Gupta', 'Shah', 'Verma', 'Mehta', 'Nair', 'Iyer'];

const randomDate = (start: Date, end: Date) =>
  new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

const seed = async () => {
  try {
    await connectMongoDB();
    console.log('🌱 Starting seed...');

    // Admin user
    const adminId = uuidv4();
    const hash = await bcrypt.hash('admin123', 12);
    await mysqlPool.execute('DELETE FROM loyalty_transactions').catch(() => {});
    await mysqlPool.execute('DELETE FROM orders').catch(() => {});
    await mysqlPool.execute('DELETE FROM campaigns').catch(() => {});
    await mysqlPool.execute('DELETE FROM segments').catch(() => {});
    await mysqlPool.execute('DELETE FROM customers').catch(() => {});
    await mysqlPool.execute('DELETE FROM users').catch(() => {});

    await mysqlPool.execute(
      'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [adminId, 'Xeno Admin', 'admin@xeno.com', hash, 'admin']
    );
    console.log('✅ Admin user: admin@xeno.com / admin123');

    // 50 Customers
    const customerIds: string[] = [];
    for (let i = 0; i < 50; i++) {
      const id = uuidv4();
      customerIds.push(id);
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const name = `${firstName} ${lastName}`;
      const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`;
      const city = cities[Math.floor(Math.random() * cities.length)];
      const visitCount = Math.floor(Math.random() * 30) + 1;
      const totalSpent = parseFloat((Math.random() * 50000 + 500).toFixed(2));
      const loyaltyPoints = Math.floor(totalSpent / 10);
      const lastPurchaseDaysAgo = Math.floor(Math.random() * 180);
      const lastPurchaseDate = new Date(Date.now() - lastPurchaseDaysAgo * 86400000).toISOString().split('T')[0];
      const firstPurchaseDate = new Date(Date.now() - (lastPurchaseDaysAgo + Math.floor(Math.random() * 365)) * 86400000).toISOString().split('T')[0];
      const churnRisk = lastPurchaseDaysAgo > 90 ? 'high' : lastPurchaseDaysAgo > 45 ? 'medium' : 'low';

      await mysqlPool.execute(
        `INSERT INTO customers (id, name, email, phone, city, total_spent, visit_count, last_purchase_date, first_purchase_date, loyalty_points, churn_risk)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, name, email, `98${Math.floor(10000000 + Math.random() * 90000000)}`, city,
         totalSpent, visitCount, lastPurchaseDate, firstPurchaseDate, loyaltyPoints, churnRisk]
      );
    }
    console.log('✅ 50 customers seeded');

    // Orders (2-5 per customer)
    for (const customerId of customerIds) {
      const orderCount = Math.floor(Math.random() * 4) + 2;
      for (let j = 0; j < orderCount; j++) {
        const orderId = uuidv4();
        const amount = parseFloat((Math.random() * 5000 + 200).toFixed(2));
        const orderDate = randomDate(new Date('2024-01-01'), new Date()).toISOString().split('T')[0];
        const statuses = ['delivered', 'delivered', 'delivered', 'shipped', 'confirmed'];
        const channels = ['online', 'in-store', 'app'];

        await mysqlPool.execute(
          'INSERT INTO orders (id, customer_id, total_amount, status, channel, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          [orderId, customerId, amount,
           statuses[Math.floor(Math.random() * statuses.length)],
           channels[Math.floor(Math.random() * channels.length)],
           orderDate]
        );

        // Loyalty transaction per order
        await mysqlPool.execute(
          'INSERT INTO loyalty_transactions (id, customer_id, points, type, description, order_id) VALUES (?, ?, ?, ?, ?, ?)',
          [uuidv4(), customerId, Math.floor(amount / 10), 'earn', `Points earned on order`, orderId]
        );
      }
    }
    console.log('✅ Orders and loyalty transactions seeded');

    // 3 Segments
    const segments = [
      {
        id: uuidv4(), name: 'High-Value VIPs', description: 'Customers with total spend above ₹20,000',
        rules: { match: 'all', conditions: [{ field: 'total_spent', operator: 'gte', value: 20000 }] }
      },
      {
        id: uuidv4(), name: 'Churn Risk — Lapsed', description: 'No purchase in 60+ days, high churn risk',
        rules: { match: 'all', conditions: [{ field: 'last_purchase_date', operator: 'days_ago_gt', value: 60 }, { field: 'churn_risk', operator: 'in', value: ['high', 'medium'] }] }
      },
      {
        id: uuidv4(), name: 'Loyal Repeat Buyers', description: 'Customers with 10+ visits and low churn risk',
        rules: { match: 'all', conditions: [{ field: 'visit_count', operator: 'gte', value: 10 }, { field: 'churn_risk', operator: 'eq', value: 'low' }] }
      }
    ];

    for (const seg of segments) {
      await mysqlPool.execute(
        'INSERT INTO segments (id, name, description, rules, customer_count, created_by) VALUES (?, ?, ?, ?, ?, ?)',
        [seg.id, seg.name, seg.description, JSON.stringify(seg.rules), Math.floor(Math.random() * 20 + 5), adminId]
      );
    }
    console.log('✅ 3 segments seeded');

    // 2 Campaigns
    await mysqlPool.execute(
      `INSERT INTO campaigns (id, name, description, segment_id, channel, status, message_template, audience_size, sent_count, delivered_count, opened_count, clicked_count, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [uuidv4(), 'Summer Re-engagement 2025', 'Win back lapsed customers with an exclusive offer',
       segments[1].id, 'whatsapp', 'completed',
       'Hi {{name}}! 🌟 We miss you! Come back and enjoy 20% OFF your next purchase. Use code COMEBACK20. Valid for 48 hours only!',
       18, 18, 16, 7, 3, adminId]
    );
    await mysqlPool.execute(
      `INSERT INTO campaigns (id, name, description, segment_id, channel, status, message_template, audience_size, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [uuidv4(), 'VIP Loyalty Reward Drop', 'Exclusive early access for our top spenders',
       segments[0].id, 'email', 'draft',
       'Dear {{name}}, as one of our most valued customers, you get FIRST ACCESS to our new collection — 24 hours before anyone else. Shop now!',
       12, adminId]
    );
    console.log('✅ 2 campaigns seeded');

    console.log('\n🎉 Seed complete! Login: admin@xeno.com / admin123');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
};

seed();

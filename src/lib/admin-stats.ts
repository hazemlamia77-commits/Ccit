import { all, one } from './db';

/** Aggregates every dashboard figure directly from database records. */

export type DashboardStats = {
  totals: {
    orders: number;
    newOrders: number;
    pendingOrders: number;
    completedOrders: number;
    customers: number;
    newCustomers: number;
    totalSales: number;
    avgOrder: number;
    pendingWarranty: number;
    openTickets: number;
    openLeads: number;
    lowStock: number;
  };
  dailySales: Array<{ label: string; value: number }>;
  monthlySales: Array<{ label: string; value: number }>;
  orderTrends: Array<{ label: string; value: number }>;
  statusDistribution: Array<{ label: string; value: number; key: string }>;
  acquisition: Array<{ label: string; value: number; key: string }>;
  bestSellers: Array<{ name: string; qty: number; revenue: number }>;
  productPerformance: Array<{ name: string; qty: number; revenue: number }>;
  lowStockProducts: Array<{ id: number; name: string; stock: number; threshold: number }>;
  recentOrders: Array<{
    id: number;
    number: string;
    customer: string | null;
    total: number;
    status: string;
    created_at: string;
  }>;
  leadPipeline: Array<{ key: string; value: number }>;
  tasks: Array<{
    id: number;
    title: string;
    priority: string;
    status: string;
    due_date: string | null;
  }>;
};

const num = (v: unknown) => Number(v ?? 0);

function lastNDays(n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function getDashboardStats(): DashboardStats {
  const g = (sql: string, ...p: unknown[]): number => num(one<{ v: number }>(sql, ...p)?.v);

  const totals = {
    orders: g('SELECT COUNT(*) AS v FROM orders'),
    newOrders: g("SELECT COUNT(*) AS v FROM orders WHERE status = 'new'"),
    pendingOrders: g("SELECT COUNT(*) AS v FROM orders WHERE status IN ('confirmed','processing','ready','shipped')"),
    completedOrders: g("SELECT COUNT(*) AS v FROM orders WHERE status = 'delivered'"),
    customers: g('SELECT COUNT(*) AS v FROM customers'),
    newCustomers: g("SELECT COUNT(*) AS v FROM customers WHERE created_at >= datetime('now', '-30 days')"),
    totalSales: g("SELECT COALESCE(SUM(total), 0) AS v FROM orders WHERE status != 'cancelled'"),
    avgOrder: g(
      "SELECT CASE WHEN COUNT(*) = 0 THEN 0 ELSE ROUND(AVG(total)) END AS v FROM orders WHERE status != 'cancelled'"
    ),
    pendingWarranty: g("SELECT COUNT(*) AS v FROM warranty_records WHERE status = 'pending'")
      + g("SELECT COUNT(*) AS v FROM warranty_claims WHERE status IN ('open','in_progress','waiting_customer')"),
    openTickets: g("SELECT COUNT(*) AS v FROM tickets WHERE status IN ('open','in_progress','waiting')"),
    openLeads: g("SELECT COUNT(*) AS v FROM leads WHERE status NOT IN ('converted','lost')"),
    lowStock: g('SELECT COUNT(*) AS v FROM products WHERE status = \'published\' AND stock_qty <= low_stock_threshold'),
  };

  // daily sales — last 30 days
  const days = lastNDays(30);
  const dailyRows = all<{ d: string; v: number }>(
    `SELECT substr(created_at, 1, 10) AS d, COALESCE(SUM(total), 0) AS v
     FROM orders WHERE status != 'cancelled' AND created_at >= datetime('now', '-30 days')
     GROUP BY d`
  );
  const dailyMap = new Map(dailyRows.map((r) => [r.d, num(r.v)]));
  const dailySales = days.map((d) => ({ label: d.slice(5), value: dailyMap.get(d) ?? 0 }));

  // order trends — last 30 days counts
  const trendRows = all<{ d: string; v: number }>(
    `SELECT substr(created_at, 1, 10) AS d, COUNT(*) AS v
     FROM orders WHERE created_at >= datetime('now', '-30 days') GROUP BY d`
  );
  const trendMap = new Map(trendRows.map((r) => [r.d, num(r.v)]));
  const orderTrends = days.map((d) => ({ label: d.slice(5), value: trendMap.get(d) ?? 0 }));

  // monthly — last 12 months
  const monthRows = all<{ m: string; v: number }>(
    `SELECT substr(created_at, 1, 7) AS m, COALESCE(SUM(total), 0) AS v
     FROM orders WHERE status != 'cancelled' AND created_at >= datetime('now', '-12 months')
     GROUP BY m ORDER BY m`
  );
  const monthlySales = monthRows.map((r) => ({ label: r.m, value: num(r.v) }));

  const statusKeys: Array<[string, string]> = [
    ['new', 'order_new'],
    ['confirmed', 'order_confirmed'],
    ['processing', 'order_processing'],
    ['ready', 'order_ready'],
    ['shipped', 'order_shipped'],
    ['delivered', 'order_delivered'],
    ['cancelled', 'order_cancelled'],
  ];
  const statusRows = all<{ status: string; v: number }>('SELECT status, COUNT(*) AS v FROM orders GROUP BY status');
  const statusMap = new Map(statusRows.map((r) => [r.status, num(r.v)]));
  const statusDistribution = statusKeys
    .map(([key, label]) => ({ key, label, value: statusMap.get(key) ?? 0 }))
    .filter((s) => s.value > 0);

  const srcKeys: Array<[string, string]> = [
    ['website', 'src_website'],
    ['whatsapp', 'src_whatsapp'],
    ['instagram', 'src_instagram'],
    ['facebook', 'src_facebook'],
    ['direct', 'src_direct'],
    ['campaign', 'src_campaign'],
  ];
  const leadSrcRows = all<{ source: string; v: number }>('SELECT source, COUNT(*) AS v FROM leads GROUP BY source');
  const leadSrcMap = new Map(leadSrcRows.map((r) => [r.source, num(r.v)]));
  const acquisition = srcKeys
    .map(([key, label]) => ({ key, label, value: leadSrcMap.get(key) ?? 0 }))
    .filter((s) => s.value > 0);

  const bestRows = all<{ name: string; qty: number; revenue: number }>(
    `SELECT oi.name, SUM(oi.qty) AS qty, SUM(oi.qty * oi.price) AS revenue
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE o.status != 'cancelled'
     GROUP BY oi.name ORDER BY qty DESC LIMIT 8`
  );
  const bestSellers = bestRows.map((r) => ({ name: r.name, qty: num(r.qty), revenue: num(r.revenue) }));
  const productPerformance = bestSellers.slice(0, 6);

  const lowStockProducts = all<{ id: number; name: string; stock: number; threshold: number }>(
    `SELECT id, name_ar AS name, stock_qty AS stock, low_stock_threshold AS threshold
     FROM products WHERE status = 'published' AND stock_qty <= low_stock_threshold
     ORDER BY stock_qty ASC LIMIT 8`
  ).map((r) => ({ id: r.id, name: r.name, stock: num(r.stock), threshold: num(r.threshold) }));

  const recentOrders = all<{
    id: number;
    number: string;
    customer: string | null;
    total: number;
    status: string;
    created_at: string;
  }>(
    `SELECT o.id, o.number, c.name AS customer, o.total, o.status, o.created_at
     FROM orders o LEFT JOIN customers c ON c.id = o.customer_id
     ORDER BY o.id DESC LIMIT 8`
  ).map((r) => ({ ...r, total: num(r.total) }));

  const leadPipeline = all<{ status: string; v: number }>(
    'SELECT status, COUNT(*) AS v FROM leads GROUP BY status'
  ).map((r) => ({ key: r.status, value: num(r.v) }));

  const tasks = all<{ id: number; title: string; priority: string; status: string; due_date: string | null }>(
    "SELECT id, title, priority, status, due_date FROM tasks WHERE status = 'open' ORDER BY CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, due_date IS NULL, due_date LIMIT 8"
  );

  return {
    totals,
    dailySales,
    monthlySales,
    orderTrends,
    statusDistribution,
    acquisition,
    bestSellers,
    productPerformance,
    lowStockProducts,
    recentOrders,
    leadPipeline,
    tasks,
  };
}

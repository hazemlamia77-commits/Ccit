import InventoryManager from '@/components/admin/InventoryManager';
import { requirePage } from '@/lib/auth';
import { all, one } from '@/lib/db';
import { ar, en, langFromCookie } from '@/lib/dictionaries';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export default async function InventoryPage() {
  await requirePage('inventory');
  const store = await cookies();
  const lang = langFromCookie(store.get('ccit_lang')?.value);

  const products = all<{
    id: number;
    name_ar: string;
    name_en: string;
    sku: string | null;
    stock_qty: number;
    low_stock_threshold: number;
    backorders: number;
    price: number | null;
  }>(
    `SELECT id, name_ar, name_en, sku, stock_qty, low_stock_threshold, backorders, price
     FROM products WHERE status != 'archived' ORDER BY stock_qty ASC`
  );

  const movements = all<{
    id: number;
    product_id: number;
    type: string;
    qty: number;
    reason: string | null;
    ref: string | null;
    created_at: string;
    product_name: string;
    product_name_en: string;
    user_name: string | null;
    supplier_name: string | null;
  }>(
    `SELECT m.*, p.name_ar AS product_name, p.name_en AS product_name_en, u.name AS user_name, s.name AS supplier_name
     FROM inventory_movements m
     JOIN products p ON p.id = m.product_id
     LEFT JOIN users u ON u.id = m.user_id
     LEFT JOIN suppliers s ON s.id = m.supplier_id
     ORDER BY m.id DESC LIMIT 300`
  );

  const suppliers = all<{ id: number; name: string }>('SELECT id, name FROM suppliers ORDER BY name');

  const totalItems = products.length;
  const totalUnits = products.reduce((s, p) => s + p.stock_qty, 0);
  const lowCount = products.filter((p) => p.stock_qty <= p.low_stock_threshold).length;
  const value = products.reduce((s, p) => s + p.stock_qty * (p.price ?? 0), 0);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ccit-deep sm:text-3xl">
          {lang === 'en' ? en.admin.inventory.title : ar.admin.inventory.title}
        </h1>
        <p className="mt-1 text-xs font-bold text-black/45">{ar.admin.inventory.instantUpdate}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={ar.admin.inventory.totalItems} value={String(totalItems)} icon="📦" />
        <Kpi label={ar.admin.inventory.totalUnits} value={String(totalUnits)} icon="🔢" />
        <Kpi label={ar.admin.inventory.lowStock} value={String(lowCount)} icon="⚠️" tone={lowCount > 0 ? 'amber' : 'green'} />
        <Kpi label={ar.admin.inventory.valueEst} value={new Intl.NumberFormat('en-US', { notation: 'compact' }).format(value)} icon="💰" />
      </div>

      <InventoryManager products={products} movements={movements} suppliers={suppliers} />
    </div>
  );
}

function Kpi({ label, value, icon, tone = 'green' }: { label: string; value: string; icon: string; tone?: 'green' | 'amber' }) {
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold text-black/50">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone === 'amber' ? 'bg-amber-100' : 'bg-ccit-green/12'}`}>
          {icon}
        </span>
      </div>
      <p className="mt-2 text-2xl font-extrabold text-ccit-deep">{value}</p>
    </div>
  );
}

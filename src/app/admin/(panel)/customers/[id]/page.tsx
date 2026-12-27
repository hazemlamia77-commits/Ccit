import Link from 'next/link';
import { notFound } from 'next/navigation';
import CustomerProfile from '@/components/admin/CustomerProfile';
import { requirePage } from '@/lib/auth';
import { all, one } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePage('customers');
  const { id } = await params;

  const customer = one<{
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    city: string | null;
    type: string;
    status: string;
    source: string;
    notes: string | null;
    created_at: string;
  }>('SELECT * FROM customers WHERE id = ?', Number(id));
  if (!customer) notFound();

  const orders = all<{ id: number; number: string; status: string; total: number; payment_status: string; created_at: string }>(
    `SELECT id, number, status, total, payment_status, created_at
     FROM orders WHERE customer_id = ? ORDER BY id DESC LIMIT 100`,
    customer.id
  );
  const leads = all<{ id: number; name: string; status: string; source: string; created_at: string }>(
    'SELECT id, name, status, source, created_at FROM leads WHERE customer_id = ? ORDER BY id DESC LIMIT 50',
    customer.id
  );
  const warranties = all<{ id: number; number: string; product_name: string; serial: string | null; status: string; warranty_expires: string | null }>(
    'SELECT id, number, product_name, serial, status, warranty_expires FROM warranty_records WHERE customer_id = ? ORDER BY id DESC LIMIT 50',
    customer.id
  );
  const tickets = all<{ id: number; number: string; subject: string; status: string; priority: string; created_at: string }>(
    'SELECT id, number, subject, status, priority, created_at FROM tickets WHERE customer_id = ? ORDER BY id DESC LIMIT 50',
    customer.id
  );

  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin/customers" className="w-fit rounded-xl border border-black/10 bg-white p-2.5 text-ccit-deep transition hover:border-ccit-green">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      </Link>
      <CustomerProfile customer={customer} orders={orders} leads={leads} warranties={warranties} tickets={tickets} />
    </div>
  );
}

import type { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';

/**
 * Seeds a fresh database with: settings, staff accounts, categories,
 * a small adaptible demo catalog, and realistic CRM sample data so that
 * dashboards/analytics reflect actual database records out of the box.
 *
 * Everything seeded here is replaceable from /admin — the catalog is
 * intentionally generic: no invented technical specifications.
 */

function norm(v: unknown): string | number | bigint | null | Uint8Array {
  if (v === undefined || v === null) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number' || typeof v === 'bigint' || typeof v === 'string') return v;
  return String(v);
}

function ins(db: DatabaseSync, table: string, row: Record<string, unknown>): number {
  const keys = Object.keys(row);
  const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`;
  const res = db.prepare(sql).run(...keys.map((k) => norm(row[k])));
  return Number(res.lastInsertRowid);
}

const daysAgo = (d: number, hour = 10, min = 0): string => {
  const t = new Date(Date.now() - d * 86400000);
  t.setHours(hour, min, 0, 0);
  return t.toISOString().replace('T', ' ').slice(0, 19);
};

export function seed(db: DatabaseSync): void {
  /* -------------------------------- settings ------------------------------- */
  const settings: Record<string, string> = {
    business_name_ar: 'CCIT سوريا — الوكيل المعتمد',
    business_name_en: 'CCIT SYRIA Official',
    whatsapp_number: '', // owner must set the verified business number in Settings
    instagram_url: 'https://www.instagram.com/ccitsyria/',
    facebook_url: '',
    phone: '',
    email: '',
    address_ar: 'الجميلية، شارع القلعة جي، حلب، سوريا',
    address_en: 'Al-Jamiliyah, Shari Al-Qala’a, Aleppo, Syria',
    city_ar: 'حلب',
    city_en: 'Aleppo',
    currency: 'SYP',
    delivery_fee: '0',
    pickup_enabled: '1',
    payment_methods: JSON.stringify({ cod: true, store: true, transfer: false }),
    hero_title_ar: 'التكنولوجيا التي تستحقها، بضمان تثق به.',
    hero_title_en: 'Technology you deserve, with a warranty you trust.',
    hero_sub_ar: 'اكتشف عالم CCIT في سوريا، واستمتع بتجربة شراء متكاملة وخدمة تهتم بك.',
    hero_sub_en: 'Discover the world of CCIT in Syria with a complete shopping experience and service that cares.',
    about_ar:
      'CCIT سوريا — الوكيل المعتمد لأجهزة CCIT في سوريا. نقدم تجربة شراء متكاملة للإلكترونيات والهواتف الذكية، مع خدمة ما بعد البيع وضمان يطمئنك، من فرعنا في الجميلية بحلب.',
    about_en:
      'CCIT SYRIA — authorized agents for CCIT devices in Syria. A complete electronics and smartphone shopping experience with after-sales service and warranty support from our Aleppo branch.',
    warranty_policy_ar: '', // never invented — filled by the business owner
    warranty_policy_en: '',
    seo_description_ar: 'CCIT سوريا — أجهزة إلكترونية وهواتف ذكية مع ضمان وخدمة ما بعد البيع في حلب.',
    seo_description_en: 'CCIT SYRIA — electronics and smartphones with warranty and after-sales service in Aleppo.',
    demo_notice: '1',
  };
  const insSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(settings)) insSetting.run(k, v);

  /* --------------------------------- users -------------------------------- */
  const hash = (pw: string) => bcrypt.hashSync(pw, 10);
  const users: Array<[string, string, string, string]> = [
    ['المالك — مدير النظام', 'admin', 'Admin@CCIT2026', 'super_admin'],
    ['مدير المتجر', 'manager', 'Manager@CCIT2026', 'store_manager'],
    ['موظف مبيعات', 'sales', 'Sales@CCIT2026', 'sales'],
    ['مدير المخزون', 'inventory', 'Stock@CCIT2026', 'inventory'],
    ['خدمة العملاء', 'support', 'Support@CCIT2026', 'support'],
  ];
  const insUser = db.prepare(
    `INSERT OR IGNORE INTO users (name, username, email, password_hash, role, active)
     VALUES (?,?,?,?,?,1)`
  );
  for (const [name, username, pw, role] of users) {
    insUser.run(name, username, `${username}@ccit-syria.local`, hash(pw), role);
  }

  /* ------------------------------ categories ------------------------------- */
  const cats: Array<[string, string, string, string]> = [
    ['الهواتف الذكية', 'Smartphones', 'smartphones', '📱'],
    ['الأجهزة المتنقلة', 'Mobile Devices', 'mobile-devices', '📲'],
    ['الإلكترونيات', 'Electronics', 'electronics', '🔌'],
    ['الإكسسوارات', 'Accessories', 'accessories', '🎧'],
    ['منتجات أخرى', 'Other Products', 'other', '📦'],
  ];
  const catIds: Record<string, number> = {};
  cats.forEach(([ar, en, slug, icon], i) => {
    catIds[slug] = ins(db, 'categories', {
      name_ar: ar,
      name_en: en,
      slug,
      icon,
      sort_order: i,
      active: 1,
    });
  });

  /* -------------------------------- products ------------------------------- */
  // Deliberately generic demo products — no invented specs; the owner
  // replaces them with the real catalog from the admin dashboard.
  const products: Array<Record<string, unknown>> = [
    {
      name_ar: 'هاتف ذكي — الطراز القياسي',
      name_en: 'Smartphone — Standard Model',
      slug: 'smartphone-standard',
      category_id: catIds['smartphones'],
      price: 3_500_000,
      compare_price: 3_900_000,
      sku: 'CCIT-PHONE-01',
      stock_qty: 12,
      featured: 1,
      images: JSON.stringify(['/images/product-phone.jpg']),
      description_ar:
        'منتج ضمن كتالوج CCIT سوريا. تواصل معنا للتفاصيل الكاملة، السعر الحالي، وتوفر القطعة في الفرع.',
      description_en:
        'Part of the CCIT Syria catalog. Contact us for full details, the current price, and in-store availability.',
      demo: 1,
    },
    {
      name_ar: 'هاتف ذكي — الطراز المتقدم',
      name_en: 'Smartphone — Advanced Model',
      slug: 'smartphone-advanced',
      category_id: catIds['smartphones'],
      price: 5_900_000,
      sku: 'CCIT-PHONE-02',
      stock_qty: 6,
      featured: 1,
      images: JSON.stringify(['/images/product-phone.jpg']),
      description_ar:
        'منتج ضمن كتالوج CCIT سوريا. تواصل معنا للتفاصيل الكاملة، السعر الحالي، وتوفر القطعة في الفرع.',
      description_en:
        'Part of the CCIT Syria catalog. Contact us for full details, the current price, and in-store availability.',
      demo: 1,
    },
    {
      name_ar: 'سماعات لاسلكية',
      name_en: 'Wireless Earbuds',
      slug: 'wireless-earbuds',
      category_id: catIds['accessories'],
      price: 450_000,
      sku: 'CCIT-AUD-01',
      stock_qty: 25,
      featured: 1,
      images: JSON.stringify(['/images/product-earbuds.jpg']),
      description_ar:
        'منتج ضمن كتالوج CCIT سوريا. تواصل معنا للتفاصيل الكاملة، السعر الحالي، وتوفر القطعة في الفرع.',
      description_en:
        'Part of the CCIT Syria catalog. Contact us for full details, the current price, and in-store availability.',
      demo: 1,
    },
    {
      name_ar: 'ساعة ذكية',
      name_en: 'Smart Watch',
      slug: 'smart-watch',
      category_id: catIds['mobile-devices'],
      price: 900_000,
      sku: 'CCIT-WEB-01',
      stock_qty: 4,
      low_stock_threshold: 5,
      featured: 1,
      images: JSON.stringify(['/images/product-watch.jpg']),
      description_ar:
        'منتج ضمن كتالوج CCIT سوريا. تواصل معنا للتفاصيل الكاملة، السعر الحالي، وتوفر القطعة في الفرع.',
      description_en:
        'Part of the CCIT Syria catalog. Contact us for full details, the current price, and in-store availability.',
      demo: 1,
    },
    {
      name_ar: 'شاحن سريع',
      name_en: 'Fast Charger',
      slug: 'fast-charger',
      category_id: catIds['accessories'],
      price: 180_000,
      sku: 'CCIT-ACC-01',
      stock_qty: 40,
      images: '[]',
      description_ar:
        'منتج ضمن كتالوج CCIT سوريا. تواصل معنا للتفاصيل الكاملة، السعر الحالي، وتوفر القطعة في الفرع.',
      description_en:
        'Part of the CCIT Syria catalog. Contact us for full details, the current price, and in-store availability.',
      demo: 1,
    },
    {
      name_ar: 'بطارية متنقلة',
      name_en: 'Power Bank',
      slug: 'power-bank',
      category_id: catIds['electronics'],
      price: 320_000,
      sku: 'CCIT-PWR-01',
      stock_qty: 18,
      images: '[]',
      description_ar:
        'منتج ضمن كتالوج CCIT سوريا. تواصل معنا للتفاصيل الكاملة، السعر الحالي، وتوفر القطعة في الفرع.',
      description_en:
        'Part of the CCIT Syria catalog. Contact us for full details, the current price, and in-store availability.',
      demo: 1,
    },
  ];
  const productIds: number[] = [];
  for (const pr of products) {
    productIds.push(
      ins(db, 'products', {
        ...pr,
        status: 'published',
        currency: 'SYP',
        low_stock_threshold: pr.low_stock_threshold ?? 5,
        backorders: 0,
        specs: '[]',
        colors: '[]',
        meta_title: null,
        meta_description: null,
      })
    );
  }

  // Opening stock movements (audit trail for inventory)
  for (let i = 0; i < products.length; i++) {
    ins(db, 'inventory_movements', {
      product_id: productIds[i],
      type: 'in',
      qty: products[i].stock_qty,
      reason: 'رصيد افتتاحي / Opening balance',
      ref: 'SEED',
      created_at: daysAgo(75, 9),
    });
  }

  /* -------------------------------- suppliers ------------------------------ */
  const sup1 = ins(db, 'suppliers', {
    name: 'مورّد إلكترونيات — نموذج 1',
    contact_person: 'أحمد',
    phone: '0900000001',
    notes: 'بيانات تجريبية — عدّلها من لوحة التحكم.',
  });
  const sup2 = ins(db, 'suppliers', {
    name: 'مورّد إكسسوارات — نموذج 2',
    contact_person: 'خالد',
    phone: '0900000002',
    notes: 'بيانات تجريبية — عدّلها من لوحة التحكم.',
  });
  void sup1;
  void sup2;

  /* -------------------------------- customers ------------------------------ */
  const customerSeed: Array<[string, string, string, string, string]> = [
    ['أحمد الحلبي', '0933111222', 'ahmad@example.com', 'حلب', 'active'],
    ['سارة منصور', '0933222333', 'sara@example.com', 'حلب', 'vip'],
    ['محمد العبدالله', '0933333444', '', 'إدلب', 'active'],
    ['ريم الشامي', '0933444555', 'reem@example.com', 'حلب', 'active'],
    ['عمر الخطيب', '0933555666', '', 'حماة', 'active'],
    ['لينا الحاج', '0933666777', 'lina@example.com', 'حلب', 'vip'],
    ['يوسف رحمون', '0933777888', '', 'حلب', 'active'],
    ['نور الدين السيد', '0933888999', 'noor@example.com', 'حمص', 'active'],
    ['مريم العلي', '0933999000', '', 'حلب', 'inactive'],
    ['كريم بو عيد', '0933000111', 'karim@example.com', 'اللاذقية', 'active'],
  ];
  const custIds = customerSeed.map(([name, phone, email, city, status], i) =>
    ins(db, 'customers', {
      name,
      phone,
      email: email || null,
      city,
      type: 'individual',
      status,
      source: ['website', 'whatsapp', 'instagram', 'direct'][i % 4],
      created_at: daysAgo(70 - i * 5, 11),
      updated_at: daysAgo(3, 12),
    })
  );

  /* --------------------------------- orders -------------------------------- */
  const statuses = [
    'new',
    'confirmed',
    'processing',
    'ready',
    'shipped',
    'delivered',
    'delivered',
    'delivered',
    'cancelled',
    'confirmed',
    'delivered',
    'processing',
    'new',
    'delivered',
  ];
  const orderNumbers: string[] = [];
  statuses.forEach((status, i) => {
    const created = daysAgo(64 - i * 4, 9 + (i % 8), (i * 7) % 60);
    const itemsCount = 1 + (i % 3);
    let subtotal = 0;
    const items: Array<{ product_id: number; name: string; sku: string; price: number; qty: number }> = [];
    for (let k = 0; k < itemsCount; k++) {
      const pi = (i + k) % productIds.length;
      const price = Number(products[pi].price);
      const qty = k === 0 ? 1 + (i % 2) : 1;
      subtotal += price * qty;
      items.push({
        product_id: productIds[pi],
        name: String(products[pi].name_ar),
        sku: String(products[pi].sku),
        price,
        qty,
      });
    }
    const deliveryFee = i % 3 === 0 ? 0 : 25_000;
    const total = subtotal + deliveryFee;
    const customerIdx = i % custIds.length;
    const number = `CCIT-O-${1041 + i}`;
    orderNumbers.push(number);
    const paymentMethod = i % 4 === 0 ? 'store' : 'cod';
    const paymentStatus =
      status === 'cancelled' ? 'unpaid' : status === 'delivered' ? 'paid' : i % 3 === 0 ? 'partial' : 'unpaid';
    const orderId = ins(db, 'orders', {
      number,
      customer_id: custIds[customerIdx],
      status,
      subtotal,
      delivery_fee: deliveryFee,
      total,
      delivery_method: i % 4 === 1 ? 'pickup' : 'delivery',
      city: customerSeed[customerIdx][3],
      address: i % 4 === 1 ? null : 'حلب — عنوان تجريبي',
      notes: i % 5 === 0 ? 'التسليم مساءً' : null,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      assigned_to: 3, // sales user
      source: ['website', 'whatsapp', 'instagram'][i % 3],
      whatsapp_confirmed: i % 2,
      confirmed_at: status === 'new' || status === 'cancelled' ? null : created,
      delivered_at: status === 'delivered' ? daysAgo(64 - i * 4 - 2, 14) : null,
      created_at: created,
      updated_at: daysAgo(Math.max(0, 64 - i * 4 - 1), 15),
    });
    for (const it of items) {
      ins(db, 'order_items', { order_id: orderId, ...it, variant_id: null });
    }
    if (paymentStatus === 'paid' || paymentStatus === 'partial') {
      ins(db, 'payments', {
        order_id: orderId,
        amount: paymentStatus === 'paid' ? total : Math.round(total / 2),
        method: paymentMethod,
        status: 'confirmed',
        reference: `PAY-${1041 + i}`,
        created_by: 3,
        created_at: created,
      });
    }
  });

  /* ---------------------------------- leads -------------------------------- */
  const leadSeed: Array<[string, string, string, string, string]> = [
    ['سامر درويش', '0944111222', 'whatsapp', 'new', 'هاتف ذكي'],
    ['هبة القاسم', '0944222333', 'instagram', 'contacted', 'سماعات'],
    ['طارق السليم', '0944333444', 'website', 'interested', 'ساعة ذكية'],
    ['دانا مرعي', '0944444555', 'facebook', 'recommended', 'شاحن سريع'],
    ['زياد النجم', '0944555666', 'direct', 'order_pending', 'هاتف ذكي'],
    ['رنا عبد الله', '0944666777', 'website', 'converted', 'بطارية متنقلة'],
    ['فارس الهدب', '0944777888', 'whatsapp', 'lost', 'هاتف ذكي'],
    ['مها الزهراء', '0944888999', 'instagram', 'new', 'إكسسوارات'],
    ['أنس الشهاب', '0944999000', 'campaign', 'contacted', 'أجهزة متنقلة'],
    ['غادة التلي', '0944000111', 'website', 'interested', 'هاتف ذكي'],
    ['بشار العز', '0944111000', 'whatsapp', 'converted', 'ساعة ذكية'],
    ['لمى الفارس', '0944222000', 'instagram', 'order_pending', 'سماعات'],
  ];
  leadSeed.forEach(([name, phone, source, status, interest], i) => {
    ins(db, 'leads', {
      name,
      phone,
      source,
      status,
      product_interest: interest,
      notes: status === 'lost' ? 'لم يُتمّ الطلب' : null,
      customer_id: status === 'converted' ? custIds[i % custIds.length] : null,
      assigned_to: [3, 3, 2, 3][i % 4],
      created_at: daysAgo(55 - i * 4, 10),
      updated_at: daysAgo(Math.max(0, 50 - i * 4), 13),
    });
  });

  /* -------------------------------- warranty ------------------------------- */
  const warrantySeed: Array<[number, string, string, string, string, string]> = [
    [0, 'هاتف ذكي — الطراز القياسي', 'CCIT-PHONE-01', '356789123456789', 'active', '120'],
    [2, 'سماعات لاسلكية', 'CCIT-AUD-01', '356789123456111', 'active', '90'],
    [4, 'ساعة ذكية', 'CCIT-WEB-01', '356789123456222', 'expired', '-30'],
    [6, 'شاحن سريع', 'CCIT-ACC-01', '356789123456333', 'pending', ''],
  ];
  const warrantyIds = warrantySeed.map(([ci, pname, model, serial, status, life], i) => {
    const purchase = new Date(Date.now() - (i * 40 + 20) * 86400000);
    const start = new Date(purchase);
    let expires: Date | null = null;
    if (life) {
      expires = new Date(purchase.getTime() + Number(life) * 86400000);
    }
    return ins(db, 'warranty_records', {
      number: `CCIT-W-${201 + i}`,
      customer_id: custIds[ci],
      product_name: pname,
      model,
      serial,
      purchase_date: purchase.toISOString().slice(0, 10),
      warranty_start: start.toISOString().slice(0, 10),
      warranty_expires: null, // set precisely by the UPDATE statements below
      status,
      notes: 'بيانات تجريبية للاختبار.',
      created_at: daysAgo(30 - i * 6, 12),
      updated_at: daysAgo(2, 12),
    });
  });
  // fix warranty_expires cleanly
  db.prepare(
    "UPDATE warranty_records SET warranty_expires = date(warranty_start, '+120 day') WHERE number = 'CCIT-W-201'"
  ).run();
  db.prepare(
    "UPDATE warranty_records SET warranty_expires = date(warranty_start, '+90 day') WHERE number = 'CCIT-W-202'"
  ).run();
  db.prepare(
    "UPDATE warranty_records SET warranty_expires = date(warranty_start, '-1 day') WHERE number = 'CCIT-W-203'"
  ).run();
  db.prepare("UPDATE warranty_records SET warranty_expires = NULL WHERE number = 'CCIT-W-204'").run();

  ins(db, 'warranty_claims', {
    number: 'CCIT-WC-301',
    warranty_id: warrantyIds[0],
    customer_id: custIds[0],
    description: 'الجهاز يحتاج إلى فحص — بيانات تجريبية.',
    status: 'in_progress',
    assigned_to: 5,
    service_actions: JSON.stringify([
      { at: daysAgo(2, 11), by: 'خدمة العملاء', note: 'استلام الجهاز وفتح بلاغ' },
    ]),
    created_at: daysAgo(3, 11),
    updated_at: daysAgo(1, 12),
  });
  ins(db, 'warranty_claims', {
    number: 'CCIT-WC-302',
    warranty_id: warrantyIds[1],
    customer_id: custIds[2],
    description: 'استفسار عن حالة الضمان — بيانات تجريبية.',
    status: 'open',
    assigned_to: null,
    service_actions: '[]',
    created_at: daysAgo(1, 15),
    updated_at: daysAgo(1, 15),
  });

  /* --------------------------------- tickets ------------------------------- */
  const ticketSeed: Array<[number, string, string, string, string, string]> = [
    [1, 'product_question', 'سؤال عن توفر الطراز', 'open', 'high', 'هل الطراز متوفّر حالياً في الفرع؟'],
    [3, 'warranty', 'طلب فتح بلاغ ضمان', 'in_progress', 'medium', 'الجهاز لا يعمل الشاحن بشكل طبيعي.'],
    [5, 'order', 'استفسار عن حالة الطلب', 'waiting', 'medium', 'متى يصل الطلب إلى حلب؟'],
    [7, 'technical', 'مشكلة في الإعداد الأولي', 'resolved', 'low', 'يحتاج شرح لإعداد الجهاز.'],
    [0, 'returns', 'طلب استبدال', 'open', 'urgent', 'أرغب باستبدال القطعة خلال مدة الاستبدال.'],
    [9, 'other', 'سؤال عام عن الخدمات', 'closed', 'low', 'هل تقدّمون خدمة تركيب الإكسسوارات؟'],
  ];
  ticketSeed.forEach(([ci, category, subject, status, priority, description], i) => {
    const tid = ins(db, 'tickets', {
      number: `CCIT-T-${501 + i}`,
      customer_id: custIds[ci],
      product_id: i % 2 === 0 ? productIds[i % productIds.length] : null,
      category,
      subject,
      description,
      priority,
      status,
      assigned_to: status === 'open' && i === 4 ? null : 5,
      resolution: status === 'resolved' || status === 'closed' ? 'تم حل البلاغ — بيانات تجريبية.' : null,
      created_at: daysAgo(20 - i * 3, 10),
      updated_at: daysAgo(Math.max(0, 18 - i * 3), 14),
    });
    ins(db, 'ticket_comments', {
      ticket_id: tid,
      author_name: customerSeed[ci][0],
      author_type: 'customer',
      body: description,
      created_at: daysAgo(20 - i * 3, 10),
    });
    if (status !== 'open') {
      ins(db, 'ticket_comments', {
        ticket_id: tid,
        author_name: 'خدمة العملاء',
        author_type: 'staff',
        body: 'تم استلام طلبكم وسنتواصل معكم قريباً — بيانات تجريبية.',
        created_at: daysAgo(Math.max(0, 19 - i * 3), 12),
      });
    }
  });

  /* ---------------------------------- tasks -------------------------------- */
  const taskSeed: Array<[string, string, string]> = [
    ['متابعة الطلب CCIT-O-1044 مع العميل', 'high', 'open'],
    ['تحديث أسعار الكتالوج', 'medium', 'open'],
    ['مراجعة مخزون الشواحن', 'low', 'open'],
    ['إغلاق بلاغ CCIT-T-504', 'medium', 'done'],
  ];
  taskSeed.forEach(([title, priority, status], i) => {
    ins(db, 'tasks', {
      title,
      priority,
      status,
      due_date: new Date(Date.now() + (i + 1) * 86400000).toISOString().slice(0, 10),
      assigned_to: [3, 4, 4, 5][i],
      created_by: 1,
      created_at: daysAgo(5 - i, 9),
      completed_at: status === 'done' ? daysAgo(1, 16) : null,
    });
  });

  /* ------------------------------- activities ------------------------------ */
  const actSeed: Array<[string, number, string, number]> = [
    ['order', 1, 'created', 3],
    ['order', 5, 'status_changed', 3],
    ['customer', 2, 'created', 3],
    ['lead', 5, 'converted', 3],
    ['warranty', 1, 'registered', 5],
    ['ticket', 3, 'status_changed', 5],
  ];
  actSeed.forEach(([et, eid, action, uid], i) => {
    ins(db, 'activities', {
      entity_type: et,
      entity_id: eid,
      action,
      user_id: uid,
      details: JSON.stringify({ note: 'seed' }),
      created_at: daysAgo(10 - i, 12),
    });
  });
}

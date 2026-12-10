import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './supabase.js';

// Shopping — Daraz-style shop (dropshipping)
// Trending upore, Top Sell, category, compact 3-column grid, Flash Sale countdown.
// Order: bKash/Nagad 01602315674-e Send Money -> Transaction ID diye order.
// Admin: sob order dekhe Confirm / Deliver / Cancel korte parbe.
const PAY_NUMBER = '01602315674';
const CATS = ['সব', 'Beauty', 'Smart Phone', 'Watch', 'Money Bag', 'Dress', 'Shirt', 'Women', 'Baby'];
const SHORTCUTS = [
  { icon: '🎁', label: 'ফ্রি গিফট', cat: 'সব' },
  { icon: '💰', label: 'লো প্রাইস', cat: 'সব' },
  { icon: '🚀', label: 'ফাস্ট ডেলিভারি', cat: 'সব' },
  { icon: '💄', label: 'Beauty', cat: 'Beauty' },
  { icon: '📱', label: 'Mobile', cat: 'Smart Phone' },
  { icon: '⌚', label: 'Watch', cat: 'Watch' },
  { icon: '👜', label: 'Bag', cat: 'Money Bag' },
  { icon: '👗', label: 'Dress', cat: 'Dress' },
  { icon: '👶', label: 'Baby', cat: 'Baby' },
];

const ORANGE = '#f85606';

export default function Shopping({ userRole }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('সব');
  const [tab, setTab] = useState('shop');
  const [selected, setSelected] = useState(null);
  const [qty, setQty] = useState(1);
  const [oName, setOName] = useState('');
  const [oPhone, setOPhone] = useState('');
  const [oAddress, setOAddress] = useState('');
  const [oPay, setOPay] = useState('bKash');
  const [oTxn, setOTxn] = useState('');
  const [oMsg, setOMsg] = useState('');
  const [oLoading, setOLoading] = useState(false);
  const [myOrders, setMyOrders] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [countdown, setCountdown] = useState('');
  const [flashIdx, setFlashIdx] = useState(0);

  async function loadProducts() {
    setLoading(true);
    const { data, error } = await supabase.rpc('get_shop_products');
    if (!error && data) setProducts(data);
    setLoading(false);
  }

  async function loadMyOrders() {
    const { data } = await supabase.rpc('get_my_shop_orders');
    if (data) setMyOrders(data);
  }

  async function loadAdminOrders() {
    if (userRole !== 'admin') return;
    const { data } = await supabase.rpc('get_shop_orders_admin');
    if (data) setAdminOrders(data);
  }

  useEffect(() => { loadProducts(); loadMyOrders(); }, []);
  useEffect(() => { if (tab === 'admin') loadAdminOrders(); }, [tab]);

  // Flash Sale countdown — ajker rat 12 ta porjonto
  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date();
      const end = new Date(now); end.setHours(24, 0, 0, 0);
      const s = Math.max(0, Math.floor((end - now) / 1000));
      const h = String(Math.floor(s / 3600)).padStart(2, '0');
      const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
      const ss = String(s % 60).padStart(2, '0');
      setCountdown(h + ' : ' + m + ' : ' + ss);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const flash = useMemo(() => products.filter((p) => p.is_flash), [products]);
  const trending = useMemo(() => products.filter((p) => p.is_trending), [products]);
  const topSell = useMemo(() => products.filter((p) => p.is_top_sell), [products]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) =>
      (cat === 'সব' || p.category === cat) &&
      (!q || p.name.toLowerCase().includes(q))
    );
  }, [products, cat, search]);

  // Flash Sale auto-scroll
  useEffect(() => {
    if (!flash.length) return;
    const id = setInterval(() => setFlashIdx((i) => (i + 1) % flash.length), 4000);
    return () => clearInterval(id);
  }, [flash.length]);

  function discount(p) {
    if (!p.old_price || p.old_price <= p.price) return 0;
    return Math.round((1 - p.price / p.old_price) * 100);
  }

  async function placeOrder() {
    if (!selected) return;
    if (!oName.trim() || !oPhone.trim() || !oAddress.trim()) { setOMsg('নাম, ফোন ও ঠিকানা দিন।'); return; }
    const isCOD = oPay === 'Cash on Delivery';
    if (!isCOD && !oTxn.trim()) { setOMsg('Transaction ID দিন (bKash/Nagad Send Money-র)।'); return; }
    setOLoading(true); setOMsg('');
    const { error } = await supabase.rpc('place_shop_order', {
      p_product_id: selected.id, p_qty: qty, p_name: oName.trim(), p_phone: oPhone.trim(),
      p_address: oAddress.trim(), p_payment_method: oPay, p_txn_id: isCOD ? 'COD' : oTxn.trim(),
    });
    setOLoading(false);
    if (error) { setOMsg('অর্ডার হয়নি: ' + error.message); return; }
    setOMsg('✅ অর্ডার হয়েছে! পেমেন্ট চেক করে ডেলিভারি দেওয়া হবে।');
    setSelected(null); setQty(1); setOTxn('');
    loadMyOrders();
    setTab('orders');
  }

  async function setStatus(orderId, status) {
    const { error } = await supabase.rpc('update_shop_order_status', { p_order_id: orderId, p_status: status });
    if (!error) loadAdminOrders();
  }

  const card = {
    background: '#fff', borderRadius: 10, padding: 6, border: '1px solid #f1f5f9',
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)', textAlign: 'center',
  };
  const imgStyle = { width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 8, background: '#f1f5f9' };
  const priceStyle = { color: ORANGE, fontWeight: 800, fontSize: 15, margin: '4px 0 0' };
  const orderBtn = {
    background: 'linear-gradient(90deg,#fbbf24,#f59e0b)', color: '#451a03', border: 'none',
    borderRadius: 6, padding: '5px 0', width: '100%', fontWeight: 800, fontSize: 13, marginTop: 5, cursor: 'pointer',
  };

  function productCard(p) {
    const d = discount(p);
    return (
      <div key={p.id} style={card}>
        <div style={{ position: 'relative' }}>
          <img src={p.image_url} alt={p.name} style={imgStyle} loading="lazy" />
          {d > 0 && (
            <span style={{ position: 'absolute', top: 0, left: 0, background: '#ef4444', color: '#fff', fontSize: 11, fontWeight: 800, padding: '2px 6px', borderRadius: '0 0 8px 0' }}>
              -{d}%
            </span>
          )}
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4, minHeight: 32, lineHeight: 1.25 }}>{p.name}</div>
        <div style={priceStyle}>৳{p.price.toLocaleString('en-IN')}</div>
        {p.old_price > p.price && (
          <div style={{ fontSize: 11, color: '#94a3b8', textDecoration: 'line-through' }}>৳{p.old_price.toLocaleString('en-IN')}</div>
        )}
        <button style={orderBtn} onClick={() => { setSelected(p); setQty(1); setOMsg(''); }}>অর্ডার করুন</button>
      </div>
    );
  }

  function payLabel(m) {
    return m === 'Cash on Delivery' ? 'ক্যাশ অন ডেলিভারি' : m;
  }

  function statusPill(s) {    const map = { pending: ['#fef3c7', '#92400e', '⏳ পেন্ডিং'], confirmed: ['#dbeafe', '#1e40af', '✅ কনফার্ম'], delivered: ['#dcfce7', '#166534', '📦 ডেলিভারড'], cancelled: ['#fee2e2', '#991b1b', '❌ বাতিল'] };
    const c = map[s] || map.pending;
    return <span style={{ background: c[0], color: c[1], fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>{c[2]}</span>;
  }

  const f = flash[flashIdx];

  return (
    <div style={{ padding: '0 2px' }}>
      {/* Search — Daraz style */}
      <div style={{ display: 'flex', gap: 6 }}>
        <input
          value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="পণ্য, ব্র্যান্ড, ক্যাটাগরি খুঁজুন"
          style={{ flex: 1, padding: '10px 12px', borderRadius: 8, border: '2px solid ' + ORANGE, fontSize: 14, outline: 'none' }}
        />
        <button onClick={() => setCat('সব')} style={{ background: ORANGE, color: '#fff', border: 'none', borderRadius: 8, padding: '0 18px', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>Search</button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
        <button onClick={() => setTab('shop')} style={{ flex: 1, padding: 8, borderRadius: 8, border: 'none', fontWeight: 800, cursor: 'pointer', background: tab === 'shop' ? ORANGE : '#e2e8f0', color: tab === 'shop' ? '#fff' : '#334155' }}>🛍️ দোকান</button>
        <button onClick={() => { setTab('orders'); loadMyOrders(); }} style={{ flex: 1, padding: 8, borderRadius: 8, border: 'none', fontWeight: 800, cursor: 'pointer', background: tab === 'orders' ? ORANGE : '#e2e8f0', color: tab === 'orders' ? '#fff' : '#334155' }}>📦 আমার অর্ডার</button>
        {userRole === 'admin' && (
          <button onClick={() => setTab('admin')} style={{ flex: 1, padding: 8, borderRadius: 8, border: 'none', fontWeight: 800, cursor: 'pointer', background: tab === 'admin' ? ORANGE : '#e2e8f0', color: tab === 'admin' ? '#fff' : '#334155' }}>🛡️ অর্ডার তালিকা</button>
        )}
      </div>

      {tab === 'shop' && (
        <>
          {/* Shortcut icons */}
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '12px 2px 4px' }}>
            {SHORTCUTS.map((s) => (
              <div key={s.label} onClick={() => setCat(s.cat)} style={{ minWidth: 62, textAlign: 'center', cursor: 'pointer' }}>
                <div style={{ fontSize: 26, background: '#fff', borderRadius: '50%', width: 52, height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', border: '1px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>{s.icon}</div>
                <div style={{ fontSize: 11, marginTop: 3, color: '#334155' }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Sale banner */}
          <div style={{ marginTop: 10, background: 'linear-gradient(90deg,#f97316,#ef4444,#f59e0b)', borderRadius: 12, padding: '14px 12px', color: '#fff', textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 900 }}>🎉 GRAND SALE</div>
            <div style={{ fontSize: 13 }}>সব পণ্যে ছাড়! এখনই অর্ডার করুন</div>
          </div>

          {/* Flash Sale */}
          {f && (
            <div style={{ marginTop: 12, background: '#fff', borderRadius: 12, padding: 10, border: '1px solid #fee2e2' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 900, fontSize: 17 }}>⚡ Flash Sale</span>
                <span style={{ fontWeight: 800, color: ORANGE, fontSize: 14 }}>{countdown}</span>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
                <img src={f.image_url} alt={f.name} style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 8 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{f.name}</div>
                  <div><span style={{ color: ORANGE, fontWeight: 900, fontSize: 18 }}>৳{f.price.toLocaleString('en-IN')}</span> <span style={{ color: '#94a3b8', textDecoration: 'line-through', fontSize: 13 }}>৳{f.old_price?.toLocaleString('en-IN')}</span></div>
                  <div style={{ background: '#fee2e2', borderRadius: 20, height: 16, marginTop: 6, overflow: 'hidden' }}>
                    <div style={{ width: Math.min(95, Math.round((f.sold / 600) * 100)) + '%', background: 'linear-gradient(90deg,#f97316,#ef4444)', height: '100%', borderRadius: 20 }} />
                  </div>
                  <div style={{ fontSize: 12, color: '#ef4444', fontWeight: 700, marginTop: 2 }}>🔥 {f.sold} Sold</div>
                </div>
              </div>
              <button style={{ ...orderBtn, fontSize: 14, padding: '8px 0' }} onClick={() => { setSelected(f); setQty(1); setOMsg(''); }}>এখনই কিনুন</button>
            </div>
          )}

          {/* Trending */}
          <h3 style={{ margin: '14px 0 6px', fontSize: 17 }}>🔥 ট্রেন্ডিং</h3>
          {loading ? <p>লোড হচ্ছে...</p> : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {trending.map(productCard)}
            </div>
          )}

          {/* Top Sell */}
          <h3 style={{ margin: '14px 0 6px', fontSize: 17 }}>🏆 টপ সেল</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {topSell.map(productCard)}
          </div>

          {/* Categories */}
          <h3 style={{ margin: '14px 0 6px', fontSize: 17 }}>📂 ক্যাটাগরি</h3>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {CATS.map((c) => (
              <button key={c} onClick={() => setCat(c)} style={{ padding: '6px 12px', borderRadius: 20, border: 'none', fontWeight: 700, cursor: 'pointer', background: cat === c ? ORANGE : '#e2e8f0', color: cat === c ? '#fff' : '#334155' }}>{c}</button>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 8 }}>
            {filtered.map(productCard)}
          </div>
          {!loading && filtered.length === 0 && <p style={{ textAlign: 'center', color: '#64748b' }}>কোনো পণ্য পাওয়া যায়নি।</p>}
        </>
      )}

      {tab === 'orders' && (
        <div style={{ marginTop: 12 }}>
          {myOrders.length === 0 && <p style={{ textAlign: 'center', color: '#64748b' }}>এখনো কোনো অর্ডার নেই।</p>}
          {myOrders.map((o) => (
            <div key={o.id} style={{ background: '#fff', borderRadius: 10, padding: 10, marginBottom: 8, border: '1px solid #f1f5f9', display: 'flex', gap: 10 }}>
              <img src={o.image_url} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700 }}>{o.product_name} × {o.qty}</div>
                <div style={{ color: ORANGE, fontWeight: 800 }}>৳{o.total.toLocaleString('en-IN')} • {payLabel(o.payment_method)}</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>{new Date(o.created_at).toLocaleString('bn-BD')}</div>
                <div style={{ marginTop: 4 }}>{statusPill(o.status)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'admin' && userRole === 'admin' && (
        <div style={{ marginTop: 12 }}>
          {adminOrders.length === 0 && <p style={{ textAlign: 'center', color: '#64748b' }}>কোনো অর্ডার নেই।</p>}
          {adminOrders.map((o) => (
            <div key={o.id} style={{ background: '#fff', borderRadius: 10, padding: 10, marginBottom: 8, border: '1px solid #f1f5f9' }}>
              <div style={{ fontWeight: 700 }}>{o.product_name} × {o.qty} — ৳{o.total.toLocaleString('en-IN')}</div>
              <div style={{ fontSize: 13 }}>{o.name} • {o.phone}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>{o.address}</div>
              <div style={{ fontSize: 13 }}>{payLabel(o.payment_method)} • Txn: {o.txn_id || '-'} • {o.user_email || ''}</div>
              <div style={{ marginTop: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
                {statusPill(o.status)}
                {o.status === 'pending' && <button onClick={() => setStatus(o.id, 'confirmed')} style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm</button>}
                {o.status === 'confirmed' && <button onClick={() => setStatus(o.id, 'delivered')} style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Deliver</button>}
                {(o.status === 'pending' || o.status === 'confirmed') && <button onClick={() => setStatus(o.id, 'cancelled')} style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order modal */}
      {selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 16, width: '100%', maxWidth: 380, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <img src={selected.image_url} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8 }} />
              <div>
                <div style={{ fontWeight: 800 }}>{selected.name}</div>
                <div style={{ color: ORANGE, fontWeight: 900, fontSize: 18 }}>৳{selected.price.toLocaleString('en-IN')}</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                  <button onClick={() => setQty(Math.max(1, qty - 1))} style={{ width: 28, height: 28, borderRadius: 6, border: '1px solid #cbd5e1', fontWeight: 800, cursor: 'pointer' }}>−</button>
                  <b>{qty}</b>
                  <button onClick={() => setQty(Math.min(10, qty + 1))} style={{ width: 28, height: 28, borderRadius: 6, border: '1px solid #cbd5e1', fontWeight: 800, cursor: 'pointer' }}>+</button>
                  <span>মোট: <b style={{ color: ORANGE }}>৳{(selected.price * qty).toLocaleString('en-IN')}</b></span>
                </div>
              </div>
            </div>
            {oPay === 'Cash on Delivery' ? (
              <p style={{ background: '#dcfce7', padding: 8, borderRadius: 8, fontSize: 13, margin: '12px 0' }}>
                📦 পণ্য হাতে পেয়ে নগদ টাকা দিবেন। আগে কোনো টাকা দিতে হবে না।
              </p>
            ) : (
              <p style={{ background: '#fef3c7', padding: 8, borderRadius: 8, fontSize: 13, margin: '12px 0' }}>
                📱 <b>{PAY_NUMBER}</b> নম্বরে {oPay} Send Money করুন, তারপর Transaction ID দিন।
              </p>
            )}
            <input value={oName} onChange={(e) => setOName(e.target.value)} placeholder="আপনার নাম" style={{ width: '100%', padding: 10, marginBottom: 8, borderRadius: 8, border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
            <input value={oPhone} onChange={(e) => setOPhone(e.target.value)} placeholder="ফোন নম্বর" style={{ width: '100%', padding: 10, marginBottom: 8, borderRadius: 8, border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
            <input value={oAddress} onChange={(e) => setOAddress(e.target.value)} placeholder="ঠিকানা (বাসা, রোড, থানা, জেলা)" style={{ width: '100%', padding: 10, marginBottom: 8, borderRadius: 8, border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              {['bKash', 'Nagad', 'Cash on Delivery'].map((m) => (
                <button key={m} onClick={() => setOPay(m)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', fontWeight: 800, fontSize: m === 'Cash on Delivery' ? 11 : 14, cursor: 'pointer', background: oPay === m ? (m === 'bKash' ? '#db2777' : m === 'Nagad' ? '#f97316' : '#16a34a') : '#e2e8f0', color: oPay === m ? '#fff' : '#334155' }}>{m === 'Cash on Delivery' ? 'ক্যাশ অন ডেলিভারি' : m}</button>
              ))}
            </div>
            {oPay !== 'Cash on Delivery' && (
              <input value={oTxn} onChange={(e) => setOTxn(e.target.value)} placeholder="Transaction ID" style={{ width: '100%', padding: 10, marginBottom: 8, borderRadius: 8, border: '1px solid #cbd5e1', boxSizing: 'border-box' }} />
            )}
            {oMsg && <p style={{ color: oMsg.startsWith('✅') ? '#16a34a' : '#dc2626', fontWeight: 700 }}>{oMsg}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setSelected(null)} style={{ flex: 1, padding: 11, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', fontWeight: 800, cursor: 'pointer' }}>বাতিল</button>
              <button onClick={placeOrder} disabled={oLoading} style={{ flex: 2, padding: 11, borderRadius: 8, border: 'none', background: ORANGE, color: '#fff', fontWeight: 800, cursor: 'pointer' }}>{oLoading ? 'অপেক্ষা...' : 'অর্ডার করুন'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

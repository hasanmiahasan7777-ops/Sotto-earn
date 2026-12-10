import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './supabase.js';

// Shopping — Daraz-style shop (dropshipping)
// Trending upore, Top Sell, category, compact 3-column grid, Flash Sale countdown.
// Order: bKash/Nagad 01602315674-e Send Money -> Transaction ID diye order.
// Admin: sob order dekhe Confirm / Deliver / Cancel korte parbe.
// Admin Product Manage: upore "➕ প্রোডাক্ট" tab — notun product add, edit, delete, stock update.
// Product Details: card-e tap korle details khulbe — colour, size, stock, video, description.
const PAY_NUMBER = '01602315674';
const CATS = ['সব', 'বিউটি', 'কসমেটিকস', 'স্মার্টফোন', 'ঘড়ি', 'ব্যাগ', 'ড্রেস', 'শার্ট', 'মহিলা', 'বেবি', 'বাচ্চাদের ড্রেস', 'কেবল', 'ইয়ারবাডস', 'ব্যাক কভার', 'সাউন্ড সিস্টেম', 'গ্রোসারি', 'বেল্ট', 'বেবি গাড়ি', 'রিমোট গাড়ি', 'বেবি বিউটি'];
const SHORTCUTS = [
  { icon: '🎁', label: 'ফ্রি গিফট', cat: 'সব' },
  { icon: '💰', label: 'লো প্রাইস', cat: 'সব' },
  { icon: '🚀', label: 'ফাস্ট ডেলিভারি', cat: 'সব' },
  { icon: '💄', label: 'বিউটি', cat: 'বিউটি' },
  { icon: '📱', label: 'মোবাইল', cat: 'স্মার্টফোন' },
  { icon: '⌚', label: 'ঘড়ি', cat: 'ঘড়ি' },
  { icon: '👜', label: 'ব্যাগ', cat: 'ব্যাগ' },
  { icon: '👗', label: 'ড্রেস', cat: 'ড্রেস' },
  { icon: '👶', label: 'বেবি', cat: 'বেবি' },
  { icon: '🎧', label: 'ইয়ারবাডস', cat: 'ইয়ারবাডস' },
  { icon: '🔌', label: 'কেবল', cat: 'কেবল' },
  { icon: '🔊', label: 'সাউন্ড', cat: 'সাউন্ড সিস্টেম' },
  { icon: '🛒', label: 'গ্রোসারি', cat: 'গ্রোসারি' },
  { icon: '🧒', label: 'বাচ্চা', cat: 'বাচ্চাদের ড্রেস' },
];

const ORANGE = '#f85606';

export default function Shopping({ userRole }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('সব');
  const [tab, setTab] = useState('shop');
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [selColor, setSelColor] = useState('');
  const [selSize, setSelSize] = useState('');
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

  // ---- Admin product manage ----
  const [adminProducts, setAdminProducts] = useState([]);
  const [fId, setFId] = useState(null);
  const [fName, setFName] = useState('');
  const [fCat, setFCat] = useState('ড্রেস');
  const [fPrice, setFPrice] = useState('');
  const [fOld, setFOld] = useState('');
  const [fImg, setFImg] = useState('');
  const [fVideo, setFVideo] = useState('');
  const [fDesc, setFDesc] = useState('');
  const [fSpecs, setFSpecs] = useState('');
  const [fColors, setFColors] = useState('');
  const [fSizes, setFSizes] = useState('');
  const [fStock, setFStock] = useState('100');
  const [fTrend, setFTrend] = useState(false);
  const [fTop, setFTop] = useState(false);
  const [fFlash, setFFlash] = useState(false);
  const [fActive, setFActive] = useState(true);
  const [fMsg, setFMsg] = useState('');
  const [fLoading, setFLoading] = useState(false);
  const [fGallery, setFGallery] = useState([]);
  const [gIdx, setGIdx] = useState(0);
  const [upMain, setUpMain] = useState(false);
  const [upGal, setUpGal] = useState(false);
  const [upVideo, setUpVideo] = useState(false);
  const formRef = useRef(null);

  // ---- Reviews ----
  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [myRating, setMyRating] = useState(5);
  const [myReview, setMyReview] = useState('');
  const [revMsg, setRevMsg] = useState('');
  const [revLoading, setRevLoading] = useState(false);
  const [ratings, setRatings] = useState({});
  const [revImages, setRevImages] = useState([]);
  const [upRev, setUpRev] = useState(false);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [detailTab, setDetailTab] = useState('overview');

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

  async function loadAdminProducts() {
    if (userRole !== 'admin') return;
    const { data } = await supabase.rpc('get_shop_products_admin');
    if (data) setAdminProducts(data);
  }

  // ---- Reviews ----
  function stars(n) {
    const full = Math.max(0, Math.min(5, Math.round(n || 0)));
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  }

  async function loadRatings() {
    const { data } = await supabase.rpc('get_shop_ratings');
    if (data) {
      const m = {};
      data.forEach((r) => { m[r.product_id] = r; });
      setRatings(m);
    }
  }

  async function loadReviews(pid) {
    const { data } = await supabase.rpc('get_shop_reviews', { p_product_id: pid });
    if (data) {
      setReviews(data);
      setReviewCount(data.length);
      setAvgRating(data.length ? data.reduce((s, r) => s + r.rating, 0) / data.length : 0);
    }
  }

  function openDetail(p) {
    setDetail(p); setGIdx(0); setSelColor(''); setSelSize('');
    setMyRating(5); setMyReview(''); setRevMsg(''); setRevImages([]);
    setShowAllPhotos(false); setDetailTab('overview');
    loadReviews(p.id);
  }

  // ---- Specs: "Storage: 64 GB, RAM: 4 GB" -> [{label, value}] ----
  function parseSpecs(s) {
    if (!s) return [];
    return s.split(',').map((part) => {
      const i = part.indexOf(':');
      if (i < 0) return { label: part.trim(), value: '' };
      return { label: part.slice(0, i).trim(), value: part.slice(i + 1).trim() };
    }).filter((sp) => sp.label);
  }

  async function submitReview() {
    if (!detail) return;
    if (!myRating) { setRevMsg('স্টার দিন (১-৫)।'); return; }
    setRevLoading(true); setRevMsg('');
    const { error } = await supabase.rpc('add_shop_review', {
      p_product_id: detail.id, p_rating: myRating, p_review: myReview.trim() || null,
      p_image_urls: revImages,
    });
    setRevLoading(false);
    if (error) { setRevMsg('হয়নি: ' + error.message); return; }
    setRevMsg('✅ ধন্যবাদ! রিভিউ দেওয়া হয়েছে.');
    setMyReview(''); setRevImages([]);
    loadReviews(detail.id); loadRatings();
  }

  async function onReviewPhotos(e) {
    const files = Array.from(e.target.files || []).slice(0, 3 - revImages.length);
    if (!files.length) return;
    setUpRev(true); setRevMsg('');
    try {
      const urls = [];
      for (const file of files) urls.push(await uploadImage(file, 'review-images'));
      setRevImages([...revImages, ...urls]);
    } catch (err) {
      setRevMsg('ছবি আপলোড হয়নি: ' + err.message);
    }
    setUpRev(false);
    e.target.value = '';
  }

  useEffect(() => { loadProducts(); loadMyOrders(); loadRatings(); }, []);
  useEffect(() => { if (tab === 'admin') loadAdminOrders(); }, [tab]);
  useEffect(() => { if (tab === 'manage') loadAdminProducts(); }, [tab]);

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
  // ---- Search: Bangla name/category + English word aliases ----
  // (user types "phone" / "watch" in English, products are in Bangla)
  const SEARCH_ALIAS = {
    'phone': 'স্মার্টফোন', 'smartphone': 'স্মার্টফোন', 'smart phone': 'স্মার্টফোন', 'mobile': 'স্মার্টফোন',
    'earbuds': 'ইয়ারবাডস', 'earphone': 'ইয়ারবাডস', 'airpods': 'ইয়ারবাডস', 'airpod': 'ইয়ারবাডস',
    'watch': 'ঘড়ি', 'shoe': 'জুতা', 'shoes': 'জুতা', 'sneaker': 'স্নিকার্স',
    'dress': 'ড্রেস', 'shirt': 'শার্ট', 'tshirt': 'শার্ট', 't-shirt': 'শার্ট',
    'bag': 'ব্যাগ', 'handbag': 'হ্যান্ডব্যাগ', 'purse': 'পার্স',
    'beauty': 'বিউটি', 'cosmetic': 'কসমেটিকস', 'lipstick': 'লিপস্টিক', 'perfume': 'পারফিউম',
    'cream': 'ক্রিম', 'cable': 'কেবল', 'charger': 'কেবল', 'cover': 'কভার',
    'speaker': 'স্পিকার', 'sound': 'সাউন্ড', 'headphone': 'হেডফোন',
    'grocery': 'গ্রোসারি', 'rice': 'চাল', 'belt': 'বেল্ট',
    'baby': 'বেবি', 'kid': 'বাচ্চা', 'kids': 'বাচ্চা', 'car': 'গাড়ি',
    'saree': 'শাড়ি', 'sari': 'শাড়ি', 'hijab': 'হিজাব', 'kurti': 'কুর্তি',
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const aliasKey = q ? Object.keys(SEARCH_ALIAS).find((k) => q.includes(k)) : null;
    const qBn = aliasKey ? SEARCH_ALIAS[aliasKey] : '';
    return products.filter((p) => {
      if (cat !== 'সব' && p.category !== cat) return false;
      if (!q) return true;
      const name = (p.name || '').toLowerCase();
      const category = (p.category || '').toLowerCase();
      return name.includes(q) || category.includes(q) ||
        (qBn && (p.name.includes(qBn) || (p.category || '').includes(qBn)));
    });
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

  function openOrder(p) {
    setSelected(p); setQty(1); setOMsg(''); setSelColor(''); setSelSize('');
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
      p_color: selColor || null, p_size: selSize || null,
    });
    setOLoading(false);
    if (error) { setOMsg('অর্ডার হয়নি: ' + error.message); return; }
    setOMsg('✅ অর্ডার হয়েছে! পেমেন্ট চেক করে ডেলিভারি দেওয়া হবে।');
    setSelected(null); setQty(1); setOTxn(''); setSelColor(''); setSelSize('');
    loadMyOrders();
    setTab('orders');
  }

  async function setStatus(orderId, status) {
    const { error } = await supabase.rpc('update_shop_order_status', { p_order_id: orderId, p_status: status });
    if (!error) loadAdminOrders();
  }

  // ---- Admin product manage ----
  function splitList(s) {
    return s.split(',').map((x) => x.trim()).filter(Boolean);
  }

  function resetForm() {
    setFId(null); setFName(''); setFCat('ড্রেস'); setFPrice(''); setFOld('');
    setFImg(''); setFVideo(''); setFDesc(''); setFSpecs(''); setFColors(''); setFSizes('');
    setFStock('100'); setFTrend(false); setFTop(false); setFFlash(false); setFActive(true);
    setFGallery([]);
  }

  function editProduct(p) {
    setFId(p.id); setFName(p.name); setFCat(p.category);
    setFPrice(String(p.price)); setFOld(p.old_price ? String(p.old_price) : '');
    setFImg(p.image_url || ''); setFVideo(p.video_url || ''); setFDesc(p.description || '');
    setFSpecs(p.specs || '');
    setFColors((p.colors || []).join(', ')); setFSizes((p.sizes || []).join(', '));
    setFGallery(p.gallery_urls || []);
    setFStock(String(p.stock ?? 100));
    setFTrend(!!p.is_trending); setFTop(!!p.is_top_sell); setFFlash(!!p.is_flash);
    setFActive(p.active !== false);
    setFMsg('✏️ ' + p.name + ' এডিট করছেন — উপরে ফর্মে change করুন।');
    setTimeout(() => {
      if (formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 50);
  }

  async function saveProduct() {
    if (!fName.trim()) { setFMsg('পণ্যের নাম দিন।'); return; }
    const price = parseInt(fPrice, 10);
    if (!price || price <= 0) { setFMsg('সঠিক দাম দিন।'); return; }
    setFLoading(true); setFMsg('');
    const args = {
      p_name: fName.trim(), p_category: fCat, p_price: price,
      p_old_price: parseInt(fOld, 10) || null,
      p_image_url: fImg.trim() || null, p_video_url: fVideo.trim() || null,
      p_description: fDesc.trim() || null, p_gallery_urls: fGallery,
      p_specs: fSpecs.trim() || null,
      p_colors: splitList(fColors), p_sizes: splitList(fSizes),
      p_stock: parseInt(fStock, 10) || 0,
      p_is_trending: fTrend, p_is_top_sell: fTop, p_is_flash: fFlash,
    };
    let error;
    if (fId) {
      ({ error } = await supabase.rpc('update_shop_product', { p_id: fId, ...args, p_active: fActive }));
    } else {
      ({ error } = await supabase.rpc('add_shop_product', args));
    }
    setFLoading(false);
    if (error) { setFMsg('হয়নি: ' + error.message); return; }
    setFMsg(fId ? '✅ আপডেট হয়েছে!' : '✅ প্রোডাক্ট যোগ হয়েছে!');
    resetForm(); loadProducts(); loadAdminProducts();
  }

  async function updateProductFull(p, patch) {
    const { error } = await supabase.rpc('update_shop_product', {
      p_id: p.id, p_name: p.name, p_category: p.category, p_price: p.price,
      p_old_price: p.old_price, p_image_url: p.image_url,
      p_video_url: p.video_url || null, p_description: p.description || null,
      p_gallery_urls: p.gallery_urls || [],
      p_specs: p.specs || null,
      p_colors: p.colors || [], p_sizes: p.sizes || [],
      p_stock: patch.stock !== undefined ? patch.stock : (p.stock ?? 0),
      p_is_trending: !!p.is_trending, p_is_top_sell: !!p.is_top_sell, p_is_flash: !!p.is_flash,
      p_active: patch.active !== undefined ? patch.active : (p.active !== false),
    });
    if (!error) { loadProducts(); loadAdminProducts(); }
  }

  async function deleteProduct(p) {
    const { error } = await supabase.rpc('delete_shop_product', { p_id: p.id });
    if (!error) { loadProducts(); loadAdminProducts(); }
  }

  function bumpStock(p, d) {
    updateProductFull(p, { stock: Math.max(0, (p.stock || 0) + d) });
  }

  // ---- Photo upload (Supabase Storage) ----
  async function uploadImage(file, bucket) {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    const { error } = await supabase.storage.from(bucket).upload(path, file);
    if (error) throw error;
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }

  async function onMainPhoto(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUpMain(true); setFMsg('');
    try {
      const url = await uploadImage(file, 'product-images');
      setFImg(url); setFMsg('✅ ছবি আপলোড হয়েছে!');
    } catch (err) {
      setFMsg('ছবি আপলোড হয়নি: ' + err.message);
    }
    setUpMain(false);
    e.target.value = '';
  }

  async function onGalleryPhotos(e) {
    const files = Array.from(e.target.files || []).slice(0, 4 - fGallery.length);
    if (!files.length) return;
    setUpGal(true); setFMsg('');
    try {
      const urls = [];
      for (const file of files) urls.push(await uploadImage(file, 'product-images'));
      setFGallery([...fGallery, ...urls]);
      setFMsg('✅ ' + urls.length + 'টি ছবি আপলোড হয়েছে!');
    } catch (err) {
      setFMsg('ছবি আপলোড হয়নি: ' + err.message);
    }
    setUpGal(false);
    e.target.value = '';
  }

  async function onVideoUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUpVideo(true); setFMsg('');
    try {
      const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
      const path = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      const { error } = await supabase.storage.from('product-videos').upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from('product-videos').getPublicUrl(path);
      setFVideo(data.publicUrl); setFMsg('✅ ভিডিও আপলোড হয়েছে!');
    } catch (err) {
      setFMsg('ভিডিও আপলোড হয়নি: ' + err.message);
    }
    setUpVideo(false);
    e.target.value = '';
  }

  function videoEmbed(url) {
    if (!url) return null;
    const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/);
    if (m) return 'https://www.youtube.com/embed/' + m[1];
    return null;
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
  const inputStyle = {
    width: '100%', padding: 10, marginBottom: 8, borderRadius: 8,
    border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: 14,
  };
  const chip = (on) => ({
    padding: '6px 12px', borderRadius: 20, border: '1px solid ' + (on ? ORANGE : '#cbd5e1'),
    background: on ? '#fff7ed' : '#fff', color: on ? ORANGE : '#334155',
    fontWeight: 700, cursor: 'pointer',
  });

  function productCard(p) {
    const d = discount(p);
    return (
      <div key={p.id} style={card}>
        <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => openDetail(p)}>
          <img src={p.image_url} alt={p.name} style={imgStyle} loading="lazy" />
          {d > 0 && (
            <span style={{ position: 'absolute', top: 0, left: 0, background: '#ef4444', color: '#fff', fontSize: 11, fontWeight: 800, padding: '2px 6px', borderRadius: '0 0 8px 0' }}>
              -{d}%
            </span>
          )}
          {p.video_url && (
            <span style={{ position: 'absolute', bottom: 6, right: 6, background: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: 11, fontWeight: 800, padding: '2px 7px', borderRadius: 20 }}>▶ ভিডিও</span>
          )}
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4, minHeight: 32, lineHeight: 1.25, cursor: 'pointer' }} onClick={() => openDetail(p)}>{p.name}</div>
        <div style={priceStyle}>৳{p.price.toLocaleString('en-IN')}</div>
        {ratings[p.id] && ratings[p.id].review_count > 0 && (
          <div style={{ fontSize: 11, color: '#f59e0b', fontWeight: 700 }}>★ {Number(ratings[p.id].avg_rating).toFixed(1)} ({ratings[p.id].review_count} রিভিউ)</div>
        )}
        {p.old_price > p.price && (
          <div style={{ fontSize: 11, color: '#94a3b8', textDecoration: 'line-through' }}>৳{p.old_price.toLocaleString('en-IN')}</div>
        )}
        <button style={orderBtn} onClick={() => openOrder(p)}>অর্ডার করুন</button>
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
  const detailImgs = detail ? [detail.image_url, ...(detail.gallery_urls || [])].filter(Boolean) : [];
  const detailCur = detailImgs[Math.min(gIdx, Math.max(0, detailImgs.length - 1))] || (detail && detail.image_url);
  const similar = detail ? products.filter((p) => p.category === detail.category && p.id !== detail.id).slice(0, 4) : [];
  const tabBtn = (active) => ({
    flex: 1, padding: '8px 2px', borderRadius: 8, border: 'none', fontWeight: 800,
    fontSize: 12, cursor: 'pointer', background: active ? ORANGE : '#e2e8f0',
    color: active ? '#fff' : '#334155',
  });

  return (
    <div style={{ padding: '0 2px' }}>
      {/* Search — Daraz style */}
      <div style={{ display: 'flex', gap: 6 }}>
        <input
          value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="পণ্য, ব্র্যান্ড, ক্যাটাগরি খুঁজুন"
          style={{ flex: 1, padding: '10px 12px', borderRadius: 8, border: '2px solid ' + ORANGE, fontSize: 14, outline: 'none' }}
        />
        <button onClick={() => setCat('সব')} style={{ background: ORANGE, color: '#fff', border: 'none', borderRadius: 8, padding: '0 18px', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>খুঁজুন</button>
      </div>

      {/* Sob category — search bar er niche */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
        {CATS.map((c) => (
          <button key={c} onClick={() => { setCat(c); setTab('shop'); }} style={{ padding: '6px 12px', borderRadius: 20, border: 'none', fontWeight: 700, cursor: 'pointer', background: cat === c && tab === 'shop' ? ORANGE : '#e2e8f0', color: cat === c && tab === 'shop' ? '#fff' : '#334155' }}>{c}</button>
        ))}
      </div>

      {/* Tabs — upore, admin-er jonno Product Add tab */}
      <div style={{ display: 'flex', gap: 4, marginTop: 10 }}>
        <button onClick={() => setTab('shop')} style={tabBtn(tab === 'shop')}>🛍️ দোকান</button>
        <button onClick={() => { setTab('orders'); loadMyOrders(); }} style={tabBtn(tab === 'orders')}>📦 আমার অর্ডার</button>
        {userRole === 'admin' && (
          <button onClick={() => setTab('admin')} style={tabBtn(tab === 'admin')}>🛡️ অর্ডার তালিকা</button>
        )}
        {userRole === 'admin' && (
          <button onClick={() => setTab('manage')} style={tabBtn(tab === 'manage')}>➕ প্রোডাক্ট</button>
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
            <div style={{ fontSize: 22, fontWeight: 900 }}>🎉 গ্র্যান্ড সেল</div>
            <div style={{ fontSize: 13 }}>সব পণ্যে ছাড়! এখনই অর্ডার করুন</div>
          </div>

          {/* Flash Sale */}
          {f && (
            <div style={{ marginTop: 12, background: '#fff', borderRadius: 12, padding: 10, border: '1px solid #fee2e2' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 900, fontSize: 17 }}>⚡ ফ্ল্যাশ সেল</span>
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
                  <div style={{ fontSize: 12, color: '#ef4444', fontWeight: 700, marginTop: 2 }}>🔥 {f.sold}টি বিক্রি হয়েছে</div>
                </div>
              </div>
              <button style={{ ...orderBtn, fontSize: 14, padding: '8px 0' }} onClick={() => openOrder(f)}>এখনই কিনুন</button>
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
                {(o.color || o.size) && <div style={{ fontSize: 12, color: '#64748b' }}>{o.color || ''}{o.color && o.size ? ' / ' : ''}{o.size || ''}</div>}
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
              {(o.color || o.size) && <div style={{ fontSize: 13 }}>🎨 {o.color || ''}{o.color && o.size ? ' / ' : ''}{o.size || ''}</div>}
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

      {/* Admin — Product Add / Edit / Delete / Stock */}
      {tab === 'manage' && userRole === 'admin' && (
        <div style={{ marginTop: 12 }}>
          <div ref={formRef} style={{ background: '#fff', borderRadius: 12, padding: 12, border: '1px solid #f1f5f9' }}>
            <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 8 }}>{fId ? '✏️ প্রোডাক্ট এডিট করুন' : '➕ নতুন প্রোডাক্ট যোগ করুন'}</div>
            <input value={fName} onChange={(e) => setFName(e.target.value)} placeholder="পণ্যের নাম *" style={inputStyle} />
            <div style={{ display: 'flex', gap: 6 }}>
              <select value={fCat} onChange={(e) => setFCat(e.target.value)} style={{ ...inputStyle, flex: 1 }}>
                {CATS.filter((c) => c !== 'সব').map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input value={fStock} onChange={(e) => setFStock(e.target.value)} placeholder="স্টক" type="number" style={{ ...inputStyle, flex: 1 }} />
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={fPrice} onChange={(e) => setFPrice(e.target.value)} placeholder="দাম (৳) *" type="number" style={{ ...inputStyle, flex: 1 }} />
              <input value={fOld} onChange={(e) => setFOld(e.target.value)} placeholder="আগের দাম (৳)" type="number" style={{ ...inputStyle, flex: 1 }} />
            </div>
            <input value={fImg} onChange={(e) => setFImg(e.target.value)} placeholder="ছবির লিংক (image URL)" style={inputStyle} />
            <div style={{ display: 'flex', gap: 6, marginBottom: 8, alignItems: 'center' }}>
              <label style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px dashed #cbd5e1', textAlign: 'center', fontWeight: 700, cursor: 'pointer', background: '#f8fafc' }}>
                📷 {upMain ? 'আপলোড হচ্ছে...' : 'মূল ছবি আপলোড করুন (ফোন থেকে)'}
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={onMainPhoto} />
              </label>
              {fImg && <img src={fImg} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8 }} />}
            </div>
            <div style={{ marginBottom: 8 }}>
              <label style={{ display: 'block', padding: 10, borderRadius: 8, border: '1px dashed #cbd5e1', textAlign: 'center', fontWeight: 700, cursor: 'pointer', background: '#f8fafc' }}>
                📷 আরও ছবি যোগ করুন (৩-৪ টা)
                <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={onGalleryPhotos} />
              </label>
              {upGal && <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0' }}>আপলোড হচ্ছে...</p>}
              {fGallery.length > 0 && (
                <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  {fGallery.map((u, i) => (
                    <div key={i} style={{ position: 'relative' }}>
                      <img src={u} alt="" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8 }} />
                      <button onClick={() => setFGallery(fGallery.filter((_, j) => j !== i))} style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: '50%', border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, cursor: 'pointer', fontSize: 11 }}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <input value={fVideo} onChange={(e) => setFVideo(e.target.value)} placeholder="ভিডিও লিংক (YouTube / mp4 URL)" style={inputStyle} />
            <div style={{ display: 'flex', gap: 6, marginBottom: 8, alignItems: 'center' }}>
              <label style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px dashed #cbd5e1', textAlign: 'center', fontWeight: 700, cursor: 'pointer', background: '#f8fafc' }}>
                🎥 {upVideo ? 'আপলোড হচ্ছে...' : 'ভিডিও আপলোড করুন (ফোন থেকে)'}
                <input type="file" accept="video/*" style={{ display: 'none' }} onChange={onVideoUpload} />
              </label>
            </div>
            {fVideo && !videoEmbed(fVideo) && (
              <video src={fVideo} controls style={{ width: '100%', borderRadius: 10, marginBottom: 8, maxHeight: 200 }} />
            )}
            <textarea value={fDesc} onChange={(e) => setFDesc(e.target.value)} placeholder="পণ্যের বিবরণ (details)" rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
            <textarea value={fSpecs} onChange={(e) => setFSpecs(e.target.value)} placeholder="স্পেসিফিকেশন — যেমন: Storage: 64 GB, RAM: 4 GB, Battery: 5000 mAh" rows={2} style={{ ...inputStyle, resize: 'vertical' }} />
            <div style={{ fontSize: 11, color: '#64748b', margin: '-4px 0 8px' }}>কমা দিয়ে আলাদা করুন — প্রতিটা এভাবে লিখুন: নাম: মান</div>
            <input value={fColors} onChange={(e) => setFColors(e.target.value)} placeholder="কালার — কমা দিয়ে লিখুন (লাল, নীল, কালো)" style={inputStyle} />
            <input value={fSizes} onChange={(e) => setFSizes(e.target.value)} placeholder="সাইজ — কমা দিয়ে লিখুন (S, M, L, XL)" style={inputStyle} />
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 8, fontSize: 14 }}>
              <label><input type="checkbox" checked={fTrend} onChange={(e) => setFTrend(e.target.checked)} /> 🔥 ট্রেন্ডিং</label>
              <label><input type="checkbox" checked={fTop} onChange={(e) => setFTop(e.target.checked)} /> 🏆 টপ সেল</label>
              <label><input type="checkbox" checked={fFlash} onChange={(e) => setFFlash(e.target.checked)} /> ⚡ ফ্ল্যাশ সেল</label>
              {fId && <label><input type="checkbox" checked={fActive} onChange={(e) => setFActive(e.target.checked)} /> ✅ চালু আছে</label>}
            </div>
            {fMsg && <p style={{ color: fMsg.startsWith('✅') ? '#16a34a' : '#dc2626', fontWeight: 700 }}>{fMsg}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              {fId && <button onClick={resetForm} style={{ flex: 1, padding: 11, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', fontWeight: 800, cursor: 'pointer' }}>বাতিল</button>}
              <button onClick={saveProduct} disabled={fLoading} style={{ flex: 2, padding: 11, borderRadius: 8, border: 'none', background: ORANGE, color: '#fff', fontWeight: 800, cursor: 'pointer' }}>{fLoading ? 'অপেক্ষা...' : fId ? 'আপডেট করুন' : 'প্রোডাক্ট যোগ করুন'}</button>
            </div>
          </div>

          <h3 style={{ margin: '14px 0 6px', fontSize: 16 }}>📦 সব প্রোডাক্ট ({adminProducts.length})</h3>
          {adminProducts.map((p) => (
            <div key={p.id} style={{ background: '#fff', borderRadius: 10, padding: 10, marginBottom: 8, border: '1px solid #f1f5f9', display: 'flex', gap: 10 }}>
              <img src={p.image_url} alt="" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700 }}>{p.name} {p.active === false && <span style={{ color: '#dc2626', fontSize: 12 }}>(বন্ধ)</span>}</div>
                <div style={{ fontSize: 13, color: ORANGE, fontWeight: 800 }}>৳{p.price.toLocaleString('en-IN')} • {p.category}</div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4, fontSize: 13 }}>
                  <span>স্টক: <b>{p.stock ?? 0}</b></span>
                  <button onClick={() => bumpStock(p, -1)} style={{ width: 26, height: 26, borderRadius: 6, border: '1px solid #cbd5e1', fontWeight: 800, cursor: 'pointer' }}>−</button>
                  <button onClick={() => bumpStock(p, 1)} style={{ width: 26, height: 26, borderRadius: 6, border: '1px solid #cbd5e1', fontWeight: 800, cursor: 'pointer' }}>+</button>
                  <button onClick={() => bumpStock(p, 10)} style={{ padding: '3px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontWeight: 700, cursor: 'pointer' }}>+10</button>
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  <button onClick={() => editProduct(p)} style={{ padding: '5px 12px', borderRadius: 6, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>✏️ এডিট</button>
                  {p.active !== false ? (
                    <button onClick={() => deleteProduct(p)} style={{ padding: '5px 12px', borderRadius: 6, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>🗑️ ডিলিট</button>
                  ) : (
                    <button onClick={() => updateProductFull(p, { active: true })} style={{ padding: '5px 12px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>✅ চালু করুন</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Product Details modal — colour, size, stock, video */}
      {detail && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 16, width: '100%', maxWidth: 380, maxHeight: '90vh', overflowY: 'auto' }}>
            <img src={detailCur} alt="" style={{ width: '100%', borderRadius: 10, objectFit: 'cover', maxHeight: 260 }} />
            {detailImgs.length > 1 && (
              <>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  {detailImgs.map((u, i) => (
                    <img key={i} src={u} alt="" onClick={() => setGIdx(i)} style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8, cursor: 'pointer', border: i === Math.min(gIdx, detailImgs.length - 1) ? '2px solid ' + ORANGE : '1px solid #e2e8f0' }} />
                  ))}
                </div>
                <button onClick={() => setShowAllPhotos(!showAllPhotos)} style={{ marginTop: 8, padding: '8px 14px', borderRadius: 20, border: '1px solid ' + ORANGE, background: '#fff', color: ORANGE, fontWeight: 800, cursor: 'pointer' }}>🖼️ {showAllPhotos ? 'ছবি লুকান' : 'সব ছবি দেখুন (' + detailImgs.length + ')'}</button>
                {showAllPhotos && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, marginTop: 8 }}>
                    {detailImgs.map((u, i) => (
                      <img key={i} src={u} alt="" onClick={() => { setGIdx(i); setShowAllPhotos(false); }} style={{ width: '100%', borderRadius: 8, cursor: 'pointer', objectFit: 'cover', maxHeight: 160 }} />
                    ))}
                  </div>
                )}
              </>
            )}
            {detail.video_url && videoEmbed(detail.video_url) && (
              <iframe src={videoEmbed(detail.video_url)} title="product video" allowFullScreen style={{ width: '100%', height: 200, border: 'none', borderRadius: 10, marginTop: 8 }} />
            )}
            {detail.video_url && !videoEmbed(detail.video_url) && (
              <video src={detail.video_url} controls style={{ width: '100%', borderRadius: 10, marginTop: 8, maxHeight: 260 }} />
            )}
            <div style={{ fontWeight: 900, fontSize: 18, marginTop: 8 }}>{detail.name}</div>
            <div style={{ marginTop: 2 }}>
              <span style={{ color: ORANGE, fontWeight: 900, fontSize: 20 }}>৳{detail.price.toLocaleString('en-IN')}</span>
              {detail.old_price > detail.price && <span style={{ color: '#94a3b8', textDecoration: 'line-through', marginLeft: 8 }}>৳{detail.old_price.toLocaleString('en-IN')}</span>}
              {detail.old_price > detail.price && <span style={{ background: '#fee2e2', color: '#dc2626', fontWeight: 800, fontSize: 12, borderRadius: 6, padding: '2px 6px', marginLeft: 8 }}>-{Math.round((1 - detail.price / detail.old_price) * 100)}%</span>}
            </div>
            {reviewCount > 0 && <div style={{ fontSize: 13, marginTop: 2 }}>{stars(avgRating)} <b>{avgRating.toFixed(1)}</b> ({reviewCount}টি রিভিউ)</div>}
            <div style={{ fontSize: 13, marginTop: 4, color: (detail.stock ?? 0) > 0 ? '#16a34a' : '#dc2626', fontWeight: 700 }}>
              {(detail.stock ?? 0) > 0 ? '✅ স্টকে আছে (' + detail.stock + 'টি)' : '❌ স্টক শেষ'}
            </div>
            {/* Daraz-style tabs: বিবরণ / স্পেসিফিকেশন / রিভিউ / আরও পণ্য */}
            <div style={{ display: 'flex', marginTop: 12, borderBottom: '2px solid #f1f5f9' }}>
              {[['overview', 'বিবরণ'], ['details', 'স্পেসিফিকেশন'], ['reviews', 'রিভিউ' + (reviewCount > 0 ? ' (' + reviewCount + ')' : '')], ['similar', 'আরও পণ্য']].map(([k, label]) => (
                <button key={k} onClick={() => setDetailTab(k)} style={{ flex: 1, padding: '9px 2px', border: 'none', background: 'none', fontWeight: 800, fontSize: 13, cursor: 'pointer', color: detailTab === k ? ORANGE : '#64748b', borderBottom: detailTab === k ? '2px solid ' + ORANGE : '2px solid transparent', marginBottom: -2 }}>{label}</button>
              ))}
            </div>
            {detailTab === 'overview' && (<>
              {detail.description && (<>
                <div style={{ fontWeight: 800, fontSize: 14, marginTop: 10 }}>✨ পণ্যের বৈশিষ্ট্য</div>
                {detail.description.split(/[।,]/).map((s) => s.trim()).filter(Boolean).slice(0, 6).map((s, i) => (
                  <div key={i} style={{ fontSize: 13, color: '#334155', marginTop: 4 }}>• {s}</div>
                ))}
              </>)}
              {(detail.colors || []).length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 4 }}>🎨 কালার:</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {detail.colors.map((c) => (
                      <button key={c} onClick={() => setSelColor(c)} style={chip(selColor === c)}>{c}</button>
                    ))}
                  </div>
                </div>
              )}
              {(detail.sizes || []).length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 4 }}>📏 সাইজ:</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {detail.sizes.map((s) => (
                      <button key={s} onClick={() => setSelSize(s)} style={chip(selSize === s)}>{s}</button>
                    ))}
                  </div>
                </div>
              )}
              <div style={{ marginTop: 12, borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
                <div style={{ fontSize: 13, color: '#334155', marginBottom: 6 }}>🚚 <b>ডেলিভারি:</b> সারাদেশে হোম ডেলিভারি</div>
                <div style={{ fontSize: 13, color: '#334155', marginBottom: 6 }}>🔄 <b>সার্ভিস:</b> পণ্যে সমস্যা থাকলে জানান — সমাধান করা হবে</div>
                <div style={{ fontSize: 13, color: '#334155' }}>💬 <b>সাহায্য:</b> অর্ডার নিয়ে কোনো প্রশ্ন থাকলে মেসেজ করুন</div>
              </div>
            </>)}
            {detailTab === 'details' && (<>
              {parseSpecs(detail.specs).length > 0 ? (
                <div style={{ marginTop: 12, background: '#fff', borderRadius: 12, border: '1px solid #f1f5f9', overflow: 'hidden' }}>
                  <div style={{ fontWeight: 900, fontSize: 16, color: '#7c2d12', padding: '10px 12px', borderBottom: '1px dashed #e2e8f0', background: '#fff7ed' }}>📋 মূল স্পেসিফিকেশন</div>
                  {parseSpecs(detail.specs).map((sp, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '9px 12px', borderBottom: i === parseSpecs(detail.specs).length - 1 ? 'none' : '1px solid #f1f5f9', background: i % 2 ? '#fafafa' : '#fff' }}>
                      <span style={{ color: '#64748b', fontSize: 13 }}>{sp.label}</span>
                      <span style={{ fontWeight: 700, fontSize: 13, textAlign: 'right', color: '#1e293b' }}>{sp.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: 13, color: '#64748b', marginTop: 10 }}>এই পণ্যের স্পেসিফিকেশন এখনো দেওয়া হয়নি।</p>
              )}
            </>)}
            {detailTab === 'similar' && (<>
              <div style={{ fontWeight: 800, fontSize: 14, marginTop: 10 }}>🛍️ আপনিও পছন্দ করতে পারেন</div>
              {similar.length === 0 ? (
                <p style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>এই ক্যাটাগরিতে আর কোনো পণ্য নাই।</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginTop: 8 }}>
                  {similar.map((p) => (
                    <div key={p.id} onClick={() => openDetail(p)} style={{ border: '1px solid #f1f5f9', borderRadius: 10, overflow: 'hidden', cursor: 'pointer' }}>
                      <img src={p.image_url} alt="" style={{ width: '100%', height: 120, objectFit: 'cover' }} />
                      <div style={{ padding: 8 }}>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{p.name}</div>
                        <div style={{ color: ORANGE, fontWeight: 900, marginTop: 2 }}>৳{p.price.toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>)}
            {detailTab === 'reviews' && (<>
            {/* Reviews — star + comment */}
            <div style={{ marginTop: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 14 }}>
                ⭐ রিভিউ {reviewCount > 0 ? '(' + reviewCount + 'টি) — ' + stars(avgRating) + ' ' + avgRating.toFixed(1) : '(এখনো কেউ দেয়নি)'}
              </div>
              {reviews.length === 0 && <p style={{ fontSize: 13, color: '#64748b', margin: '6px 0' }}>এখনো কোনো রিভিউ নেই — আপনিই প্রথম রিভিউ দিন!</p>}
              {reviews.map((r) => (
                <div key={r.id} style={{ borderTop: '1px solid #f1f5f9', paddingTop: 6, marginTop: 6 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{r.reviewer_name} <span style={{ color: '#f59e0b' }}>{stars(r.rating)}</span></div>
                  {r.review && <div style={{ fontSize: 13, color: '#334155' }}>{r.review}</div>}
                  {(r.image_urls || []).length > 0 && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      {r.image_urls.map((u, i) => (
                        <a key={i} href={u} target="_blank" rel="noreferrer">
                          <img src={u} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} />
                        </a>
                      ))}
                    </div>
                  )}
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>{new Date(r.created_at).toLocaleDateString('bn-BD')}</div>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 2, marginTop: 8 }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => setMyRating(s)} style={{ fontSize: 28, background: 'none', border: 'none', cursor: 'pointer', color: s <= myRating ? '#f59e0b' : '#cbd5e1', padding: 0 }}>★</button>
                ))}
              </div>
              <textarea value={myReview} onChange={(e) => setMyReview(e.target.value)} placeholder="আপনার মতামত লিখুন (ইচ্ছা হলে)" rows={2} style={{ ...inputStyle, resize: 'vertical' }} />
              <div style={{ marginBottom: 8 }}>
                <label style={{ display: 'block', padding: 9, borderRadius: 8, border: '1px dashed #cbd5e1', textAlign: 'center', fontWeight: 700, cursor: 'pointer', background: '#f8fafc', fontSize: 13 }}>
                  📷 {upRev ? 'আপলোড হচ্ছে...' : 'ছবি যোগ করুন (সর্বোচ্চ ৩ টা)'}
                  <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={onReviewPhotos} />
                </label>
                {revImages.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                    {revImages.map((u, i) => (
                      <div key={i} style={{ position: 'relative' }}>
                        <img src={u} alt="" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8 }} />
                        <button onClick={() => setRevImages(revImages.filter((_, j) => j !== i))} style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: '50%', border: 'none', background: '#ef4444', color: '#fff', fontWeight: 800, cursor: 'pointer', fontSize: 11 }}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {revMsg && <p style={{ color: revMsg.startsWith('✅') ? '#16a34a' : '#dc2626', fontWeight: 700, fontSize: 13, margin: '4px 0' }}>{revMsg}</p>}
              <button onClick={submitReview} disabled={revLoading} style={{ width: '100%', padding: 10, borderRadius: 8, border: 'none', background: ORANGE, color: '#fff', fontWeight: 800, cursor: 'pointer' }}>{revLoading ? 'অপেক্ষা...' : 'রিভিউ দিন'}</button>
            </div>
            </>)}
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button onClick={() => setDetail(null)} style={{ flex: 1, padding: 11, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', fontWeight: 800, cursor: 'pointer' }}>বন্ধ করুন</button>
              <button onClick={() => { const p = detail; setDetail(null); openOrder(p); }} style={{ flex: 2, padding: 11, borderRadius: 8, border: 'none', background: ORANGE, color: '#fff', fontWeight: 800, cursor: 'pointer' }}>🛒 এখনই কিনুন</button>
            </div>
          </div>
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
                {(selColor || selSize) && <div style={{ fontSize: 13, color: '#64748b' }}>{selColor || ''}{selColor && selSize ? ' / ' : ''}{selSize || ''}</div>}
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

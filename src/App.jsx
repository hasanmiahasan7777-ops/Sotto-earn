import React, { useEffect, useState, useRef, useId } from 'react';
import { supabase } from './supabase.js';




import Shopping from './Shopping.jsx';
import MoreGames from './MoreGames.jsx';

// ===== Image auto-compress before upload (storage bachate, quality valo rekhe) =====
async function compressImage(file, maxDim = 1600, quality = 0.82) {
  try {
    if (!file || !file.type || !file.type.startsWith('image/')) return file;
    if (file.type === 'image/gif') return file;
    if (file.size < 300 * 1024) return file;
    const url = URL.createObjectURL(file);
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    URL.revokeObjectURL(url);
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob || blob.size >= file.size) return file;
    const name = (file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], name, { type: 'image/jpeg' });
  } catch (e) { return file; }
}

async function getDeviceFingerprintHash() {
  // Stable device signals (2026-12-25 anti-fraud): same phone in another
  // browser gives the same hash. No random localStorage id anymore.
  let glRenderer = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    if (gl && ext) glRenderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '';
  } catch (e) {}
  const signals = [
    screen.width, screen.height, screen.colorDepth,
    window.devicePixelRatio || 1,
    navigator.hardwareConcurrency || 0,
    navigator.maxTouchPoints || 0,
    navigator.platform || '',
    Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    glRenderer
  ].join('|');
  const bytes = new TextEncoder().encode(signals);
  const hash = await crypto.subtle.digest('SHA-256', bytes);

  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
// ===== Bangla/English toggle (2026-12-17) =====
// Default Bangla. English mode e DOM text-node dictionary diye translate hoy,
// Bangla mode e original text ferot ashe. Choice localStorage e save thake.
const BN_EN = {
  "এখন Live-এ আছে!": "is Live now!",
  "দেখতে এখানে চাপ দাও": "Tap here to watch",
  "এখন কেউ Live-এ নাই": "Nobody is live right now",
  "Comment লেখো...": "Write a comment...",
  "Live যাও": "Go Live",
  "Live দেখো": "Watch Live",
  "Live বন্ধ করো": "End Live",
  "বের হও": "Leave",
  "Live যাওয়া শুধু invite পাওয়া user-দের জন্য": "Going live is invite-only",
  "Live Invite দাও": "Give Live Invite",
  "User-এর email": "User's email",
  "Invite দাও": "Invite",
  "Access সরাও": "Remove Access",
  "Camera চালু হচ্ছে...": "Starting camera...",
  "Camera/Mic permission দাও": "Allow camera/mic permission",
  "বন্ধুদের সাথে live voice আড্ডা": "Live voice chat with friends",
  "জন আছে": "people here",
  "Room-এ Join করো": "Join the Room",
  "যোগ দিচ্ছি...": "Joining...",
  "Mic permission দাও, না হলে শুধু শুনতে পারবে": "Allow mic permission, or you can only listen",
  "সমস্যা হয়েছে, আবার চেষ্টা করো": "Something went wrong, try again",
  "বলছে": "Speaking",
  "শুনছে": "Listening",
  "(তুমি)": "(You)",
  "বেশি টাকার লোভ দেখানো সাইটগুলো ভুয়া — ওরা পে করে না!": "Sites promising big money are fake — they never pay!",
  "বিশ্বাসের সাইট": "is a trusted site",
  "আয় কম, কিন্তু সত্যি আয় — প্রতিটা পেমেন্ট আসল।": "Earnings are small, but real — every payment is genuine.",
  "পরিমাণ:": "Amount:",
  "মাধ্যম:": "Method:",
  "নম্বর": "Number",
  "Request দিয়েছো:": "Requested:",
  "Request ID:": "Request ID:",
  "আরো গেম দেখাও": "Show more games",
  "টি বাকি": " left",
  "দেখাও": "Show",
  "জানা নাই (আগের user)": "Unknown (old user)",
  "কমেন্ট": "Comment",
  "শেয়ার": "Share",
  "রিপোস্ট": "Repost",
  "গিফট": "Gift",
  "টা": "",
  "জন": "people",
  "জানা নাই (user আবার ঢুকলে আসবে)": "Unknown (will appear when the user returns)",
  "জানা নাই": "Unknown",
  "নাম নাই": "No name",
  "Analysis — কিভাবে কয়েন আয় করলো": "Analysis — how they earned coins",
  "কিভাবে কয়েন আয় করলো": "how they earned coins",
  "এখন কি করতেছে:": "Doing now:",
  "এখন Active আছে": "Active now",
  "শেষ ছিল:": "Last on:",
  "পেজে আছে": "page",
  "হোমে আছে": "On Home",
  "feed দেখতেছে": "watching the feed",
  "টাস্ক পেজে আছে": "On Tasks page",
  "গেম খেলতেছে": "Playing games",
  "ওয়ালেটে আছে": "In Wallet",
  "প্রোফাইলে আছে": "On Profile",
  "উইথড্রয়ালে আছে": "On Withdraw page",
  "ডিপোজিটে আছে": "On Deposit page",
  "মেসেজে আছে": "In Messages",
  "Live দেখতেছে": "Watching Live",
  "বোনাস পেজে আছে": "On Bonus page",
  "শপিংয়ে আছে": "Shopping",
  "list দেখতেছে": "viewing the list",
  "দেখতেছে": "watching",
  "এখন Offline": "Offline now",
  "সব সময় — কিভাবে কত": "All time — how much from where",
  "টা (Pending": " (Pending",
  "বার — ৳": " times — ৳",
  "বার)": " times)",
  "জন (Verified": " people (Verified",
  "খেলুন": "Play",
  "সব": "All",
  "টি প্রিমিয়াম Game!": " Premium Games!",
  "টি Game": " Games",
  "খুঁজুন...": "Search...",
  "খেললে": "play =",
  "প্রিমিয়াম": "Premium",
  "কোথা থেকে এসেছে:": "Came from:",
  "Balance 0 করো": "Make Balance 0",
  "কয়েন ফেরত দাও": "Give Coins Back",
  "কয়েন যোগ করো": "Add Coins",
  "সেকেন্ড...": "seconds...",
  "Admin বানাও": "Make Admin",
  "Admin সরাও": "Remove Admin",
  "Approve হয়নি।": "Not approved.",
  "Close হয়নি:": "Close failed:",
  "Group সম্পর্কে কিছু লেখো (ঐচ্ছিক)": "Write about the group (optional)",
  "Group হয়নি:": "Group failed:",
  "Message যায়নি": "Message not sent",
  "Message লিখো": "Write a message",
  "Message লেখো...": "Write a message...",
  "Minimum ৳২০ তুলতে পারবে": "Minimum withdrawal ৳20",
  "Priority support — সবার আগে রিপ্লাই": "Priority support — first reply",
  "Reject হয়নি।": "Not rejected.",
  "SottoEarn ব্যবহারের নিয়ম ও গোপনীয়তা নীতি।": "SottoEarn terms and privacy policy.",
  "Title লিখো": "Write a title",
  "Transaction ID দাও।": "Give the Transaction ID.",
  "তৈরি হচ্ছে...": "Creating...",
  "Group তৈরি করো": "Create Group",
  "✅ অর্জিত": "✅ Earned",
  "— শেষ:": "— Last:",
  "members · দেখো": "members · View",
  "📌 কারণ:": "📌 Reason:",
  "এই পোস্টটা মুছে ফেলবে?": "Delete this post?",
  "এই সপ্তাহে এখনো কেউ referral করেনি, প্রথম হও!": "No referrals this week yet, be first!",
  "কাজ approve হয়েছে! ✅": "Work approved! ✅",
  "কাজ reject হয়েছে।": "Work rejected.",
  "কেন রিপোর্ট করছো? (কারণ লিখো, খালি রাখলেও হবে)": "Why are you reporting? (optional reason)",
  "ক্যাপশন লিখো...": "Write a caption...",
  "ঘণ্টা বাকি": "hours left",
  "জমা দেওয়া যায়নি।": "Could not submit.",
  "জমা হয়নি": "Not submitted",
  "জমা হয়েছে —": "Submitted —",
  "তোমাকে একটি message পাঠিয়েছে": "sent you a message",
  "তোমার Referral Code": "Your Referral Code",
  "তোমার পছন্দের group এ join করে সবাই মিলে message করো।": "Join groups you like and message together.",
  "নতুন পোস্ট": "New Post",
  "নেওয়া হচ্ছে...": "Taking...",
  "পোস্ট এডিট": "Edit Post",
  "পোস্ট তৈরি করো": "Create Post",
  "পোস্ট থেকে আয়": "Post Income",
  "পোস্ট মুছো": "Delete Post",
  "প্রতি Verified Referral": "Per Verified Referral",
  "বাদ দাও": "Cancel",
  "বুধ": "Wed",
  "বৃহঃ": "Thu",
  "ভুল:": "Error:",
  "মঙ্গল": "Tue",
  "মেয়াদ শেষ": "Expired",
  "যেমন:": "e.g.:",
  "যেমন: নতুন Task এসেছে 🎉": "e.g.: New Task is here 🎉",
  "রবি": "Sun",
  "শনি": "Sat",
  "শব্দ চালু করো": "Turn on sound",
  "শুক্র": "Fri",
  "সবচেয়ে বড় লেভেল": "Highest level",
  "সাধারণ প্রশ্নের উত্তর এখানে পাবে।": "Find answers to common questions here.",
  "সাম্প্রতিক user": "Recent users",
  "সোম": "Mon",
  "স্থায়ী": "Permanent",
  "হয়েছে": "done",
  "১. অ্যাকাউন্ট": "1. Account",
  "৫. লেভেল ও ব্যাজ": "5. Levels and Badges",
  "৬. গোপনীয়তা": "6. Privacy",
  "৮. পরিবর্তন": "8. Changes",
  "○ এখনো apply করোনি। নিচের criteria পূরণ করে Apply করো।": "○ You have not applied yet. Complete the criteria below and Apply.",
  "● এখন Active আছে": "● Active now",
  "✅ Approve (টাকা পাঠানো হয়েছে)": "✅ Approve (money sent)",
  "✅ Unlimit করো": "✅ Remove Limit",
  "✅ জমা হয়েছে": "✅ Submitted",
  "✅ তোমার problem fix হয়েছে। Chat close করা হলো। ধন্যবাদ!": "✅ Your problem is fixed. Chat closed. Thank you!",
  "✅ সফল! ৳": "✅ Success! ৳",
  "✏️ ক্যাপশন আপডেট হয়েছে!": "✏️ Caption updated!",
  "✔️ Verified ব্যাজ কিভাবে পাবো?": "✔️ How do I get the Verified badge?",
  "❌ Deposit Reject হয়েছে": "❌ Deposit Rejected",
  "❌ Withdrawal Reject হয়েছে": "❌ Withdrawal Rejected",
  "❌ কাজ Reject হয়েছে": "❌ Work Rejected",
  "🌍 কোথা থেকে user আসছে": "🌍 Where users come from",
  "🎉 Group তৈরি হয়েছে!": "🎉 Group created!",
  "🎵 গান খুঁজছি...": "🎵 Searching songs...",
  "👥 রেফার করলে কত পাবো?": "👥 How much for referring?",
  "💡 গান চালু করে অন্য পেজে গেলেও নিচের player এ বাজতে থাকবে।": "💡 Music keeps playing in the bottom player on other pages.",
  "💬 নতুন Chat": "💬 New Chat",
  "💬 নতুন Message": "💬 New Message",
  "💬 সমস্যা হলে কোথায় বলবো?": "💬 Where do I report a problem?",
  "💰 Deposit Approve হয়েছে!": "💰 Deposit Approved!",
  "💸 Payment পাঠানো হয়েছে!": "💸 Payment Sent!",
  "💸 Withdrawal Approve হয়েছে!": "💸 Withdrawal Approved!",
  "💸 লিমিট থাকা অবস্থায় Withdraw করা যাবে না।": "💸 Cannot withdraw while limited.",
  "📜 আগের Chat History": "📜 Previous Chat History",
  "📝 পোস্ট থেকে": "📝 From posts",
  "📢 সব User-কে Announcement": "📢 Announcement to All Users",
  "🔍 খুঁজো": "🔍 Search",
  "🔒 একটা Transaction ID একবারই ব্যবহার করা যাবে।": "🔒 A Transaction ID can be used only once.",
  "🔗 Group link copy হয়েছে!": "🔗 Group link copied!",
  "🕒 সাম্প্রতিক Approved Deposit": "🕒 Recent Approved Deposits",
  "🕒 সাম্প্রতিক লেনদেন (২০ টা)": "🕒 Recent Transactions (20)",
  "🚫 Limit করো": "🚫 Apply Limit",
  "🚫 তোমার অ্যাকাউন্ট Limited": "🚫 Your account is Limited",
  "🪙 এখন Balance": "🪙 Current Balance",
  "○ Monetization এখনো ON হয়নি। Monetization পেজে গিয়ে Apply করো।": "○ Monetization is not ON yet. Go to the Monetization page and Apply.",
  "⏳ Monetization apply করা আছে, Admin approval এর অপেক্ষা করো।": "⏳ Monetization applied, waiting for Admin approval.",
  "⏳ Apply করা আছে, Admin approval এর অপেক্ষা করো।": "⏳ Applied, waiting for Admin approval.",
  "তোমার সব পোস্টে Monetization ON আছে। কোনো সমস্যা নেই, কোনো ইস্যু নেই। ✅": "Monetization is ON for all your posts. No problem, no issue. ✅",
  '১টি সেটআপ (৳১৫০)': '1 Setup (৳150)',
  '১১৫ ডায়মন্ড (৳৮৫)': '115 Diamonds (৳85)',
  '৬০ UC (৳১৩০)': '60 UC (৳130)',
  '৮৬ ডায়মন্ড (৳১৭৫)': '86 Diamonds (৳175)',
  '৮০ Robux (৳১৫০)': '80 Robux (৳150)',
  '৫৫০ কয়েন (৳৫৮০)': '550 Coins (৳580)',
  '১০০০ ভিউ': '1000 Views',
  '১ লাইক': '1 Like',
  '১ কমেন্ট': '1 Comment',
  '১ শেয়ার': '1 Share',
  '১ ফলো': '1 Follow',
  '১ সাবস্ক্রাইব': '1 Subscribe',
  '১ মিনিট': '1 Minute',
  'সার্ভিস Order': 'Service Order',
  'কয়েন দিয়ে সার্ভিস অর্ডার করো!': 'Order services with coins!',
  'SottoEarn App Install করো': 'Install SottoEarn App',
  'Home স্ক্রিন থেকে সরাসরি খুলো': 'Open directly from home screen',
  'ইনস্টল': 'Install',
  'মনিটাইজেশন চালু': 'Monetization ON',
  'ট্রেন্ডিং': 'Trending',
  'মানুষ এখন গেম খেলে সব থেকে বেশি কয়েন আয় করছে!': 'People are now earning the most coins by playing games!',
  '১ মিনিট গেম খেললেই ১ কয়েন': 'Play games for 1 minute, get 1 coin',
  '১০০টি নতুন গেম এসেছে, এখনই খেলুন!': '100 new games are here, play now!',
  'পেমেন্ট সফল হলে এখানে লাইভ দেখাবে': 'Successful payments will show here live',
  'টাকা তুললেই সবার আগে এখানে নাম উঠবে': 'Withdraw money and your name appears here first',
  'গেম খেলে, টাস্ক করে কয়েন আয় করুন': 'Earn coins by playing games and doing tasks',
  'কিভাবে ইনকাম করবেন:': 'How to earn:',
  'গেম খেলুন — ১ মিনিটে ১ কয়েন': 'Play games — 1 coin per minute',
  'টাস্ক করুন — কাজ শেষে কয়েন': 'Do tasks — coins when done',
  'ভিডিও অ্যাড দেখুন — প্রতি অ্যাডে ১ কয়েন': 'Watch video ads — 1 coin per ad',
  '⚠️ অ্যাড খোলেনি, তাই কয়েন দেওয়া হয়নি। ব্রাউজারে popup allow করে আবার চেষ্টা করো।': '⚠️ The ad did not open, so no coin was given. Allow popups in your browser and try again.',
  '⚠️ অ্যাড পেজে থাকোনি, তাই কয়েন দেওয়া হয়নি। অ্যাড খুললে ওই পেজে অন্তত ১০ সেকেন্ড থেকে তারপর ফিরে আসো।': '⚠️ You did not stay on the ad page, so no coin was given. When the ad opens, stay on that page for at least 10 seconds, then come back.',
  '⚠️ অ্যাড আসেনি, তাই কয়েন দেওয়া হয়নি। একটু পরে আবার চেষ্টা করো।': '⚠️ The ad did not load, so no coin was given. Try again in a little while.',
  'প্রতিদিন ডেইলি বোনাস নিন': 'Claim your daily bonus every day',
  'লাকি স্পিন ঘুরান — ফ্রি স্পিনে কয়েন জিতুন': 'Spin the Lucky Spin — win coins free',
  'বন্ধুকে রেফার করুন — বোনাস পান': 'Refer friends — get a bonus',
  '১০ কয়েন = ১ টাকা, বিকাশ/নগদে তুলুন': '10 coins = 1 taka, withdraw via bKash/Nagad',
  'একজন ইউজার': 'A user',
  'কয়েন পেলেন': 'coins',
  'গেম খেলে': 'playing games got',
  'ডেইলি বোনাসে': 'from daily bonus got',
  'টাস্ক করে': 'doing a task got',
  'রেফার বোনাসে': 'from referral bonus got',
  'রেফার করে': 'by referring got',
  'ভিডিও অ্যাড দেখে': 'watching a video ad got',
  'লাকি স্পিনে': 'on Lucky Spin got',
  'ইনকাম করে': 'earned',
  'পেমেন্ট সফল': 'Payment successful',
  'আবার স্বাগতম!': 'Welcome back!',
  'মেনু খুলুন': 'Open menu',
  'সার্ভিস কিনুন': 'Buy Services',
  'স্পিন ও জিতুন': 'Spin & Win',
  'দৈনিক বোনাস': 'Daily Bonus',
  'রেফার ও আয় করুন': 'Refer & Earn',
  'লাইভ সাপোর্ট': 'Live Support',
  'টপ আর্নার': 'Top Earners',
  'টপ গিফটার': 'Top Gifter',
  'গিফট': 'Gift',
  'গিফট পাঠাও': 'Send Gift',
  'গিফট পাঠানো হয়েছে! কমেন্টেও দেখাবে।': 'Gift sent! It will show in comments too.',
  'সবচেয়ে বেশি গিফট দেওয়া ইউজারদের ranking। পোস্টে গিফট দিয়ে টপে ওঠো!': 'Ranking of users who sent the most gifts. Send gifts on posts to reach the top!',
  'এখনো কেউ গিফট দেয়নি। প্রথম গিফটটা তুমিই দাও!': 'No gifts yet. Be the first to send one!',
  'মোট গিফট': 'total gifts',
  'পিন করা': 'Pinned',
  '📌 পিন': '📌 Pin',
  '📌 আনপিন': '📌 Unpin',
  '📌 কমেন্ট পিন হয়েছে!': '📌 Comment pinned!',
  'বিজ্ঞাপন': 'Advertisement',
  'SottoEarn এ গেম খেলে কয়েন আয় করো!': 'Play games on SottoEarn and earn coins!',
  'প্রতিদিন চেক-ইন, টাস্ক আর পোস্ট করে আয় করো।': 'Earn every day with check-in, tasks and posts.',
  'পিন সরানো হয়েছে': 'Pin removed',
  'পিন হয়নি, আবার চেষ্টা করো': 'Pin failed, try again',
  'বিস্তারিত দেখতে ক্লিক করো': 'Tap to see details',
  'কিভাবে আয় করেছে': 'How they earned',
  'গেম খেলে আয়': 'Earned from games',
  'টাস্ক করে আয়': 'Earned from tasks',
  'ভিডিও অ্যাড দেখে আয়': 'Earned from video ads',
  'রেফার করে আয়': 'Earned from referrals',
  'ডেইলি বোনাস থেকে আয়': 'Earned from daily bonus',
  'লাকি স্পিন থেকে আয়': 'Earned from Lucky Spin',
  'অন্যান্য আয়': 'Other earnings',
  'পেমেন্ট ইতিহাস': 'Payment history',
  'এখনো পেমেন্ট নেয়নি': 'No payment taken yet',
  'বিস্তারিত লোড হচ্ছে...': 'Loading details...',
  'বিস্তারিত লোড হয়নি, আবার ক্লিক করো': 'Details could not load, tap again',
  'সাপোর্ট চ্যাট': 'Support Chat',
  'তোমার সমস্যা লিখো...': 'Write your problem...',
  'মেসেজ পাঠাও': 'Send Message',
  'পাঠাও': 'Send',
  'এখনো কোনো মেসেজ নাই। তোমার সমস্যা লিখে পাঠাও, আমরা উত্তর দিবো।': 'No messages yet. Write your problem and send, we will reply.',
  'সাপোর্ট টিম': 'Support Team',
  'তুমি': 'You',
  'মেসেজ পাঠানো যায়নি': 'Message could not be sent',
  'কোনো ইউজার মেসেজ দেয়নি': 'No user has sent a message',
  'নতুন মেসেজ': 'new messages',
  'উত্তর লিখো...': 'Write a reply...',
  'উত্তর পাঠাও': 'Send Reply',
  'মেসেজ': 'Messages',
  'সেটিংস': 'Settings',
  'তোমার সেটিংস বদলাও।': 'Change your settings.',
  'মেসেজ গ্রহণ': 'Receive Messages',
  'Off থাকলে কেউ তোমাকে মেসেজ দিতে পারবে না': 'If off, nobody can message you',
  'On থাকলে অন্য ইউজাররা তোমাকে মেসেজ দিতে পারবে': 'If on, other users can message you',
  'মেসেজ বন্ধ': 'Messages Off',
  'Blue Tick দাও': 'Give Blue Tick',
  'Blue Tick সরাও': 'Remove Blue Tick',
  'Blue Tick দেওয়া হয়েছে': 'Blue Tick given',
  'Blue Tick সরানো হয়েছে': 'Blue Tick removed',
  '✔️ Blue Tick দেওয়া হয়েছে': '✔️ Blue Tick given',
  'কে Blue Tick দিতে চাও?': '— do you want to give Blue Tick?',
  'এর Blue Tick সরাতে চাও?': '— do you want to remove Blue Tick?',
  'হ্যাঁ, Confirm': 'Yes, Confirm',
  'না, Cancel': 'No, Cancel',
  'হয় নাই, আবার চেষ্টা করো': 'Failed, try again',
  'মেসেজ চালু': 'Messages On',
  'এই ইউজার মেসেজ বন্ধ রেখেছে': 'This user has turned off messages',
  'সেটিংস লোড হচ্ছে...': 'Loading settings...',
  'সেটিংস লোড হয়নি, আবার চেষ্টা করো': 'Settings could not load, try again',
  'সেটিংস সেভ হয়েছে': 'Settings saved',
  'সেটিংস সেভ হয়নি': 'Settings could not be saved',
  'অন্য ইউজারদের সাথে মেসেজ করো।': 'Message other users.',
  'ইনবক্সে ফিরুন': 'Back to Inbox',
  'এখনো কোনো মেসেজ নাই। Online page থেকে কারো প্রোফাইলে গিয়ে মেসেজ পাঠাও।': 'No messages yet. Go to the Online page and message someone from their profile.',
  'এখনো কোনো মেসেজ নাই। নিচের সব ইউজার থেকে কাউকে বেছে মেসেজ পাঠাও।': 'No messages yet. Pick someone from All Users below and send a message.',
  'সব ইউজার': 'All Users',
  'কথোপকথন': 'Conversations',
  'নাম দিয়ে খুঁজো...': 'Search by name...',
  'ইউজার লোড হচ্ছে...': 'Loading users...',
  'ইউজার লোড হয়নি, আবার চেষ্টা করো': 'Users could not load, try again',
  'কোনো ইউজার পাওয়া যায়নি': 'No user found',
  'ঘণ্টা আগে active': 'hours ago active',
  'দিন আগে active': 'days ago active',
  'কখনো active ছিল না': 'Never active',
  'মেসেজ লোড হচ্ছে...': 'Loading messages...',
  'মেসেজ লোড হয়নি, আবার চেষ্টা করো': 'Messages could not load, try again',
  'মেসেজ লিখো...': 'Write a message...',
  'এখনো কোনো মেসেজ নাই। প্রথম মেসেজটা পাঠাও!': 'No messages yet. Send the first message!',
  'ছবি': 'Photo',
  'ভিডিও': 'Video',
  'ছবি/ভিডিও পাঠাও': 'Send photo/video',
  'আপলোড হচ্ছে...': 'Uploading...',
  'ছবি সর্বোচ্চ 20MB, ভিডিও সর্বোচ্চ 50MB': 'Photo max 20MB, video max 50MB',
  'শুধু ছবি বা ভিডিও দেওয়া যাবে': 'Only photo or video allowed',
  'আপলোড হয়নি': 'Upload failed',
  'ধন্যবাদ! অনুগ্রহ করে অপেক্ষা করুন, আমাদের এজেন্ট শীঘ্রই রিপ্লাই করবে।': 'Thank you! Please wait, our agent will reply soon.',
  'এজেন্টের নাম': 'Agent Name',
  'এজেন্টের নাম লিখো': 'Write agent name',
  'মেসেজ (ঐচ্ছিক)': 'Message (optional)',
  'অ্যাডমিনকে কিছু বলতে চাইলে এখানে লিখো...': 'Write here if you want to tell the admin something...',
  'অর্ডার মেসেজ': 'Order Messages',
  'গেম টপ আপ (শুধু অ্যাডমিন)': 'Game Top Up (Admin Only)',
  'এই অর্ডারগুলো অন্য ইউজারদের কাছে যাবে না — শুধু তুমি complete করবে': 'These orders will not go to other users — only you will complete them',
  'কোনো অর্ডার মেসেজ নাই': 'No order messages',
  'তোমার মেসেজ': 'Your message',
  'ইউজার বাছো': 'Choose a user',
  'হ্যালো, আর্নার!': 'Hello, Earner!',
  'হ্যালো,': 'Hello,',
  'আজই পুরস্কার আয় শুরু করুন': 'Start earning rewards today',
  'এখন উত্তোলন করুন': 'Withdraw Now',
  'আজকের আয়': "Today's Earnings",
  'আরও কয়েন আয় করুন': 'Earn More Coins',
  'এখন দেখুন': 'Watch Now',
  'এ স্বাগতম! আরও আয়ের সুযোগ শীঘ্রই আসছে': 'Welcome! More earning opportunities coming soon',
  'হোমে ফিরুন': 'Back to Home',
  'টাস্ক সম্পূর্ণ করুন এবং কয়েন আয় করুন': 'Complete tasks and earn coins',
  'কয়েন দিয়ে সার্ভিস অর্ডার করো': 'Order services with coins',
  'টাকা দিয়ে পণ্য কিনুন': 'Buy products with money',
  'গেম খেলুন এবং পুরস্কার সংগ্রহ করুন': 'Play games and collect rewards',
  'চাকা ঘুরিয়ে কয়েন জেতার সুযোগ নিন': 'Spin the wheel for a chance to win coins',
  'দৈনিক বোনাস পুরস্কার এখানে দেখা যাবে': 'Daily bonus rewards will appear here',
  'বন্ধুদের আমন্ত্রণ জানান এবং রেফারেল পুরস্কার আয় করুন': 'Invite friends and earn referral rewards',
  'আপনার উপলব্ধ ব্যালেন্স উত্তোলন করুন': 'Withdraw your available balance',
  'ব্যালেন্স দেখো, টাকা জমা করো বা উত্তোলন করো': 'Check balance, deposit or withdraw money',
  'সাহায্যের জন্য আমাদের সাপোর্ট টিমের সাথে যোগাযোগ করুন': 'Contact our support team for help',
  'টাকা আয় করুন - টাস্ক': 'Earn Money - Tasks',
  'ভিডিও বিজ্ঞাপন দেখুন': 'Watch Video Ads',
  'বিজ্ঞাপন দেখুন এবং পুরস্কার আয় করুন': 'Watch ads and earn rewards',
  'ভিডিও দেখুন': 'Watch Video',
  'টেলিগ্রাম জয়েন করো': 'Join Telegram',
  'টিকটক ফলো করো': 'Follow on TikTok',
  'বন্ধুকে Refer করো, ৫০ কয়েন পাও!': 'Refer friends, get 50 coins!',
  'তোমার referral link দিয়ে বন্ধু join করে active হলেই তুমি ৫০ কয়েন bonus পাবে। এখনই Refer page থেকে তোমার link share করো!': 'When a friend joins with your referral link and becomes active, you get a 50 coin bonus. Share your link from the Refer page now!',
  'টিকটক ফলো': 'TikTok Follow',
  'টিকটক ভিডিও লাইক': 'TikTok Video Like',
  'নতুন লাইক': 'New like',
  'নতুন কমেন্ট': 'New comment',
  'আপনার পোস্টে কমেন্ট করেছেন': 'commented on your post',
  'নতুন ফলোয়ার': 'New follower',
  'নতুন ফলোয়ার': 'New follower',
  'আপনাকে ফলো করেছেন': 'followed you',
  'আপনার story তে reply দিয়েছেন': 'replied to your story',
  'আপনার story তে reply দিয়েছেন': 'replied to your story',
  'আপনার কমেন্টে reply দিয়েছেন': 'replied to your comment',
  'আপনার কমেন্টে reply দিয়েছেন': 'replied to your comment',
  'নতুন Reply': 'New reply',
  'আপনাকে poke করেছেন।': 'poked you.',
  'আপনাকে poke করেছেন': 'poked you',
  'live শুরু করেছেন।': 'started a live.',
  'live শুরু করেছেন': 'started a live',
  'আপনার task approve হয়েছে।': 'Your task was approved.',
  'আপনার task approve হয়েছে।': 'Your task was approved.',
  'coins পেয়েছেন।': 'coins received.',
  'coins পেয়েছেন।': 'coins received.',
  'আপনার deposit approve হয়েছে।': 'Your deposit was approved.',
  'আপনার deposit approve হয়েছে।': 'Your deposit was approved.',
  'coins যোগ হয়েছে।': 'coins added.',
  'coins যোগ হয়েছে।': 'coins added.',
  'আপনার পোস্টে লাইক দিয়েছেন': 'liked your post',
  'আপনার পোস্টে লাইক দিয়েছেন': 'liked your post',
  'সেখানে যাও': 'Go there',
  'টিকটক ভিডিও লাইক করো': 'Like TikTok Video',
  'এই টিকটক ভিডিওটা লাইক করো, লাইক করার স্ক্রিনশট দাও': 'Like this TikTok video and send a screenshot',
  'আমাদের টিকটক @sottoearn ফলো করো, ফলো করার স্ক্রিনশট দাও': 'Follow our TikTok @sottoearn and send a screenshot',
  'অ্যাডমিন অ্যাপ্রুভ করলে ২ কয়েন পাবে': 'Get 2 coins after admin approval',
  'জমা হয়েছে! ✅ অ্যাডমিন অ্যাপ্রুভ করলে ২ কয়েন পাবে।': 'Submitted! ✅ You will get 2 coins after admin approval.',
  'টেলিগ্রাম জয়েন': 'Telegram Join',
  'আমাদের টেলিগ্রাম চ্যানেলে জয়েন করো, জয়েনের স্ক্রিনশট দাও': 'Join our Telegram channel and send a screenshot',
  'স্ক্রিনশট বাছাই হয়েছে': 'Screenshot selected',
  'স্ক্রিনশট বাছাই করো': 'Choose Screenshot',
  'স্ক্রিনশট আপলোড হচ্ছে...': 'Uploading screenshot...',
  'স্ক্রিনশট দাও': 'Give a screenshot',
  'প্রমাণ জমা দাও': 'Submit Proof',
  'অ্যাপ ইনস্টল করুন এবং প্রয়োজনীয় টাস্ক সম্পূর্ণ করুন': 'Install the app and complete the required task',
  'অ্যাপ ইনস্টল': 'App Install',
  'সার্ভে সম্পূর্ণ করুন': 'Complete Survey',
  'সার্ভের উত্তর দিন এবং কয়েন আয় করুন': 'Answer the survey and earn coins',
  'দৈনিক চ্যালেঞ্জ সম্পূর্ণ করুন': 'Complete the daily challenge',
  'দৈনিক চ্যালেঞ্জ': 'Daily Challenge',
  'এখন কোনো অর্ডার টাস্ক নাই': 'No order tasks right now',
  'এখন আর কোনো টাস্ক নেই': 'No tasks available now',
  'সব টাস্ক শেষ! নতুন টাস্ক এলে এখানে দেখাবে।': 'All tasks done! New tasks will appear here.',
  'আজকে যারা Join করেছে': 'Joined today',
  'আজকে কেউ Join করেনি': 'Nobody joined today',
  'নতুন বছরের গিফট!': 'New Year Gift!',
  'একটা বিজ্ঞাপন দেখলেই ২০ কয়েন ফ্রি — শুধু একবারই নেওয়া যাবে।': 'Watch one ad and get 20 free coins — one time only.',
  'গিফট নাও': 'Claim Gift',
  'অভিনন্দন! ২০ কয়েন পেয়েছো 🎉': 'Congratulations! You got 20 coins 🎉',
  'লিংক খুলুন': 'Open Link',
  'কাজ করবো': 'I will do it',
  'জমা দিন': 'Submit',
  'বিকাশ / নগদে টাকা জমা করো': 'Deposit money via bKash / Nagad',
  'ব্যালেন্স উত্তোলন করো': 'Withdraw Balance',
  'তোমার ব্যালেন্স': 'Your Balance',
  'মাধ্যম বাছো': 'Choose Method',
  'টাকার পরিমাণ (কমপক্ষে ৳২০)': 'Amount (minimum ৳20)',
  'টাকার পরিমাণ (কমপক্ষে ৳১৩০ = $1)': 'Amount (minimum ৳130 = $1)',
  'Binance এ কমপক্ষে ৳১৩০ ($1) তুলতে পারবে': 'Minimum Binance withdrawal is ৳130 ($1)',
  'মোবাইল নম্বর': 'Mobile Number',
  'মোট কাটবে:': 'Total deducted:',
  'পাঠানো হচ্ছে...': 'Sending...',
  'উত্তোলন করো': 'Withdraw',
  'আমার উত্তোলন': 'My Withdrawals',
  'এখনো কোনো উত্তোলন নাই': 'No withdrawals yet',
  'এই ফিচারটি প্রস্তুত করা হচ্ছে': 'This feature is being prepared',
  'শীঘ্রই আসছে': 'Coming Soon',
  'তোমার নাম': 'Your Name',
  'ফোন নম্বর দেওয়া হয়নি': 'Phone number not given',
  'নাম দেওয়া হয়নি': 'Name not given',
  'ফোন নম্বর': 'Phone Number',
  'সেভ করো': 'Save',
  'সেভ হচ্ছে...': 'Saving...',
  'প্রোফাইল সেভ হয়েছে!': 'Profile saved!',
  'এডিট করুন': 'Edit',
  'লিংক দাও': 'Give Link',
  'পরিমাণ ঠিক করো': 'Set Quantity',
  'অর্ডার হয়েছে!': 'Order placed!',
  'ভিডিও / প্রোফাইল লিংক দাও': 'Give video / profile link',
  'তোমার নাম / যোগাযোগের নম্বর দাও': 'Give your name / contact number',
  'Game UID / Player ID দাও': 'Give Game UID / Player ID',
  'তোমার সোশ্যাল মিডিয়া নাম / ইউজারনেম': 'Your social media name / username',
  'অর্ডার হচ্ছে...': 'Ordering...',
  'অর্ডার করো': 'Order Now',
  'আমার অর্ডার': 'My Orders',
  'স্পিন করো আর সর্বোচ্চ ১০ কয়েন জিতে নাও!': 'Spin and win up to 10 coins!',
  'বাকি স্পিন': 'Spins Left',
  'প্রতি ২৪ ঘণ্টায়': 'Every 24 hours',
  'সর্বোচ্চ কয়েন': 'Max Coins',
  'ঘুরছে...': 'Spinning...',
  'স্পিন করো': 'Spin Now',
  '২৪ ঘণ্টার স্পিন শেষ': 'Spins finished for 24 hours',
  'আবার স্পিন করতে পারবে:': 'You can spin again in:',
  'বিজ্ঞাপন লোড হয়নি, তাই স্পিন হয়নি। আবার চেষ্টা করুন।': 'Ad did not load, so the spin did not run. Please try again.',
  'বিজ্ঞাপন লোড হচ্ছে...': 'Loading ad...',
  'তুমি পেয়েছো ১০ কয়েন!': 'You got 10 coins!',
  'প্রতি ২৪ ঘণ্টায় ১০ কয়েন ক্লেইম করো!': 'Claim 10 coins every 24 hours!',
  'ক্লেইম হচ্ছে...': 'Claiming...',
  '২৪ ঘণ্টার বোনাস নেওয়া হয়েছে': 'Bonus claimed for 24 hours',
  '১০ কয়েন ক্লেইম করো': 'Claim 10 Coins',
  'আবার ক্লেইম করতে পারবে:': 'You can claim again in:',
  'রেফারেল লিংক কপি হয়েছে!': 'Referral link copied!',
  'লিংক কপি করা যায়নি': 'Could not copy link',
  'বন্ধুদের রেফার করো': 'Refer Friends',
  'রেফার করলে ৫০ কয়েন পাবে': 'Refer and get 50 coins',
  'কোড পাওয়া যায়নি': 'Code not found',
  'কপি করো': 'Copy',
  'এখনো কোনো রেফারেল নাই': 'No referrals yet',
  'কোনো নোটিফিকেশন নাই': 'No notifications',
  'নোটিফিকেশনের পুরো বিবরণ': 'Notification Details',
  'আমার অ্যাকাউন্ট': 'My Account',
  'মোট ব্যালেন্স': 'Total Balance',
  'মোট আয়': 'Total Earnings',
  'লগআউট': 'Logout',
  'কয়েন আয় করুন': 'Earn Coins',
  'পুরস্কার পান': 'Get Rewards',
  'ইমেইল ঠিকানা': 'Email Address',
  'ইমেইল লিখুন': 'Enter email',
  'পাসওয়ার্ড লিখুন': 'Enter password',
  'রেফারেল কোড (যদি থাকে)': 'Referral code (if any)',
  'অনুগ্রহ করে অপেক্ষা করুন...': 'Please wait...',
  'অ্যাকাউন্ট তৈরি করুন': 'Create Account',
  'দিয়ে চালিয়ে যান': 'Continue with',
  'আপনার অ্যাকাউন্ট যাচাই করতে ইমেইল চেক করুন': 'Check your email to verify your account',
  'আমার জমার ইতিহাস': 'My Deposit History',
  'তোমার বিকাশ/নগদ নম্বর এখানে বসাও': 'Enter your bKash/Nagad number here',
  'কমপক্ষে ৳১০ জমা করতে হবে': 'Minimum deposit ৳10',
  'টাকার পরিমাণ (৳)': 'Amount (৳)',
  'তোমার নম্বর (যে নম্বর থেকে পাঠিয়েছো)': 'Your number (the one you sent from)',
  'চেক করা হচ্ছে...': 'Checking...',
  'জমা দাও': 'Deposit',
  'লোড হচ্ছে...': 'Loading...',
  'লোড হয় নাই': 'Failed to load',
  'আবার চেষ্টা করো': 'Try again',
  'এখনো কোনো কয়েন আয় নাই': 'No coin earnings yet',
  'কাজ জমা হয়েছে!': 'Work submitted!',
  'তুমি আগেই জমা দিয়েছো': 'You already submitted',
  'অ্যাডমিন অ্যাপ্রুভ করলে ১ কয়েন পাবে': 'You will get 1 coin after admin approval',
  'ঘোষণা': 'Announcement',
  'দেখুন': 'View',
  'কেনাকাটা': 'Shopping',
  'গেমস': 'Games',
  'ওয়ালেট': 'Wallet',
  'প্রোফাইল': 'Profile',
  'অ্যাডমিন': 'Admin',
  'হোম': 'Home',
  'টাস্ক': 'Tasks',
  'লগইন করো': 'Please log in',
  'লগইন': 'Login',
  'সাইন আপ': 'Sign Up',
  'পাসওয়ার্ড': 'Password',
  'অথবা': 'or',
  'নোটিফিকেশন': 'Notifications',
  'উত্তোলন': 'Withdrawal',
  'উইথড্রয়াল': 'Withdrawal',
  'ডিপোজিট': 'Deposit',
  'পেমেন্ট': 'Payment',
  'রেফারেল': 'Referral',
  'লাকি স্পিন': 'Lucky Spin',
  'ডেইলি বোনাস': 'Daily Bonus',
  'ভিডিও অ্যাড': 'Video Ad',
  'সার্ভিস কাজ': 'Service Work',
  'অর্ডার কাজ': 'Order Work',
  'অর্ডার': 'Order',
  'বিকাশ': 'bKash',
  'নগদ': 'Nagad',
  'কয়েন': 'coins',
  'নাম': 'Name',
  'বাতিল': 'Cancelled',
  'অনুমোদিত': 'Approved',
  'চেক হচ্ছে': 'Checking',
  'রিভিউ': 'In Review',
  'চলছে': 'Processing',
  'পেইড': 'Paid',
  'স্বাগতম': 'Welcome',
  'গেম': 'Game',
  'স্পিন': 'Spin',
  'মোট': 'Total',
  'নম্বর': 'Number',
  'প্রমাণ': 'Proof',
  'ইউজার': 'Users',
  'হিসাব': 'Accounts',
  'রিফ্রেশ করো': 'Refresh',
  'রিফ্রেশ': 'Refresh',
  'আজকে': 'Today',
  'বন্ধ': 'Off',
  'ফেরত': 'Refund',
  'উপরের মেনু থেকে সেকশন বেছে নাও।': 'Choose a section from the menu below.',
  'কোনো pending task নাই।': 'No pending tasks.',
  'নাই': 'none',
  'এখন অনলাইন:': 'Online now:',
  'অভিনন্দন! তুমি এখন 👑 Gold Level': 'Congratulations! You are now 👑 Gold Level',
  'অভিনন্দন! তুমি এখন 🥈 Silver Level': 'Congratulations! You are now 🥈 Silver Level',
  'ধন্যবাদ 🎉': 'Thank you 🎉',
  'আমার লেভেল': 'My Level',
  'লেভেল সুবিধা': 'Level Benefits',
  'Level বাড়লেই নতুন সুবিধা পাবে': 'Level up to unlock new benefits',
  'পরের লেভেল পেতে: উত্তোলন অনুমোদিত হলেই Silver পাবে': 'Next level: Get Silver when your withdrawal is approved',
  'পরের লেভেল পেতে: ২০ টাকা জমা করলেই Gold পাবে': 'Next level: Deposit 20 taka to get Gold',
  'তুমি সর্বোচ্চ লেভেলে আছো!': 'You are at the highest level!',
  'এখন তুমি এখানে': 'You are here',
  'কাজ করে কয়েন আয় করো': 'Earn coins by working',
  '২০ টাকা হলেই উত্তোলন করতে পারবে': 'Withdraw when you reach 20 taka',
  'প্রথম উত্তোলন অনুমোদিত হলেই Silver': 'Silver after your first approved withdrawal',
  'বিশ্বাসের ব্যাজ': 'Trusted badge',
  'প্রোফাইলে Silver ব্যাজ দেখাবে': 'Silver badge shown on your profile',
  '২০ টাকা জমা করলেই Gold': 'Gold when you deposit 20 taka',
  'প্রোফাইলে Gold ব্যাজ দেখাবে': 'Gold badge shown on your profile',
  'Top ranking-এ Gold ব্যাজ': 'Gold badge in Top ranking',
  'Priority support — সাপোর্ট চ্যাটে আগে রিপ্লাই': 'Priority support — faster replies in support chat',
  'জন': 'people',
  'গেম খেলছে': 'playing games',
  'টাস্ক করছে': 'doing tasks',
  'ভিডিও অ্যাড দেখছে': 'watching video ads',
  'অ্যাপে আছে': 'in the app',
  'ইউজার —': 'User —',
  'এখন:': 'Now:',
  'এইমাত্র active': 'Active just now',
  'মিনিট আগে active': 'minutes ago active',
  'এখন অনলাইন': 'Online now',
  'এখন কেউ অনলাইন নেই': 'No one is online now',
  'কেউ অ্যাপে এলেই এখানে দেখা যাবে।': 'They will appear here when someone opens the app.',
  'জন অনলাইন আছেন। কারো কার্ডে ক্লিক করলে তার প্রোফাইল দেখা যাবে।': 'people are online now. Tap a card to see their profile.',
  'অনলাইন তালিকা লোড হচ্ছে...': 'Loading online list...',
  'দিন আগে join করেছে': 'days ago joined',
  'আজই join করেছে': 'Joined today',
  'সবচেয়ে বেশি আয় করা ইউজারদের ranking।': 'Ranking of the highest earning users.',
  '১০০০ টাকার বেশি আয় করলেই': 'Earn more than 1000 taka to get the',
  'Ranking লোড হচ্ছে...': 'Loading ranking...',
  'কে কয়টা রেফার করেছে': 'Who referred how many',
  'মোট রেফার': 'Total referrals',
  'সব রেফারেল': 'All referrals',
  'কোনো রেফারেল নাই': 'No referrals yet',
  'রেফারেল লোড হয় নাই': 'Referrals did not load',
  'রেফার করেছে': 'referred',
  'ভেরিফাইড': 'Verified',
  'পেন্ডিং': 'Pending',
  'রিওয়ার্ড': 'Reward',
  'লগইন দিন': 'Login days',
  'অনুমোদিত টাস্ক': 'Approved tasks',
  'প্রতিদিন চেক-ইন': 'Daily Check-in',
  'প্রতিদিন চেক-ইন করলেই ২ কয়েন বোনাস': 'Check in 7 days in a row for a bigger bonus',
  'আজকের চেক-ইন নাও': "Claim today's check-in",
  'আজকের চেক-ইন নেওয়া হয়েছে': "Today's check-in claimed",
  'দিন': 'Day',
  'সাহায্য ও সাধারণ প্রশ্ন': 'Help & FAQ',
  'শর্তাবলি ও গোপনীয়তা': 'Terms & Privacy',
  'যোগাযোগ / বিজ্ঞাপন': 'Contact / Advertise',
  'স্পন্সরশিপ, বিজ্ঞাপন বা ব্যবসায়িক কাজের জন্য আমাদের ইমেইল করুন।': 'For sponsorship, advertising or business inquiries, email us.',
  'স্পন্সরশিপ ও বিজ্ঞাপন': 'Sponsorship & Advertising',
  'SottoEarn-এ স্পন্সরশিপ, বিজ্ঞাপন বা যেকোনো ব্যবসায়িক কাজের জন্য নিচের ইমেইলে যোগাযোগ করুন। আমরা যত দ্রুত সম্ভব উত্তর দেব।': 'For sponsorship, advertising or any business inquiry with SottoEarn, contact us at the email below. We will reply as soon as possible.',
  'আমাদের ইমেইল': 'Our email',
  'ট্যাপ করে কপি করুন': 'Tap to copy',
  'কপি হয়েছে ✓': 'Copied ✓',
  'ইমেইল পাঠান': 'Send Email',
  'সাধারণ সাহায্যের জন্য মেনু থেকে লাইভ সাপোর্টে মেসেজ পাঠান।': 'For general help, send a message to Live Support from the menu.',
  'উত্তোলনের ইতিহাস': 'Withdrawal History',
  'এখনো কোনো উত্তোলন নাই।': 'No withdrawals yet.',
  'কয়েন জমলেই প্রথম উত্তোলন এখানে দেখা যাবে।': 'Your first withdrawal will appear here once you earn coins.',
  'মোট বন্ধু যোগ দিয়েছে': 'Friends joined',
  'Verified হয়েছে': 'Verified',
  'রেফার করে পেয়েছো': 'Earned from referrals',
  'বন্ধুকে লিংক পাঠাও, সে যোগ দিলেই এখানে দেখা যাবে।': 'Send your link to a friend — they will appear here when they join.',
  'কোনো নোটিফিকেশন নাই।': 'No notifications yet.',
  'নতুন কিছু হলেই এখানে জানানো হবে।': 'You will be notified here when something new happens.',
  'পরের লেভেলের অগ্রগতি': 'Progress to next level',
  'সর্বোচ্চ লেভেলে আছো': 'You are at the highest level',
  'সাপ্তাহিক লিডারবোর্ড': 'Weekly Leaderboard',
  'সেশ ৭ দিনে সবচেয়ে বেশি আয় করা ইউজাররা।': 'Top earners of the last 7 days.',
  'লিডারবোর্ড লোড হচ্ছে...': 'Loading leaderboard...',
  'এই সপ্তাহে এখনো কেউ আয় করেনি।': 'Nobody has earned this week yet.',
  'তুমি এই সপ্তাহে': 'You this week',
  'নম্বরে আছো': 'rank',
  'অর্জন ব্যাজ': 'Achievement Badges',
  'ব্যাজ লোড হচ্ছে...': 'Loading badges...',
  'প্রথম উত্তোলন': 'First Withdrawal',
  '১০০ টাস্ক সম্পূর্ণ': '100 Tasks Done',
  '৭ দিনের চেক-ইন': '7-Day Check-in',
  'প্রথম রেফারেল': 'First Referral',
  '১০০০ কয়েন আয়': '1000 Coins Earned',
  '১০ বন্ধু রেফার': '10 Friends Referred',
  'ডার্ক মোড': 'Dark Mode',
  'চোখের জন্য আরামদায়ক গাঢ় থিম।': 'A comfortable dark theme for your eyes.',
  '🌙 ডার্ক মোড চালু': '🌙 Dark mode on',
  '☀️ লাইট মোড চালু': '☀️ Light mode on',
  'রিমাইন্ডার': 'Reminder',
  'চেক-ইন বাকি থাকলে মনে করিয়ে দেব।': 'We will remind you if check-in is pending.',
  '🔔 রিমাইন্ডার চালু': '🔔 Reminder on',
  '🔕 রিমাইন্ডার বন্ধ': '🔕 Reminder off',
  'আজকের চেক-ইন বাকি!': "Today's check-in is pending!",
  'এখনই চেক-ইন করে ফ্রি কয়েন নাও।': 'Check in now and get free coins.',
  'চেক-ইন করো': 'Check in',
  'পরে': 'Later',
  'সেশ ৭ দিনের আয়': 'Last 7 Days Earning',
  'গ্রাফ লোড হচ্ছে...': 'Loading graph...',
  'এই সপ্তাহে মোট': 'Total this week',
  'ফলো করো': 'Follow',
  'ফলো করছো': 'Following',
  'ফলোয়ার': 'Followers',
  'ফলোয়িং': 'Following',
  'ফলোয়ার লোড হচ্ছে...': 'Loading followers...',
  'এখনো কেউ ফলো করেনি': 'No followers yet',
  'তুমি কাউকে ফলো করো না': 'You are not following anyone',
  'নতুন ফলোয়ার': 'New Follower',
  'ফিড': 'Feed',
  'নতুন পোস্ট করো': 'Create a new post',
  'কি ভাবছো? ক্যাপশন লিখো...': 'What are you thinking? Write a caption...',
  'ছবি / ভিডিও': 'Photo / Video',
  'পোস্ট করো': 'Post',
  'পোস্ট হয়েছে!': 'Posted!',
  'পোস্ট হয়নি:': 'Post failed:',
  'আগে ছবি বা ভিডিও বাছো': 'Choose a photo or video first',
  'সবার ফিড': 'Everyone',
  'ফলোয়িং ফিড খালি': 'Following feed is empty',
  'কাউকে ফলো করলে তার পোস্ট এখানে আসবে।': 'Posts from people you follow will appear here.',
  'এখনো কোনো পোস্ট নাই': 'No posts yet',
  'প্রথম পোস্টটা তুমিই করো!': 'Be the first to post!',
  'ফিড লোড হচ্ছে...': 'Loading feed...',
  'ফিড লোড হয়নি': 'Feed could not load',
  'লাইক': 'Like',
  'কমেন্ট': 'Comment',
  'শেয়ার': 'Share',
  'কমেন্ট লিখো...': 'Write a comment...',
  'কমেন্ট লোড হচ্ছে...': 'Loading comments...',
  'এখনো কোনো কমেন্ট নাই। প্রথম কমেন্টটা করো!': 'No comments yet. Be the first to comment!',
  'লাইক হয়নি, আবার চেষ্টা করো': 'Like failed, try again',
  'কমেন্ট হয়নি, আবার চেষ্টা করো': 'Comment failed, try again',
  'শেয়ার হয়নি, আবার চেষ্টা করো': 'Share failed, try again',
  'লিংক কপি হয়েছে!': 'Link copied!',
  'রিপোর্ট হয়েছে': 'Reported',
  'রিপোর্ট পাঠানো হয়েছে। ধন্যবাদ!': 'Report sent. Thank you!',
  'রিপোর্ট হয়নি, আবার চেষ্টা করো': 'Report failed, try again',
  'রিপোর্ট করা পোস্ট': 'Reported Posts',
  'কোনো রিপোর্ট নাই': 'No reports',
  'রিপোর্ট এলে এখানে দেখা যাবে।': 'Reports will appear here.',
  'টি রিপোর্ট এসেছে': 'reports received',
  'পোস্ট মোছা যায়নি': 'Post could not be deleted',
  'আমার পোস্ট': 'My Posts',
  'পোস্ট লোড হচ্ছে...': 'Loading posts...',
  'এখনো কোনো পোস্ট করোনি': 'You have not posted yet',
  'For You পেজে গিয়ে ছবি বা ভিডিও পোস্ট করো।': 'Go to the For You page and post a photo or video.',
  'এইমাত্র': 'Just now',
  'মিনিট আগে': 'minutes ago',
  'ঘণ্টা আগে': 'hours ago',
  'দিন আগে': 'days ago',
  'রিলস': 'Reels',
  'সবার ছবি, ভিডিও আর রিলস দেখো।': 'See everyone\'s photos, videos and reels.',
  'ট্রেন্ডিং': 'Trending',
  'রিপোস্ট': 'Repost',
  'রিপোস্ট করেছে': 'reposted this',
  'তুমি রিপোস্ট করেছো': 'You reposted this',
  'রিপোস্ট হয়েছে!': 'Reposted!',
  'রিপোস্ট সরানো হয়েছে': 'Repost removed',
  'রিপোস্ট হয়নি, আবার চেষ্টা করো': 'Repost failed, try again',
  'এখনো ট্রেন্ডিং পোস্ট নাই': 'No trending posts yet',
  'লাইক, কমেন্ট, শেয়ার আর রিপোস্ট বেশি পেলে পোস্ট এখানে আসবে।': 'Posts with more likes, comments, shares and reposts will appear here.',
  'আমার পোস্ট ও রিপোস্ট': 'My Posts & Reposts',
  'তোমার সব পোস্টে Monetization ON আছে। কোনো সমস্যা নেই, কোনো ইস্যু নেই। ✅': 'Monetization is ON for all your posts. No problem, no issue. ✅',
  'পোস্ট মনিটাইজেশন স্ট্যাটাস ও অ্যানালিটিক্স।': 'Post monetization status and analytics.',
  '● ON · চালু আছে': '● ON · Active',
  '⏳ Pending · Admin approval': '⏳ Pending · Admin approval',
  '○ OFF · Apply করো': '○ OFF · Apply now',
  'মোট ভিউ': 'Total Views',
  'আয় কয়েন': 'Coins Earned',
  'মোট পোস্ট': 'Total Posts',
  'পরের ১০ কয়েনের জন্য': 'For the next 10 coins',
  'ভিউ': 'views',
  'Username / নাম দেওয়া আছে': 'Username / Name is added',
  'Email add করা আছে': 'Email is added',
  'Phone number add করা আছে': 'Phone number is added',
  'Profile picture add করা আছে': 'Profile picture is added',
  'Date of Birth add করা আছে': 'Date of Birth is added',
  'Account এর বয়স কমপক্ষে ১০ দিন (এখন': 'Account age at least 10 days (now',
  'দিন)': 'days)',
  'কিছু বাকি থাকলে Profile এ গিয়ে Edit করে পূরণ করো।': 'If anything is missing, go to Profile and Edit to complete it.',
  '⏳ Apply করা আছে, Admin approval এর অপেক্ষা করো': '⏳ Applied, please wait for Admin approval',
  '⏳ Apply হচ্ছে...': '⏳ Applying...',
  '📊 পোস্ট অ্যানালিটিক্স': '📊 Post Analytics',
  'ক্যাপশন নাই': 'No caption',
  'ভিউ কোথা থেকে:': 'Views from:',
  '🔍 সার্চ': '🔍 Search',
  'সার্চ': 'Search',
  '🔍 পোস্ট বা ইউজারের নাম সার্চ করো': '🔍 Search posts or user name',
  'পোস্ট মনিটাইজেশন': 'Post Monetization',
  'জন্ম তারিখ (Date of Birth)': 'Date of Birth',
  '👁️ Reach / ভিউ': '👁️ Reach / Views',
  '💰 আয় কয়েন': '💰 Coins Earned',
  '👍 লাইক —': '👍 Likes —',
  '💬 কমেন্ট —': '💬 Comments —',
  '↗️ শেয়ার —': '↗️ Shares —',
  '🔁 রিপোস্ট —': '🔁 Reposts —',
  'ভিউ কোথা থেকে এসেছে': 'Where views came from',
  'মনিটাইজেশনের জন্য আবেদন করেছে। Admin panel থেকে Approve করো।': 'has applied for monetization. Please approve from the Admin panel.',
  '🎉 You are approved for Monetization!': '🎉 You are approved for Monetization!',
  'অভিনন্দন! তোমার সব পোস্টে Monetization ON হয়েছে। কোনো সমস্যা নেই, কোনো ইস্যু নেই।': 'Congratulations! Monetization is now ON for your posts. No problem, no issue.',
  'দুঃখিত, তোমার Monetization আবেদন Approve হয়নি। Profile ঠিক করে আবার Apply করো।': 'Sorry, your monetization application was not approved. Please update your profile and apply again.',

  // i18n audit 2026-12-22: profile/menu/analytics/story/likers/FAQ/admin + English labels
  "-এ থাকে": "Lives in",
  "-এ যোগ দিয়েছে": "Joined in",
  "Cover ঠিক আছে, এখন সেভ করো": "Cover is ready, now save",
  "Following ফিড খালি": "Following feed is empty",
  "Group এর নাম": "Group name",
  "Group এর নাম দাও": "Give the group a name",
  "Poke হয়নি, আবার চেষ্টা করো": "Poke failed, try again",
  "Reply লিখো...": "Write a reply...",
  "SQL Run করা হয়েছে কিনা দেখো": "Check whether the SQL was run",
  "SottoEarn ফিডে দেখো 📸": "See it on the SottoEarn feed 📸",
  "SottoEarn যেকোনো সময় নিয়ম, রিওয়ার্ড বা ফি পরিবর্তন করতে পারে। বড় পরিবর্তন অ্যাপে জানানো হবে।": "SottoEarn may change rules, rewards or fees at any time. Big changes will be announced in the app.",
  "Story মুছে ফেলা হয়েছে": "Story deleted",
  "Story মোছা হয়নি, আবার চেষ্টা করো": "Story could not be deleted, try again",
  "Story হয়নি:": "Story failed:",
  "Verified ব্যাজ অ্যাডমিন দেয়। নিয়মিত সক্রিয় থাকো, সঠিকভাবে টাস্ক করো — অ্যাডমিন যোগ্য মনে করলে ব্যাজ দেবে।": "The admin gives the Verified badge. Stay regularly active and do tasks properly — the admin will give the badge if you qualify.",
  "অন্য কারণ": "Other reason",
  "অন্যান্য": "Other",
  "অবিবাহিত": "Single",
  "অশ্লীল ছবি বা ভিডিও": "Nude photo or video",
  "অ্যাডমিন হিসেবে এই পোস্টটা মুছে ফেলবে?": "Delete this post as admin?",
  "অ্যাপে তৃতীয় পক্ষের বিজ্ঞাপন দেখানো হয়। বিজ্ঞাপনের পণ্য/সেবার দায় বিজ্ঞাপনদাতার।": "The app shows third-party ads. The advertiser is responsible for the advertised product/service.",
  "আগে ছবি বাছো": "Choose a photo first",
  "আগেরটা": "Previous",
  "আরো অপশন": "More options",
  "আরো কিছু লিখতে চাইলে লেখো...": "Write more if you want...",
  "এই ইউজারকে আনব্লক করবে?": "Unblock this user?",
  "এই ইউজারকে ব্লক করবে? ব্লক করলে তোমাদের follow সম্পর্কও মুছে যাবে।": "Block this user? Blocking will also remove your follow relationship.",
  "একই পোস্ট বারবার": "Same post again and again",
  "একজন ব্যক্তি একটি অ্যাকাউন্ট ব্যবহার করবে। ভুয়া তথ্য, একাধিক অ্যাকাউন্ট বা অন্যের অ্যাকাউন্ট ব্যবহার করলে অ্যাকাউন্ট সীমিত (Limited) বা বন্ধ হতে পারে।": "One person must use one account. Fake info, multiple accounts or using someone else's account can get the account Limited or closed.",
  "এখনো কেউ লাইক করেনি।": "Nobody has liked this yet.",
  "এখনো কোনো group নাই": "No groups yet",
  "এখনো কোনো message নাই, প্রথম message তুমিই দাও!": "No messages yet, send the first one!",
  "এডিট হয়নি, আবার চেষ্টা করো": "Edit failed, try again",
  "কমপক্ষে ২০ টাকা (Binance-এ $1 সমান) উত্তোলন করা যায়, ফি ২%। ভুল নম্বর দিলে টাকা হারালে SottoEarn দায়ী নয়। অ্যাডমিন যাচাই করে পেমেন্ট পাঠায়, সময় লাগতে পারে।": "Minimum withdrawal is 20 taka ($1 on Binance), fee 2%. SottoEarn is not responsible if money is lost due to a wrong number. Admin verifies and sends payment; it may take time.",
  "কী করতে চাও?": "What do you want to do?",
  "কে reply": "Reply to",
  "কে reply লিখো...": "Write a reply...",
  "কে কে লাইক করেছে (": "Who liked this (",
  "কেন রিপোর্ট করতেছো?": "Why are you reporting?",
  "গালি / হুমকি / বিরক্ত করা": "Abuse / threats / harassment",
  "গেম খেললে ১ মিনিটে ১ কয়েন, টাস্ক শেষ করলে কয়েন, ভিডিও অ্যাড দেখলে প্রতি অ্যাডে ১ কয়েন, প্রতিদিন চেক-ইন ও লাকি স্পিনে ফ্রি কয়েন, আর বন্ধুকে রেফার করলে বোনাস পাবে।": "Play games to get 1 coin per minute, finish tasks for coins, watch video ads for 1 coin per ad, get free coins from daily check-in and Lucky Spin, and earn a bonus by referring friends.",
  "ছবি সর্বোচ্চ 20MB": "Photo max 20MB",
  "ছেলে": "Male",
  "টাকা হাতানোর ফাঁদ": "Money scam",
  "টাস্ক বা গেম করে প্রথম হও!": "Do tasks or play games to become first!",
  "টাস্কে সঠিক প্রমাণ দিতে হবে। সার্ভিস অর্ডারে কয়েন কাটা হয়; কাজ সম্পন্ন না হলে অ্যাডমিন সিদ্ধান্ত অনুযায়ী কয়েন ফেরত হতে পারে।": "Tasks need correct proof. Service orders deduct coins; if the work is not completed, coins may be refunded by admin decision.",
  "টাস্কের প্রমাণ (স্ক্রিনশট) জমা দিলে অ্যাডমিন যাচাই করে অনুমোদন দিলে কয়েন ব্যালেন্সে যোগ হবে। ভুল বা নকল প্রমাণ দিলে টাস্ক বাতিল হতে পারে।": "Submit task proof (screenshot); after admin checks and approves, coins are added to your balance. Wrong or fake proof can cancel the task.",
  "তুমি কি ভাবছো?": "What's on your mind?",
  "তোমার Story": "Your Story",
  "তোমার নাম, ইমেইল, ফোন ও পেমেন্ট নম্বর শুধু অ্যাকাউন্ট ও পেমেন্টের কাজে ব্যবহার হয়, তৃতীয় পক্ষের কাছে বিক্রি হয় না। পেমেন্ট টিকারে নম্বর আংশিক ঢাকা (01*********) দেখানো হয়। মেসেজ শুধু দুই ব্যবহারকারীর মধ্যে থাকে।": "Your name, email, phone and payment number are used only for account and payment purposes, never sold to third parties. Payment tickers show partly masked numbers (01*********). Messages stay between the two users.",
  "তোমার লিংকে বন্ধু যোগ দিয়ে Verified হলে (৩ দিন লগইন + ৩টি অনুমোদিত টাস্ক) তুমি ৫০ কয়েন পাবে। বন্ধুও স্বাগত বোনাস পাবে।": "When a friend joins with your link and becomes Verified (3 days login + 3 approved tasks), you get 50 coins. Your friend also gets a welcome bonus.",
  "ধর্ম/জাতি নিয়ে ঘৃণা": "Religious/racial hate",
  "নিজের সম্পর্কে কিছু লিখো...": "Write something about yourself...",
  "নিশ্চিত তো?": "Are you sure?",
  "পরিচিতি": "About",
  "পরেরটা": "Next",
  "পোস্ট": "Post",
  "প্রতি ২৪ ঘণ্টায় ৩ বার ফ্রি স্পিন। সর্বোচ্চ ১০ কয়েন পর্যন্ত জিততে পারবে।": "3 free spins every 24 hours. You can win up to 10 coins.",
  "প্রতিদিন অ্যাপে এসে চেক-ইন নিলে প্রতিদিন ২ কয়েন বোনাস পাবে।": "Come to the app every day and check in to get a 2 coin bonus daily.",
  "প্রথম group টা তুমিই তৈরি করো!": "Create the first group!",
  "প্রথম অনুমোদিত উত্তোলনে Silver, ২০ টাকা বা বেশি জমা করলে Gold লেভেল হয়। Verified ব্যাজ অ্যাডমিনের সিদ্ধান্তে দেওয়া হয়।": "First approved withdrawal gives Silver; depositing 20 taka or more gives Gold level. The Verified badge is given by admin decision.",
  "ফিরে যাও": "Go back",
  "বছর": "years",
  "বন্ধ করো": "Close",
  "বয়স": "Age",
  "বলতে চাই না": "Prefer not to say",
  "বিবাহিত": "Married",
  "ভিডিও সর্বোচ্চ 50MB": "Video max 50MB",
  "ভুয়া খবর": "Fake news",
  "মারামারি / রক্ত / ভয়ংকর": "Violence / blood / scary",
  "মেনু থেকে লাইভ সাপোর্টে মেসেজ পাঠাও। সাপোর্ট টিম রিপ্লাই করবে।": "Send a message to Live Support from the menu. The support team will reply.",
  "মেয়ে": "Female",
  "যেমন: HSC সম্পন্ন": "e.g. HSC completed",
  "যেমন: বাসাইল, টাঙ্গাইল": "e.g. Basail, Tangail",
  "রিপ্লাই পাঠানো হয়েছে 💬": "Reply sent 💬",
  "রিপ্লাই হয়নি, আবার চেষ্টা করো": "Reply failed, try again",
  "শব্দ বন্ধ করো": "Mute sound",
  "শুধু ছবি দেওয়া যাবে": "Only a photo can be given",
  "সম্পর্কে আছি": "In a relationship",
  "সেভ হয়নি — SQL Run করা হয়েছে কিনা দেখো, তারপর আবার চেষ্টা করো": "Could not save — check whether the SQL was run, then try again",
  "হয়নি, আবার চেষ্টা করো": "Failed, try again",
  "১০ কয়েন = ১ টাকা। কমপক্ষে ২০ টাকা হলেই বিকাশ/নগদ/মোবাইল রিচার্জে উত্তোলন করতে পারবে, ফি ২%। Binance-এ কমপক্ষে $1 সমান টাকা লাগবে। উত্তোলন অ্যাডমিন অনুমোদন করলে টাকা পাঠানো হয়।": "10 coins = 1 taka. You can withdraw from 20 taka via bKash/Nagad/mobile recharge, fee 2%. Binance needs at least $1 worth. Money is sent after admin approves the withdrawal.",
  "১০ কয়েন = ১ টাকা। গেম, টাস্ক, অ্যাড, স্পিন, চেক-ইন ও রেফারেল থেকে কয়েন আয় হয়। বট, অটো-ক্লিক বা প্রতারণামূলক উপায়ে কয়েন নিলে তা বাতিল হবে।": "10 coins = 1 taka. Coins are earned from games, tasks, ads, spin, check-in and referrals. Coins taken by bot, auto-click or cheating will be cancelled.",
  "২. কয়েন ও আয়": "2. Coins and Earnings",
  "৪. টাস্ক ও অর্ডার": "4. Tasks and Orders",
  "✅ আনব্লক": "✅ Unblock",
  "✅ আনব্লক করা হয়েছে": "✅ Unblocked",
  "✏️ প্রোফাইল সাজাও": "✏️ Edit your profile",
  "✖ বন্ধ করো": "✖ Close",
  "❤️ সম্পর্ক": "❤️ Relationship",
  "🎁 গিফট পাঠাও — coin পোস্ট যার, তার wallet এ যাবে": "🎁 Send a gift — coins go to the post owner's wallet",
  "🎂 জন্ম তারিখ (বয়স দেখাবে, তারিখ দেখাবে না)": "🎂 Date of birth (age will show, date will not)",
  "🎉 Story হয়েছে! ২৪ ঘণ্টা থাকবে।": "🎉 Story posted! It will stay for 24 hours.",
  "🎓 শিক্ষা (Education)": "🎓 Education",
  "🎡 লাকি স্পিন কয়বার ঘুরানো যায়?": "🎡 How many times can I spin the Lucky Spin?",
  "🏆 এই সপ্তাহে": "🏆 This week",
  "👋 Poke পাঠানো হয়েছে!": "👋 Poke sent!",
  "👤 ছেলে / মেয়ে": "👤 Gender",
  "💸 কত কয়েনে কত টাকা? উত্তোলন কিভাবে?": "💸 How many coins make how much money? How do I withdraw?",
  "💼 কাজ (Work)": "💼 Work",
  "📅 প্রতিদিন চেক-ইন কি?": "📅 What is daily check-in?",
  "📋 টাস্কের কয়েন কখন পাবো?": "📋 When do I get task coins?",
  "📍 থাকো কোথায় (Location)": "📍 Location",
  "🖼️ Cover photo বাছো": "🖼️ Choose cover photo",
  "🗑️ মুছো": "🗑️ Delete",
  "🚫 ব্লক": "🚫 Block",
  "🚫 ব্লক করা হয়েছে": "🚫 Blocked",
  "🪙 কয়েন কিভাবে আয় করবো?": "🪙 How do I earn coins?",
  "(ফি": "(fee",
  "Crown হতে বাকি: ১০,০০০ টাকা deposit অথবা withdraw": "To reach Crown: deposit or withdraw 10,000 taka",
  "For You পেজে গিয়ে ছবি পোস্ট করো, ভিউ এলেই এখানে দেখা যাবে।": "Post a photo on the For You page; when views come they will show here.",
  "Invite পাঠানো হয়েছে ✅": "Invite sent ✅",
  "Live access সরানো হয়েছে": "Live access removed",
  "Ranking লোড হয়নি, আবার চেষ্টা করো": "Ranking could not load, try again",
  "Silver হতে বাকি: ২০ টাকার উত্তোলন অনুমোদন": "To reach Silver: an approved 20 taka withdrawal",
  "Sorboccho ৳১০,০০০ তুলতে পারবে": "Maximum withdrawal ৳10,000",
  "SottoEarn অ্যাপ ইনস্টল করো": "Install the SottoEarn app",
  "SottoEarn এ চেক-ইন করে ফ্রি কয়েন নাও।": "Check in on SottoEarn and get free coins.",
  "SottoEarn-এ স্বাগতম।": "Welcome to SottoEarn.",
  "Story রিপ্লাই": "Story reply",
  "User পাওয়া যায়নি": "User not found",
  "live-এ আছে": "is live",
  "· শেষ update:": "· Last update:",
  "অজানা": "Unknown",
  "অন্যান্য ·": "Other ·",
  "অর্ডার বাতিল হয়েছে, কয়েন ফেরত দেওয়া হয়েছে।": "Order cancelled, coins refunded.",
  "অস্ট্রেলিয়া": "Australia",
  "অ্যাকাউন্ট আছে?": "Have an account?",
  "অ্যাকাউন্ট নাই?": "No account?",
  "আগে লগইন করো": "Please log in first",
  "আমার রেফারেল (": "My referrals (",
  "আমেরিকা": "America",
  "আর": "more",
  "আর্নার": "Earner",
  "ইউজার রিপোর্ট": "User report",
  "ইতালি": "Italy",
  "ইন্দোনেশিয়া": "Indonesia",
  "এই সপ্তাহে সবচেয়ে বেশি বন্ধু আনলেই prize!": "Bring the most friends this week to win the prize!",
  "এখন Active": "Active now",
  "এখন কেউ active নাই। নিচে সবার শেষ active সময় দেওয়া আছে।": "Nobody is active now. Everyone's last active time is below.",
  "এখনো data নাই — নতুন user আসলে এখানে দেখাবে।": "No data yet — it will show here when new users come.",
  "এখনো কেউ নাই।": "Nobody yet.",
  "এখনো কোনো approved deposit নাই।": "No approved deposits yet.",
  "ওমান": "Oman",
  "কয়েন (ফি ২% —": "coins (fee 2% —",
  "কয়েন আয়": "coins earned",
  "কয়েন যোগ হয়েছে।": "Coins added.",
  "কয়েন রিপোর্ট": "Coin report",
  "কয়েন) • পাবে ৳": "coins) • You will get ৳",
  "কাজ করো, কয়েন আয় করো, টাকা তোলো": "Work, earn coins, withdraw money",
  "কাতার": "Qatar",
  "কানাডা": "Canada",
  "কুয়েত": "Kuwait",
  "কোনো Monetization apply নাই": "No monetization applications",
  "কোনো issue নাই 🎉": "No issues 🎉",
  "কোনো pending deposit নাই। 🎉": "No pending deposits. 🎉",
  "কোনো service order নাই। 🎉": "No service orders. 🎉",
  "কোনো withdrawal request নাই। 🎉": "No withdrawal requests. 🎉",
  "কোনো কাজ জমা নাই। 🎉": "No work submitted. 🎉",
  "কোনো লেনদেন নাই।": "No transactions.",
  "কোরিয়া": "Korea",
  "গত ১ দিনে কোনো কয়েন আয় নাই।": "No coin earnings in the last 1 day.",
  "গান পাওয়া যায়নি। অন্য নাম লিখো।": "Song not found. Write another name.",
  "গানের নাম লিখো...": "Write the song name...",
  "চালু": "On",
  "চীন": "China",
  "জমা হয়েছে! ✅ অ্যাডমিন অ্যাপ্রুভ করলে ১ কয়েন পাবে।": "Submitted! ✅ You will get 1 coin after admin approval.",
  "জাপান": "Japan",
  "জার্মানি": "Germany",
  "টি": "items",
  "টি গিফট দিয়েছে": "gifts given",
  "টি —": "items —",
  "টি)": "items)",
  "ঠিক হবে:": "Will be fixed:",
  "তুমি আগেই এই টাস্ক জমা দিয়েছো ✅ একবারই করা যাবে।": "You already submitted this task ✅ It can be done only once.",
  "তুরস্ক": "Turkey",
  "থাইল্যান্ড": "Thailand",
  "দুবাই (UAE)": "Dubai (UAE)",
  "নেপাল": "Nepal",
  "পরের ভিউ মাইলফলক": "Next view milestone",
  "পরের লেভেল পেতে: ১০,০০০ টাকা deposit অথবা withdraw করলেই Crown পাবে": "For the next level: deposit or withdraw 10,000 taka to get Crown",
  "পাকিস্তান": "Pakistan",
  "পেজে": "page",
  "পোস্ট ·": "Post ·",
  "পোস্ট করলে প্রতিটা পোস্টের ভিউ আর details এখানে দেখা যাবে।": "Post something and each post's views and details will show here.",
  "পোস্ট থেকে মোট আয়": "Total earnings from posts",
  "প্রমাণ লিখো": "Write proof",
  "প্রমাণ লিখো (যেমন: Done)": "Write proof (e.g. Done)",
  "প্রোফাইলে Crown ব্যাজ": "Crown badge on profile",
  "ফিডে গিয়ে ছবি বা ভিডিও পোস্ট করো।": "Go to the feed and post a photo or video.",
  "ফিলিপাইন": "Philippines",
  "ফ্রান্স": "France",
  "বাংলাদেশ": "Bangladesh",
  "বাকি:": "Remaining:",
  "বিকাশ / নগদ Transaction ID দিয়ে টাকা জমা করো।": "Deposit money with your bKash / Nagad Transaction ID.",
  "বিকাশ / নগদে টাকা পাঠিয়ে Transaction ID দাও — মিলে গেলেই অটো-অ্যাপ্রুভ হবে।": "Send money via bKash / Nagad and give the Transaction ID — it will auto-approve when it matches.",
  "ভারত": "India",
  "ভিউ হলেই পরের মাইলফলক পূর্ণ হবে 🎯": "more views to complete the next milestone 🎯",
  "মালয়েশিয়া": "Malaysia",
  "মিনিট পরে আবার মেসেজ করতে পারবে": "minutes later you can message again",
  "মিয়ানমার": "Myanmar",
  "মিশর": "Egypt",
  "মোট কয়েন দেওয়া": "Total coins given",
  "মোট জমা": "Total deposits",
  "যুক্তরাজ্য": "United Kingdom",
  "যেমন: আজকে TikTok Follow task এসেছে, সবাই করে ২ কয়েন নাও!": "e.g. A TikTok Follow task came today, everyone do it and get 2 coins!",
  "শ্রীলঙ্কা": "Sri Lanka",
  "সমস্যা হয়েছে": "Something went wrong",
  "সার্ভিস অর্ডার": "Service order",
  "সিঙ্গাপুর": "Singapore",
  "সৌদি আরব": "Saudi Arabia",
  "স্ট্যাটাস": "Status",
  "স্থায়ী লিমিট — অ্যাডমিন না খুললে ঠিক হবে না": "Permanent limit — will not fix unless admin removes it",
  "স্পেন": "Spain",
  "হয়নি:": "failed:",
  "হোম স্ক্রিন থেকে সরাসরি খুলো": "Open directly from your home screen",
  "১০ কয়েন = ৳১ • ফি ২%": "10 coins = ৳1 • Fee 2%",
  "১০,০০০ টাকা deposit অথবা withdraw করলেই Crown": "Deposit or withdraw 10,000 taka to get Crown",
  "— মেয়াদ শেষ হলে নিজে থেকে ঠিক হয়ে যাবে": "— will fix itself when the period ends",
  "↩️ অর্ডার রিফান্ড": "↩️ Order refund",
  "⏳ জমা দেওয়া হয়েছে — Transaction ID মিলে নাই, অ্যাডমিন চেক করছে।": "⏳ Submitted — Transaction ID did not match, admin is checking.",
  "✅ SottoEarn বিশ্বাসের সাইট — আয় কম, কিন্তু সত্যি আয়, প্রতিটা পেমেন্ট আসল": "✅ SottoEarn is a trusted site — small earnings, but real earnings, every payment is genuine",
  "✅ ১ কয়েন পেলে!": "✅ You got 1 coin!",
  "❌ Rejected — কয়েন ফেরত দেওয়া হয়েছে": "❌ Rejected — coins refunded",
  "🌍 লোকেশন:": "🌍 Location:",
  "🎁 গিফট পেয়ে": "🎁 got a gift",
  "🏆 সবচেয়ে বেশি আয় করা ইউজার": "🏆 Top earning users",
  "👤 আমার প্রোফাইল": "👤 My Profile",
  "👥 ইউজার লিস্ট (": "👥 User list (",
  "👷 অর্ডার টাস্কের কাজ": "👷 Order task work",
  "💡 ১০ কয়েন = ৳১ — ৳১০০ জমা করলে ১০০০ কয়েন পাবে।": "💡 10 coins = ৳1 — deposit ৳100 to get 1000 coins.",
  "💰 কয়েন আয় রিপোর্ট": "💰 Coin earnings report",
  "💰 পেমেন্ট পেয়েছো!": "💰 You received a payment!",
  "💳 বর্তমান ব্যালেন্স:": "💳 Current balance:",
  "📊 অ্যানালিটিক্স দেখো": "📊 View Analytics",
  "📊 সব সময় — কোন খাত থেকে কত কয়েন": "📊 All time — how many coins from which source",
  "📢 সবাইকে পাঠাও": "📢 Send to everyone",
  "📱 app-এ আছে": "📱 is in the app",
  "📲 এই নম্বরে টাকা পাঠাও (Send Money):": "📲 Send money to this number (Send Money):",
  "🔄 প্রতি ১ মিনিটে update হয়": "🔄 Updates every 1 minute",
  "🔍 নাম বা ইমেইল খুঁজো...": "🔍 Search name or email...",
  "🕒 গত ১ দিন": "🕒 Last 1 day",
  "🕒 গত ১ দিন (২৪ ঘণ্টা)": "🕒 Last 1 day (24 hours)",
  "🚫 অ্যাডমিন ব্যালেন্স 0": "🚫 Admin balance 0",
  "↩️ অ্যাডমিন কয়েন ফেরত": "↩️ Admin coins returned",
  "🪙 অ্যাডমিন কয়েন দিয়েছে": "🪙 Admin gave coins",
  "🛍️ অর্ডার টাস্ক — কাজ করে কয়েন আয় করুন": "🛍️ Order tasks — work and earn coins",
  "🛡️ অ্যাডমিন প্যানেল": "🛡️ Admin Panel",
  "🛡️ বেশি টাকার লোভ দেখানো সাইট ভুয়া — SottoEarn বিশ্বাসের সাইট ✅ আয় কম, কিন্তু সত্যি আয়": "🛡️ Sites promising big money are fake — SottoEarn is a trusted site ✅ Small earnings, but real earnings",
  "🪙 কাটা কয়েন:": "🪙 Coins deducted:",
  "(২০ টাকা)": "(20 taka)",
  "For You ফিড": "For You feed",
  "Gold হতে বাকি:": "To reach Gold:",
  "approve হয়েছে।": "approved.",
  "deposit approve হয়েছে।": "deposit approved.",
  "deposit reject হয়েছে।": "deposit rejected.",
  "reject হয়েছে। আবার চেষ্টা করো।": "rejected. Try again.",
  "withdrawal approve হয়েছে। টাকা পাঠানো হয়েছে।": "withdrawal approved. Money sent.",
  "withdrawal reject হয়েছে।": "withdrawal rejected.",
  "অর্ডার complete হয়েছে।": "order completed.",
  "অর্ডার বাতিল হয়েছে।": "order cancelled.",
  "অ্যাড স্কিপ >>": "Skip Ad >>",
  "অ্যানালিটিক্স": "Analytics",
  "আনব্লক": "Unblock",
  "আয়": "Earnings",
  "আয় কম, কিন্তু সত্যি আয়": "small earnings, but real earnings",
  "এনগেজমেন্ট বিবরণ": "Engagement Details",
  "কয়েন কাটা হয়েছে।": "coins deducted.",
  "কয়েন জমা": "coins deposit",
  "কয়েন দেওয়া হয়েছে।": "coins given.",
  "কয়েন পেয়েছো।": "coins received.",
  "কয়েন ফেরত দেওয়া হয়েছে।": "coins refunded.",
  "কাজ approve হয়েছে।": "work approved.",
  "টাকা": "taka",
  "তোমার টাস্ক": "Your task",
  "নন-ফলোয়ার": "Non-followers",
  "পারফরম্যান্স": "Performance",
  "পেয়েছো": "got",
  "পোস্ট অ্যানালিটিক্স": "Post Analytics",
  "প্রতিটা পেমেন্ট আসল": "every payment is genuine",
  "প্রোফাইল এডিট": "Edit Profile",
  "প্রোফাইল রিপোর্ট": "Report profile",
  "ফলোয়িং ফিড": "Following feed",
  "বন্ধু": "friend",
  "বন্ধুকে": "friend",
  "বন্ধুরা": "friends",
  "বাতিল করো": "Cancel",
  "বায়ো": "Bio",
  "ব্লক": "Block",
  "মনিটাইজেশনের শর্ত": "Monetization Criteria",
  "রিপ্লাই": "Reply",
  "লোকেশন": "Location",
  "সবচেয়ে": "most",
  "সবাই": "everyone",
  "সবার": "everyone's",
  "সময়ের সাথে ভিউ": "Views over time",
  "স্কিপ হবে": "Skip in",
  "তোমার": "Your",
  "কাজ": "work",
  "Cover আপলোড হয়নি, আবার চেষ্টা করো": "Cover upload failed, try again",
  "টাকার পরিমাণ": "Amount",
  "কমপক্ষে": "minimum",
  "তুলতে পারবে": "can withdraw",
  "Binance এ": "On Binance",
};
const BN_EN_KEYS = Object.keys(BN_EN).sort((a, b) => b.length - a.length);
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
function toBnNum(n) { return String(n).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]); }
function bnDigitsToEn(str) { return String(str).replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d))); }
const bnEnCache = new Map();
function bnToEn(str) {
  try {
    if (typeof str !== 'string') return str;
    const hit = bnEnCache.get(str);
    if (hit !== undefined) return hit;
    let out = str;
    // Online subtitle: 'এখন 1 জন অনলাইন আছেন...' -> '1 people are online now...'
    out = out.replace(/এখন\s+([0-9০-৯]+)\s+জন অনলাইন আছেন। কারো কার্ডে ক্লিক করলে তার প্রোফাইল দেখা যাবে।/g, (m, d) => bnDigitsToEn(d) + ' people are online now. Tap a card to see their profile.');
    out = out.replace(/(আপনার|তোমার) পোস্টে লাইক দি[^\s]*েছে[ন]?/g, 'liked your post');
    out = out.replace(/(আপনার|তোমার) পোস্টে কমেন্ট করেছে[ন]?/g, 'commented on your post');
    out = out.replace(/(আপনাকে|তোমাকে) ফলো করেছে[ন]?/g, 'followed you');
    out = out.replace(/(আপনার|তোমার) story তে reply দি[^\s]*েছে[ন]?/g, 'replied to your story');
    out = out.replace(/(আপনার|তোমার) কমেন্টে reply দি[^\s]*েছে[ন]?/g, 'replied to your comment');
    out = out.replace(/তোমার referral verified হ[^\s]*েছে।/g, 'Your referral is verified.');
    out = out.replace(/([0-9]+) coins পে[^\s]*েছো।/g, '$1 coins received.');
    for (const k of BN_EN_KEYS) {
      if (out.includes(k)) out = out.split(k).join(BN_EN[k]);
    }
    // Dynamic Binance min (live dollar rate) — number bodlay, tai pattern replace
    out = out.replace(/টাকার পরিমাণ \(কমপক্ষে ৳([০-৯0-9]+) = \$1\)/g, (m, d) => 'Amount (minimum ৳' + bnDigitsToEn(d) + ' = $1)');
    out = out.replace(/Binance এ কমপক্ষে ৳([০-৯0-9]+) \(\$1\) তুলতে পারবে/g, (m, d) => 'Minimum Binance withdrawal is ৳' + bnDigitsToEn(d) + ' ($1)');
    out = bnDigitsToEn(out);
    if (bnEnCache.size > 2000) bnEnCache.clear();
    bnEnCache.set(str, out);
    return out;
  } catch (e) { return str; }
}
const i18nOrig = new WeakMap();
const i18nLast = new WeakMap();
function i18nWalk(root, fn) {
  // Pura walk try/catch e: ekta node e problem holeo page blank hobe na.
  try {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        try {
          const p = n.parentElement;
          if (!p || typeof p.closest !== 'function' || p.closest('[data-no-i18n]') || p.tagName === 'SCRIPT' || p.tagName === 'STYLE') return NodeFilter.FILTER_REJECT;
          return /[\u0980-\u09FF]/.test(n.nodeValue || '') || i18nOrig.has(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        } catch (e) { return NodeFilter.FILTER_REJECT; }
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    // NOTE: nodes.forEach(fn) dile forEach index ke 2nd arg hisabe pathay,
    // fn(node, attr) te attr=index hoye attribute branch e crash korto.
    // Tai arrow diye wrap + per-node try/catch.
    nodes.forEach((n) => { try { fn(n); } catch (e) {} });
    root.querySelectorAll('[placeholder],[aria-label],[title]').forEach((el) => {
      try {
        if (typeof el.closest === 'function' && el.closest('[data-no-i18n]')) return;
        ['placeholder', 'aria-label', 'title'].forEach((attr) => { try { fn(el, attr); } catch (e) {} });
      } catch (e) {}
    });
  } catch (e) { /* walk fail hole Bangla tei thakbe, page cholbe */ }
}
let i18nObs = null;
let i18nApplying = false;
function i18nObserve() {
  try {
    if (!i18nObs || typeof document === 'undefined' || !document.body) return;
    // Shudhu childList: nijer text/attribute change (characterData/attributes)
    // observe korle observer nijeke trigger kore loop/freeze korte pare.
    // Notun page/content ashle childList diyei dhora pore.
    i18nObs.observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
}
function applyLang(lang) {
  if (i18nApplying) return;
  if (typeof document === 'undefined' || !document.body) return;
  i18nApplying = true;
  try { if (i18nObs) i18nObs.disconnect(); } catch (e) {}
  try {
  if (lang === 'en') {
    i18nWalk(document.body, (node, attr) => {
      if (typeof attr === 'string') {
        const cur = node.getAttribute(attr);
        if (!cur) return;
        const key = attr;
        let rec = i18nOrig.get(node);
        if (!rec) { rec = {}; i18nOrig.set(node, rec); }
        let last = i18nLast.get(node);
        if (!last) { last = {}; i18nLast.set(node, last); }
        if (last[key] === cur) return;
        rec[key] = cur;
        const t = bnToEn(cur);
        if (t !== cur) { last[key] = t; node.setAttribute(attr, t); }
      } else {
        const cur = node.nodeValue;
        if (i18nLast.get(node) === cur) return;
        i18nOrig.set(node, cur);
        const t = bnToEn(cur);
        if (t !== cur) { i18nLast.set(node, t); node.nodeValue = t; }
      }
    });
  } else {
    i18nWalk(document.body, (node, attr) => {
      if (typeof attr === 'string') {
        const rec = i18nOrig.get(node);
        const last = i18nLast.get(node);
        if (rec && rec[attr] != null && last && node.getAttribute(attr) === last[attr]) node.setAttribute(attr, rec[attr]);
      } else {
        const orig = i18nOrig.get(node);
        if (typeof orig === 'string' && node.nodeValue === i18nLast.get(node)) node.nodeValue = orig;
      }
    });
  }
  } catch (e) { /* translate fail hole page Bangla tei thakbe, blank hobe na */ }
  i18nApplying = false;
  if (lang === 'en') i18nObserve();
}
// ===== /Bangla/English toggle =====

// Blue verification tick — admin panel theke deya hoy (profiles.is_verified)
// Professional scalloped seal (X/Facebook style): SVG path, blue gradient,
// majhe sada check, halka shadow. Sob jaygay ei ek component use hoy.
function BlueTick({ size = 17, grey = false, label = false }) {
  const gid = 'btg' + useId().replace(/[^a-zA-Z0-9]/g, '');
  // 12-lobe scalloped seal path (viewBox 24x24): valley theke shuru,
  // prottek lobe quadratic curve diye peak ghure porer valley te jay.
  const lobes = 12, cx = 12, cy = 12, R = 11.1, r = 9.3;
  let d = '';
  for (let i = 0; i < lobes; i++) {
    const a0 = (i / lobes) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 0.5) / lobes) * Math.PI * 2 - Math.PI / 2;
    const a2 = ((i + 1) / lobes) * Math.PI * 2 - Math.PI / 2;
    const vx = (cx + r * Math.cos(a0)).toFixed(2), vy = (cy + r * Math.sin(a0)).toFixed(2);
    const px = (cx + R * Math.cos(a1)).toFixed(2), py = (cy + R * Math.sin(a1)).toFixed(2);
    const ex = (cx + r * Math.cos(a2)).toFixed(2), ey = (cy + r * Math.sin(a2)).toFixed(2);
    d += (i === 0 ? `M${vx} ${vy}` : '') + `Q${px} ${py} ${ex} ${ey}`;
  }
  d += 'Z';
  const px = Math.round(size * (label ? 0.82 : 1.08));
  const badge = (
    <span title="Verified" aria-label="ভেরিফাইড" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: px, height: px, flexShrink: 0, verticalAlign: '-0.14em', marginLeft: 1, lineHeight: 0 }}>
      <svg width={px} height={px} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', filter: grey ? 'drop-shadow(0 1px 2px rgba(75,85,99,0.4))' : 'drop-shadow(0 1px 2px rgba(29,155,240,0.45))' }}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            {grey ? (
              <>
                <stop offset="0%" stopColor="#c3cad4" />
                <stop offset="55%" stopColor="#8b95a5" />
                <stop offset="100%" stopColor="#5f6b7a" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#4cc3ff" />
                <stop offset="52%" stopColor="#1d9bf0" />
                <stop offset="100%" stopColor="#1a6fe0" />
              </>
            )}
          </linearGradient>
        </defs>
        <path d={d} fill={`url(#${gid})`} />
        <ellipse cx="9" cy="6.4" rx="5.2" ry="2.6" fill="#fff" opacity="0.16" transform="rotate(-24 9 6.4)" />
        <path d="M7.4 12.6 L10.6 15.7 L16.8 8.6" fill="none" stroke="#fff" strokeWidth="2.55" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
  if (!label) return badge;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0, background: '#ffffff', border: '1px solid ' + (grey ? '#9ca3af' : '#1d9bf0'), borderRadius: 999, padding: '2px 8px 2px 3px', verticalAlign: 'middle', transform: 'translateY(2px)', boxShadow: '0 1px 5px rgba(0,0,0,0.22)' }}>
      {badge}
      <span style={{ color: grey ? '#4b5563' : '#0369a1', fontSize: Math.min(11, Math.max(10, Math.round(size * 0.58))), fontWeight: 900, lineHeight: 1.2, letterSpacing: 0.1 }}>ভেরিফাইড</span>
    </span>
  );
}

// Profile frame premium — metallic gradient ring (ghure), glow animation,
// sparkle, Gold/Silver crown, Verified hole nil ring + niche badge.
const FRAME_CSS = `
@keyframes sottoFrameSpin { to { transform: rotate(360deg); } }
@keyframes sottoFrameGlow { 0%,100% { opacity:.55; transform:scale(1); } 50% { opacity:1; transform:scale(1.07); } }
@keyframes sottoSparkle { 0%,100% { opacity:0; transform:scale(.4) rotate(0deg); } 50% { opacity:1; transform:scale(1.15) rotate(35deg); } }
@keyframes sottoCrown { 0%,100% { transform:translateX(-50%) rotate(-9deg) translateY(0); } 50% { transform:translateX(-50%) rotate(-4deg) translateY(-2px); } }
.sotto-frame-ring { animation: sottoFrameSpin 7s linear infinite; }
.sotto-frame-halo { animation: sottoFrameGlow 2.6s ease-in-out infinite; }
.sotto-frame-sparkle { animation: sottoSparkle 2.2s ease-in-out infinite; }
.sotto-frame-crown { animation: sottoCrown 3s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .sotto-frame-ring,.sotto-frame-halo,.sotto-frame-sparkle,.sotto-frame-crown { animation:none !important; }
}`;
function AvatarFrame({ src, name = '', size = 52, level = 'Free', verified = false, blur = false, fallback = null, style = {} }) {
  const isCrown = level === 'Crown';
  const isGold = level === 'Gold' || isCrown;
  const isSilver = level === 'Silver';
  const verifiedPad = verified ? Math.max(2, Math.round(size * 0.05)) : 0;
  const framePad = isGold || isSilver ? Math.max(3, Math.round(size * 0.075)) : Math.max(2, Math.round(size * 0.05));
  const inset = verifiedPad + framePad;
  const metallic = isCrown
    ? 'conic-gradient(from 0deg,#4c1d95,#7c3aed 18%,#facc15 38%,#ffffff 50%,#a855f7 68%,#f59e0b 86%,#4c1d95)'
    : isGold
    ? 'conic-gradient(from 0deg,#78350f,#b45309 10%,#f59e0b 22%,#fff7cc 34%,#facc15 46%,#92400e 58%,#fde68a 70%,#d97706 82%,#fef3c7 92%,#78350f)'
    : isSilver
      ? 'conic-gradient(from 0deg,#334155,#94a3b8 12%,#ffffff 26%,#cbd5e1 40%,#f8fafc 52%,#64748b 64%,#e2e8f0 78%,#ffffff 90%,#334155)'
      : 'conic-gradient(from 0deg,#064e3b,#059669 22%,#a7f3d0 42%,#10b981 58%,#065f46 78%,#6ee7b7 92%,#064e3b)';
  const haloBg = verified
    ? 'radial-gradient(circle,rgba(56,189,248,.85),rgba(29,155,240,.35) 55%,transparent 72%)'
    : isGold
      ? 'radial-gradient(circle,rgba(250,204,21,.9),rgba(245,158,11,.4) 55%,transparent 72%)'
      : isSilver
        ? 'radial-gradient(circle,rgba(226,232,240,.9),rgba(148,163,184,.4) 55%,transparent 72%)'
        : 'radial-gradient(circle,rgba(52,211,153,.65),rgba(16,185,129,.25) 55%,transparent 72%)';
  const sparkleColor = isGold ? '#fde68a' : isSilver ? '#f1f5f9' : '#a7f3d0';
  const sparkles = size >= 44 ? [
    { top: '-4%', right: '6%', delay: '0s', scale: 1 },
    { top: '34%', left: '-7%', delay: '.7s', scale: .75 },
    { bottom: '8%', right: '-6%', delay: '1.3s', scale: .85 },
  ] : [];
  return (
    <span
      title={(verified ? 'Verified · ' : '') + (level || 'Free') + ' frame'}
      style={{ position: 'relative', width: size, height: size, flexShrink: 0, display: 'inline-block', ...style }}
    >
      <span aria-hidden="true" className="sotto-frame-halo" style={{ position: 'absolute', inset: -Math.max(4, Math.round(size * 0.09)), borderRadius: '50%', background: haloBg, filter: 'blur(5px)', pointerEvents: 'none' }} />
      {verified && (
        <span aria-hidden="true" className="sotto-frame-ring" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'conic-gradient(from 0deg,#075985,#0ea5e9 18%,#e0f2fe 34%,#1d9bf0 52%,#0369a1 68%,#7dd3fc 84%,#075985)', boxShadow: '0 0 12px rgba(29,155,240,.75), inset 0 1px 2px rgba(255,255,255,.9)', pointerEvents: 'none' }} />
      )}
      <span aria-hidden="true" className="sotto-frame-ring" style={{ position: 'absolute', inset: verifiedPad, borderRadius: '50%', background: metallic, boxShadow: isGold ? '0 0 14px rgba(250,204,21,.65), inset 0 1px 2px rgba(255,255,255,.95), inset 0 -2px 4px rgba(0,0,0,.3)' : isSilver ? '0 0 11px rgba(203,213,225,.7), inset 0 1px 2px rgba(255,255,255,.95), inset 0 -2px 4px rgba(0,0,0,.28)' : '0 4px 12px rgba(6,95,70,.35), inset 0 1px 2px rgba(255,255,255,.8)', pointerEvents: 'none' }} />
      <span style={{
        position: 'absolute', inset, borderRadius: '50%', overflow: 'hidden', display: 'flex',
        alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
        border: '1.5px solid rgba(255,255,255,.95)', background: blur ? '#e5e7eb' : 'linear-gradient(135deg,#f59e0b,#ef4444)',
        color: blur ? '#6b7280' : '#fff', fontSize: Math.max(13, Math.round(size * 0.36)), fontWeight: 900,
        lineHeight: 1, textShadow: '0 1px 3px rgba(0,0,0,.35)',
      }}>
        {src
          ? <img src={src} alt={name || ''} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: blur ? 'blur(7px) grayscale(1)' : undefined, transform: blur ? 'scale(1.4)' : undefined }} />
          : (fallback || (name || 'ই').charAt(0))}
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'linear-gradient(155deg,rgba(255,255,255,.28),transparent 42%)', pointerEvents: 'none' }} />
      </span>
      {(isGold || isSilver) && size >= 44 && (
        <span aria-hidden="true" className="sotto-frame-crown" style={{ position: 'absolute', top: -Math.round(size * (isCrown ? 0.30 : 0.17)), left: '50%', fontSize: Math.round(size * (isCrown ? 0.52 : 0.3)), lineHeight: 1, filter: isCrown ? 'drop-shadow(0 0 10px rgba(250,204,21,.95)) drop-shadow(0 4px 6px rgba(76,29,149,.8))' : isSilver ? 'grayscale(1) brightness(1.55) drop-shadow(0 3px 4px rgba(51,65,85,.6))' : 'drop-shadow(0 3px 5px rgba(120,53,15,.65))', pointerEvents: 'none', zIndex: 2 }}>👑</span>
      )}
      {sparkles.map((sp, i) => (
        <span key={i} aria-hidden="true" className="sotto-frame-sparkle" style={{ position: 'absolute', top: sp.top, bottom: sp.bottom, left: sp.left, right: sp.right, color: sparkleColor, fontSize: Math.round(size * 0.2 * sp.scale), lineHeight: 1, textShadow: '0 0 7px ' + sparkleColor + ', 0 1px 2px rgba(0,0,0,.35)', animationDelay: sp.delay, pointerEvents: 'none', zIndex: 2 }}>✦</span>
      ))}
      {isCrown && size >= 44 && (<span aria-hidden="true" style={{ position: 'absolute', left: '50%', bottom: -Math.max(7, Math.round(size * 0.11)), transform: 'translateX(-50%)', zIndex: 4, whiteSpace: 'nowrap', background: 'linear-gradient(135deg,#7c3aed,#facc15)', border: '2px solid #fff', borderRadius: 999, padding: '1px 8px', color: '#fff', fontSize: size >= 72 ? 11 : 9, fontWeight: 1000, boxShadow: '0 3px 9px rgba(124,58,237,.6)', pointerEvents: 'none' }}>👑 Crown</span>)}
      {verified && !isCrown && size >= 44 && (
        <span aria-hidden="true" style={{ position: 'absolute', left: '50%', bottom: -Math.max(7, Math.round(size * 0.11)), transform: 'translateX(-50%)', zIndex: 3, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap', background: 'linear-gradient(145deg,#38bdf8,#1d9bf0 55%,#0369a1)', border: '2px solid #fff', borderRadius: 999, padding: size >= 72 ? '2px 9px' : '1px 6px', color: '#fff', fontSize: size >= 72 ? 11 : 9, fontWeight: 1000, lineHeight: 1.25, boxShadow: '0 3px 9px rgba(3,105,161,.6)', pointerEvents: 'none' }}>
          ✓{size >= 72 ? ' Verified' : ''}
        </span>
      )}
    </span>
  );
}

// ===== Professional features (2026-12-17): empty state, check-in, FAQ, terms =====
function EmptyState({ icon = '📭', title, sub }) {
  return (
    <div style={{ textAlign: 'center', padding: '30px 18px', borderRadius: 20, background: 'linear-gradient(160deg,#f0fdf4,#ecfdf5 55%,#fefce8)', border: '1.5px dashed #6ee7b7', boxShadow: 'inset 0 1px 0 #fff, 0 6px 18px rgba(6,95,70,.08)', margin: '12px 0' }}>
      <div style={{ width: 64, height: 64, margin: '0 auto 10px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, background: 'linear-gradient(145deg,#ffffff,#d1fae5)', border: '1px solid #a7f3d0', boxShadow: '0 8px 20px rgba(6,95,70,.15)' }}>{icon}</div>
      <strong style={{ display: 'block', color: '#065f46', fontSize: 16 }}>{title}</strong>
      {sub && <p style={{ margin: '6px 0 0', color: '#4b5563', fontSize: 13.5, lineHeight: 1.55 }}>{sub}</p>}
    </div>
  );
}
const CHECKIN_REWARDS = [2, 2, 2, 2, 2, 2, 2];
async function sendChromePush(subs, title, message) {
  try {
    if (!subs || !subs.length) return;
    await fetch('https://sottoearn-welcome.hasanmiahasan7777.workers.dev/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, message, subs }) });
  } catch (e) {}
}

function CheckinCalendar({ status, claiming, onClaim, msg }) {
  const streak = status?.streak_day || 0;
  const claimedToday = !!status?.claimed_today;
  const nextDay = claimedToday ? streak : (streak % 7) + 1;
  return (
    <section style={{ position: 'relative', overflow: 'hidden', borderRadius: 22, padding: '18px 16px', marginBottom: 14, background: 'linear-gradient(155deg,#022c22,#064e3b 55%,#065f46)', border: '1.5px solid rgba(250,204,21,.55)', boxShadow: '0 16px 36px rgba(2,44,34,.35), inset 0 1px 0 rgba(255,255,255,.15)', color: '#fff' }}>
      <div style={{ position: 'absolute', top: -60, right: -40, width: 170, height: 170, borderRadius: '50%', background: 'radial-gradient(circle, rgba(250,204,21,.32), rgba(250,204,21,0) 68%)', pointerEvents: 'none' }} />
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <strong style={{ fontSize: 18, display: 'flex', alignItems: 'center', gap: 8 }}>📅 প্রতিদিন চেক-ইন</strong>
          <small style={{ color: '#a7f3d0', fontSize: 12.5 }}>প্রতিদিন চেক-ইন করলেই ২ কয়েন বোনাস</small>
        </div>
        <span style={{ padding: '5px 12px', borderRadius: 999, background: 'linear-gradient(135deg,#f59e0b,#fde68a,#facc15)', color: '#451a03', fontSize: 12.5, fontWeight: 900, boxShadow: '0 4px 14px rgba(250,204,21,.5)' }}>🔥 {toBnNum(streak)} দিন</span>
      </div>
      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 6, marginTop: 14 }}>
        {CHECKIN_REWARDS.map((r, i) => {
          const day = i + 1;
          const done = claimedToday ? day <= streak : day < nextDay;
          const isNext = !claimedToday && day === nextDay;
          return (
            <div key={day} style={{ textAlign: 'center', padding: '9px 2px', borderRadius: 14, background: done ? 'linear-gradient(150deg,#f59e0b,#facc15)' : isNext ? 'rgba(250,204,21,.22)' : 'rgba(255,255,255,.08)', border: isNext ? '2px solid #facc15' : '1px solid rgba(255,255,255,.18)', boxShadow: done ? '0 6px 16px rgba(245,158,11,.45)' : isNext ? '0 0 16px rgba(250,204,21,.55)' : 'none', color: done ? '#451a03' : '#ecfdf5' }}>
              <div style={{ fontSize: 15, lineHeight: 1.1 }}>{done ? '✓' : day === 7 ? '👑' : '🪙'}</div>
              <div style={{ fontSize: 12.5, fontWeight: 900, marginTop: 3 }}>{toBnNum(r)}</div>
              <div style={{ fontSize: 10, opacity: .85 }}>দিন {toBnNum(day)}</div>
            </div>
          );
        })}
      </div>
      <button onClick={onClaim} disabled={claiming || claimedToday || !status} style={{ position: 'relative', width: '100%', marginTop: 14, padding: '13px 16px', borderRadius: 14, border: 'none', cursor: claimedToday ? 'default' : 'pointer', fontSize: 15.5, fontWeight: 900, color: claimedToday ? '#a7f3d0' : '#451a03', background: claimedToday ? 'rgba(255,255,255,.12)' : 'linear-gradient(135deg,#f59e0b,#fde68a 55%,#facc15)', boxShadow: claimedToday ? 'none' : '0 10px 24px rgba(245,158,11,.5)' }}>
        {!status ? 'লোড হচ্ছে...' : claiming ? 'নেওয়া হচ্ছে...' : claimedToday ? '✓ আজকের চেক-ইন নেওয়া হয়েছে' : `🎁 আজকের চেক-ইন নাও (+${toBnNum(CHECKIN_REWARDS[nextDay - 1])} কয়েন)`}
      </button>
      {msg && <p style={{ position: 'relative', margin: '10px 0 0', textAlign: 'center', color: '#fde68a', fontWeight: 800, fontSize: 14 }}>{msg}</p>}
    </section>
  );
}
const FAQ_ITEMS = [
  ['🪙 কয়েন কিভাবে আয় করবো?', 'গেম খেললে ১ মিনিটে ১ কয়েন, টাস্ক শেষ করলে কয়েন, ভিডিও অ্যাড দেখলে প্রতি অ্যাডে ১ কয়েন, প্রতিদিন চেক-ইন ও লাকি স্পিনে ফ্রি কয়েন, আর বন্ধুকে রেফার করলে বোনাস পাবে।'],
  ['💸 কত কয়েনে কত টাকা? উত্তোলন কিভাবে?', '১০ কয়েন = ১ টাকা। কমপক্ষে ২০ টাকা হলেই বিকাশ/নগদ/মোবাইল রিচার্জে উত্তোলন করতে পারবে, ফি ২%। Binance-এ কমপক্ষে $1 সমান টাকা লাগবে। উত্তোলন অ্যাডমিন অনুমোদন করলে টাকা পাঠানো হয়।'],
  ['📋 টাস্কের কয়েন কখন পাবো?', 'টাস্কের প্রমাণ (স্ক্রিনশট) জমা দিলে অ্যাডমিন যাচাই করে অনুমোদন দিলে কয়েন ব্যালেন্সে যোগ হবে। ভুল বা নকল প্রমাণ দিলে টাস্ক বাতিল হতে পারে।'],
  ['🎡 লাকি স্পিন কয়বার ঘুরানো যায়?', 'প্রতি ২৪ ঘণ্টায় ৩ বার ফ্রি স্পিন। সর্বোচ্চ ১০ কয়েন পর্যন্ত জিততে পারবে।'],
  ['👥 রেফার করলে কত পাবো?', 'তোমার লিংকে বন্ধু যোগ দিয়ে Verified হলে (৩ দিন লগইন + ৩টি অনুমোদিত টাস্ক) তুমি ৫০ কয়েন পাবে। বন্ধুও স্বাগত বোনাস পাবে।'],
  ['📅 প্রতিদিন চেক-ইন কি?', 'প্রতিদিন অ্যাপে এসে চেক-ইন নিলে প্রতিদিন ২ কয়েন বোনাস পাবে।'],
  ['✔️ Verified ব্যাজ কিভাবে পাবো?', 'Verified ব্যাজ অ্যাডমিন দেয়। নিয়মিত সক্রিয় থাকো, সঠিকভাবে টাস্ক করো — অ্যাডমিন যোগ্য মনে করলে ব্যাজ দেবে।'],
  ['💬 সমস্যা হলে কোথায় বলবো?', 'মেনু থেকে লাইভ সাপোর্টে মেসেজ পাঠাও। সাপোর্ট টিম রিপ্লাই করবে।'],
];
function FaqPage() {
  const [open, setOpen] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
      {FAQ_ITEMS.map(([q, a], i) => (
        <div key={q} style={{ borderRadius: 18, background: 'linear-gradient(160deg,#ffffff,#f0fdf4)', border: open === i ? '1.5px solid #facc15' : '1px solid #d1fae5', boxShadow: open === i ? '0 10px 26px rgba(6,95,70,.14)' : '0 4px 14px rgba(6,95,70,.07)', overflow: 'hidden' }}>
          <button onClick={() => setOpen(open === i ? -1 : i)} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '15px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 15.5, fontWeight: 900, color: '#064e3b' }}>
            <span>{q}</span><span style={{ color: '#b45309', fontSize: 18 }}>{open === i ? '−' : '+'}</span>
          </button>
          {open === i && <p style={{ margin: 0, padding: '0 16px 16px', color: '#374151', fontSize: 14.5, lineHeight: 1.65 }}>{a}</p>}
        </div>
      ))}
    </div>
  );
}
function TermsPage() {
  const secs = [
    ['১. অ্যাকাউন্ট', 'একজন ব্যক্তি একটি অ্যাকাউন্ট ব্যবহার করবে। ভুয়া তথ্য, একাধিক অ্যাকাউন্ট বা অন্যের অ্যাকাউন্ট ব্যবহার করলে অ্যাকাউন্ট সীমিত (Limited) বা বন্ধ হতে পারে।'],
    ['২. কয়েন ও আয়', '১০ কয়েন = ১ টাকা। গেম, টাস্ক, অ্যাড, স্পিন, চেক-ইন ও রেফারেল থেকে কয়েন আয় হয়। বট, অটো-ক্লিক বা প্রতারণামূলক উপায়ে কয়েন নিলে তা বাতিল হবে।'],
    ['৩. উত্তোলন', 'কমপক্ষে ২০ টাকা (Binance-এ $1 সমান) উত্তোলন করা যায়, ফি ২%। ভুল নম্বর দিলে টাকা হারালে SottoEarn দায়ী নয়। অ্যাডমিন যাচাই করে পেমেন্ট পাঠায়, সময় লাগতে পারে।'],
    ['৪. টাস্ক ও অর্ডার', 'টাস্কে সঠিক প্রমাণ দিতে হবে। সার্ভিস অর্ডারে কয়েন কাটা হয়; কাজ সম্পন্ন না হলে অ্যাডমিন সিদ্ধান্ত অনুযায়ী কয়েন ফেরত হতে পারে।'],
    ['৫. লেভেল ও ব্যাজ', 'প্রথম অনুমোদিত উত্তোলনে Silver, ২০ টাকা বা বেশি জমা করলে Gold লেভেল হয়। Verified ব্যাজ অ্যাডমিনের সিদ্ধান্তে দেওয়া হয়।'],
    ['৬. গোপনীয়তা', 'তোমার নাম, ইমেইল, ফোন ও পেমেন্ট নম্বর শুধু অ্যাকাউন্ট ও পেমেন্টের কাজে ব্যবহার হয়, তৃতীয় পক্ষের কাছে বিক্রি হয় না। পেমেন্ট টিকারে নম্বর আংশিক ঢাকা (01*********) দেখানো হয়। মেসেজ শুধু দুই ব্যবহারকারীর মধ্যে থাকে।'],
    ['৭. বিজ্ঞাপন', 'অ্যাপে তৃতীয় পক্ষের বিজ্ঞাপন দেখানো হয়। বিজ্ঞাপনের পণ্য/সেবার দায় বিজ্ঞাপনদাতার।'],
    ['৮. পরিবর্তন', 'SottoEarn যেকোনো সময় নিয়ম, রিওয়ার্ড বা ফি পরিবর্তন করতে পারে। বড় পরিবর্তন অ্যাপে জানানো হবে।'],
  ];
  return (
    <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
      {secs.map(([t, b]) => (
        <div key={t} style={{ borderRadius: 18, padding: '15px 16px', background: 'linear-gradient(160deg,#ffffff,#f0fdf4)', border: '1px solid #d1fae5', boxShadow: '0 4px 14px rgba(6,95,70,.07)' }}>
          <strong style={{ color: '#064e3b', fontSize: 15.5 }}>{t}</strong>
          <p style={{ margin: '7px 0 0', color: '#374151', fontSize: 14.5, lineHeight: 1.65 }}>{b}</p>
        </div>
      ))}
    </div>
  );
}
function ContactPage() {
  const [copied, setCopied] = useState(false);
  const copyEmail = async () => {
    const email = 'mdhasanmdhasan665@gmail.com';
    let ok = false;
    try { await navigator.clipboard.writeText(email); ok = true; } catch (e) { ok = false; }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = email; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
    }
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 22, padding: '22px 18px', background: 'linear-gradient(155deg,#022c22,#064e3b 60%,#065f46)', border: '1.5px solid rgba(250,204,21,.55)', boxShadow: '0 16px 36px rgba(2,44,34,.35), inset 0 1px 0 rgba(255,255,255,.15)', color: '#fff', textAlign: 'center' }}>
        <div style={{ fontSize: 44, lineHeight: 1 }}>📧</div>
        <h3 style={{ margin: '10px 0 8px', fontSize: 21, fontWeight: 900, color: '#fde68a' }}>স্পন্সরশিপ ও বিজ্ঞাপন</h3>
        <p style={{ margin: '0 auto', maxWidth: 420, color: '#d1fae5', fontSize: 14.5, lineHeight: 1.65 }}>SottoEarn-এ স্পন্সরশিপ, বিজ্ঞাপন বা যেকোনো ব্যবসায়িক কাজের জন্য নিচের ইমেইলে যোগাযোগ করুন। আমরা যত দ্রুত সম্ভব উত্তর দেব।</p>
        <p style={{ margin: '18px 0 6px', color: '#a7f3d0', fontSize: 12.5, fontWeight: 900, letterSpacing: '.12em', textTransform: 'uppercase' }}>আমাদের ইমেইল</p>
        <p onClick={copyEmail} style={{ margin: '0 auto', display: 'inline-block', maxWidth: '100%', padding: '10px 14px', borderRadius: 999, background: 'rgba(0,0,0,.55)', border: '1.5px solid #FFD700', color: '#FFD700', fontSize: 16.5, fontWeight: 1000, letterSpacing: '0', wordBreak: 'break-all', textShadow: '0 1px 2px rgba(0,0,0,.8)', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>mdhasanmdhasan665@gmail.com</p>
        <p style={{ margin: '8px 0 0', color: copied ? '#4ade80' : '#a7f3d0', fontSize: 13, fontWeight: 800 }}>{copied ? 'কপি হয়েছে ✓' : 'ট্যাপ করে কপি করুন'}</p>
        <a href="mailto:mdhasanmdhasan665@gmail.com" style={{ display: 'block', marginTop: 18, padding: '15px 16px', borderRadius: 999, background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 16.5, fontWeight: 1000, textDecoration: 'none', boxShadow: '0 10px 26px rgba(245,158,11,.45)' }}>📧 ইমেইল পাঠান</a>
      </div>
      <p style={{ margin: '14px 4px 0', color: '#6b7280', fontSize: 13.5, lineHeight: 1.6, textAlign: 'center' }}>সাধারণ সাহায্যের জন্য মেনু থেকে লাইভ সাপোর্টে মেসেজ পাঠান।</p>
    </div>
  );
}

// ===== Weekly leaderboard / achievements / coin graph (2026-12-17) =====
const darkCard = { position: 'relative', overflow: 'hidden', marginTop: 16, padding: 18, borderRadius: 22, background: 'linear-gradient(155deg,#022c22,#064e3b 60%,#065f46)', border: '1.5px solid rgba(250,204,21,.55)', boxShadow: '0 16px 36px rgba(2,44,34,.35), inset 0 1px 0 rgba(255,255,255,.15)', color: '#fff' };


// ===== Follow system (2026-12-17) =====
function FollowButton({ userId, following = false, count = null, compact = false, full = false, onChange = null }) {
  const [isF, setIsF] = useState(!!following);
  const [cnt, setCnt] = useState(count == null ? null : Number(count) || 0);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!busy) { setIsF(!!following); if (count != null) setCnt(Number(count) || 0); } }, [following, count, userId]);
  if (!userId) return null;
  async function toggle(e) {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    if (busy) return;
    const prevF = isF; const prevC = cnt;
    setBusy(true); setIsF(!prevF);
    if (cnt != null) setCnt(Math.max(0, cnt + (prevF ? -1 : 1)));
    try {
      const { data, error } = await supabase.rpc('toggle_follow', { p_user_id: userId });
      if (error || !data?.success) throw new Error('follow failed');
      setIsF(!!data.is_following);
      if (data.follower_count != null) setCnt(Number(data.follower_count) || 0);
      if (onChange) onChange(!!data.is_following, Number(data.follower_count) || 0);
    } catch (err) { setIsF(prevF); setCnt(prevC); }
    setBusy(false);
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, flexShrink: 0, ...(full ? { flex: 1 } : {}) }}>
      <button onClick={toggle} disabled={busy} style={{
        ...(full ? { flex: 1 } : {}),
        padding: compact ? '7px 13px' : '11px 18px', borderRadius: 999, cursor: busy ? 'wait' : 'pointer',
        fontSize: compact ? 12.5 : 14.5, fontWeight: 900, whiteSpace: 'nowrap', transition: 'all .2s',
        border: isF ? '1.5px solid rgba(250,204,21,.75)' : '1.5px solid transparent',
        background: isF ? (full ? 'linear-gradient(135deg,#ecfdf5,#d1fae5)' : 'rgba(250,204,21,.14)') : 'linear-gradient(135deg,#f59e0b,#facc15 55%,#fde68a)',
        color: isF ? (full ? '#065f46' : '#fde68a') : '#451a03',
        boxShadow: isF ? 'none' : '0 5px 16px rgba(245,158,11,.45)',
        opacity: busy ? 0.7 : 1,
      }}>{isF ? '✓ ফলো করছো' : '➕ ফলো করো'}</button>
      {cnt != null && <span style={{ color: '#a7f3d0', fontSize: compact ? 12 : 13, fontWeight: 800, whiteSpace: 'nowrap' }}>👥 {toBnNum(cnt)} ফলোয়ার</span>}
    </span>
  );
}

function FollowStats() {
  const [counts, setCounts] = useState(null);
  const [open, setOpen] = useState(null); // 'followers' | 'following'
  const [list, setList] = useState(null);
  async function loadCounts() {
    try { const { data } = await supabase.rpc('get_follow_counts', {}); if (data?.success) setCounts(data); } catch (e) {}
  }
  useEffect(() => { loadCounts(); }, []);
  async function openList(type) {
    setOpen(type); setList(null);
    try {
      const { data } = await supabase.rpc('get_follow_list', { p_type: type });
      setList(data?.success && Array.isArray(data.users) ? data.users : []);
    } catch (e) { setList([]); }
  }
  const statBtn = { flex: 1, padding: '13px 8px', borderRadius: 16, border: '1.5px solid rgba(250,204,21,.5)', background: 'linear-gradient(160deg,#04231a,#065f46)', color: '#fff', cursor: 'pointer', boxShadow: '0 8px 20px rgba(2,44,34,.3)' };
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: 'flex', gap: 10 }}>
        <button style={statBtn} onClick={() => openList('followers')}>
          <span style={{ display: 'block', fontSize: 22, fontWeight: 900, color: '#fde68a' }}>{counts ? toBnNum(counts.followers || 0) : '…'}</span>
          <span style={{ display: 'block', fontSize: 13, fontWeight: 800, color: '#a7f3d0', marginTop: 2 }}>👥 ফলোয়ার</span>
        </button>
        <button style={statBtn} onClick={() => openList('following')}>
          <span style={{ display: 'block', fontSize: 22, fontWeight: 900, color: '#fde68a' }}>{counts ? toBnNum(counts.following || 0) : '…'}</span>
          <span style={{ display: 'block', fontSize: 13, fontWeight: 800, color: '#a7f3d0', marginTop: 2 }}>➕ ফলোয়িং</span>
        </button>
      </div>
      {open && (
        <div onClick={() => setOpen(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(1,20,14,.72)', zIndex: 999, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: 12, boxSizing: 'border-box' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 460, maxHeight: '78vh', overflowY: 'auto', borderRadius: 22, background: 'linear-gradient(165deg,#022c22,#064e3b 65%,#065f46)', border: '1.5px solid rgba(250,204,21,.6)', boxShadow: '0 24px 60px rgba(0,0,0,.55)', padding: '16px 14px 18px', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0, color: '#fff', fontSize: 18, fontWeight: 900 }}>{open === 'followers' ? '👥 ফলোয়ার' : '➕ ফলোয়িং'}{list ? ` (${toBnNum(list.length)})` : ''}</h3>
              <button onClick={() => setOpen(null)} aria-label="Close" style={{ background: 'rgba(255,255,255,.14)', color: '#fff', border: 'none', borderRadius: '50%', width: 30, height: 30, fontSize: 14, cursor: 'pointer', lineHeight: 1 }}>✕</button>
            </div>
            {list === null ? (
              <p style={{ color: '#a7f3d0', fontWeight: 800, textAlign: 'center', margin: '18px 0' }}>ফলোয়ার লোড হচ্ছে...</p>
            ) : list.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 10px' }}>
                <div style={{ fontSize: 36 }}>👥</div>
                <p style={{ color: '#d1fae5', fontWeight: 800, margin: '8px 0 0' }}>{open === 'followers' ? 'এখনো কেউ ফলো করেনি' : 'তুমি কাউকে ফলো করো না'}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {list.map((u) => (
                  <div key={u.user_id} style={{ display: 'flex', alignItems: 'center', gap: 11, background: 'rgba(255,255,255,.07)', border: '1px solid rgba(110,231,183,.35)', borderRadius: 16, padding: '10px 12px' }}>
                    <AvatarFrame src={u.avatar} name={u.name} size={46} level={u.level} verified={u.is_verified} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}><span style={{ color: '#fff', fontSize: 15, fontWeight: 800 }}>{u.name}</span>{u.is_verified && <BlueTick />}</span>
                      <span style={{ display: 'block', color: '#a7f3d0', fontSize: 12, fontWeight: 700, marginTop: 2 }}>👥 {toBnNum(u.follower_count || 0)} ফলোয়ার</span>
                    </span>
                    <FollowButton userId={u.user_id} following={u.is_following} compact onChange={() => loadCounts()} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileCardModal({ profile, onClose, onMessage }) {
  const [prof, setProf] = useState(profile);
  const [tab, setTab] = useState('posts');
  const [posts, setPosts] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuView, setMenuView] = useState('menu');
  const [repReason, setRepReason] = useState('Harassment');
  const [repNote, setRepNote] = useState('');
  const [menuBusy, setMenuBusy] = useState('');
  const coverRef = useRef(null);
  useEffect(() => { setProf(profile); setTab('posts'); setEditing(false); setMsg(''); setMenuOpen(false); setMenuView('menu'); setRepNote(''); }, [profile?.user_id, profile?.loading]);
  useEffect(() => {
    if (!profile?.user_id) { setPosts(null); return; }
    let alive = true; setPosts(null);
    supabase.rpc('get_user_posts', { p_user_id: profile.user_id, p_limit: 60 })
      .then(({ data, error }) => { if (alive) setPosts(!error && data?.success && Array.isArray(data.posts) ? data.posts : []); })
      .catch(() => { if (alive) setPosts([]); });
    return () => { alive = false; };
  }, [profile?.user_id]);
  if (!profile || !prof) return null;
  const p = prof;
  const isMe = !!p.is_me;
  const levelBadge = (p.level || 'Free') === 'Gold'
    ? { t: '👑 Gold Level', bg: 'linear-gradient(135deg,#f59e0b,#facc15)', c: '#451a03' }
    : (p.level || 'Free') === 'Silver'
    ? { t: '🥈 Silver Level', bg: 'linear-gradient(135deg,#9ca3af,#e5e7eb)', c: '#1f2937' }
    : (p.level || 'Free') === 'Crown'
    ? { t: '👑 Crown Level', bg: 'linear-gradient(135deg,#7c3aed,#a855f7)', c: '#fff' }
    : null;
  let joined = '';
  try { if (p.joined_at) joined = new Date(p.joined_at).toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' }); } catch (e) {}
  const infoRows = [
    p.work ? ['💼', <span><b>{p.work}</b></span>] : null,
    p.location ? ['📍', <span><b>{p.location}</b>-এ থাকে</span>] : null,
    p.education ? ['🎓', <span><b>{p.education}</b></span>] : null,
    p.gender === 'male' ? ['👤', <span>ছেলে</span>] : p.gender === 'female' ? ['👤', <span>মেয়ে</span>] : p.gender === 'other' ? ['👤', <span>অন্যান্য</span>] : null,
    p.age != null ? ['🎂', <span>বয়স <b>{toBnNum(p.age)}</b> বছর</span>] : null,
    p.relationship ? ['❤️', <span>{p.relationship}</span>] : null,
    joined ? ['📅', <span>{joined}-এ যোগ দিয়েছে</span>] : null,
  ].filter(Boolean);
  function openEdit() {
    setForm({ bio: p.bio || '', work: p.work || '', location: p.location || '', education: p.education || '', gender: p.gender || '', birth_date: '', relationship: p.relationship || '', cover_url: p.cover_url || '' });
    setEditing(true); setMsg('');
  }
  async function pickCover(f) {
    if (!f) return;
    if (!f.type || !f.type.startsWith('image/')) { setMsg('শুধু ছবি দেওয়া যাবে'); return; }
    if (f.size > 20 * 1024 * 1024) { setMsg('ছবি সর্বোচ্চ 20MB'); return; }
    setSaving(true); setMsg('Cover আপলোড হচ্ছে...');
    try {
      const { data: u } = await supabase.auth.getUser();
      const uid = u?.user?.id || p.user_id;
      const cf = await compressImage(f);
      const safeName = (cf.name || 'cover').replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${uid}/cover_${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage.from('post-media').upload(path, cf, { contentType: cf.type });
      if (upErr) throw new Error(upErr.message);
      const publicUrl = supabase.storage.from('post-media').getPublicUrl(path).data.publicUrl;
      setForm((prev) => ({ ...prev, cover_url: publicUrl }));
      setMsg('Cover ঠিক আছে, এখন সেভ করো');
    } catch (e) { setMsg('Cover আপলোড হয়নি, আবার চেষ্টা করো'); }
    setSaving(false);
  }
  async function saveProfile() {
    if (saving || !form) return;
    setSaving(true); setMsg('');
    try {
      const { data, error } = await supabase.rpc('update_my_profile', {
        p_bio: form.bio, p_work: form.work, p_location: form.location,
        p_education: form.education, p_gender: form.gender,
        p_birth_date: form.birth_date || null, p_relationship: form.relationship,
        p_cover_url: form.cover_url || null,
      });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      if (data.profile) setProf((prev) => ({ ...prev, ...data.profile }));
      setEditing(false); setMsg('🎉 প্রোফাইল সেভ হয়েছে!');
    } catch (e) { setMsg('সেভ হয়নি — SQL Run করা হয়েছে কিনা দেখো, তারপর আবার চেষ্টা করো'); }
    setSaving(false);
  }
  async function doPoke() {
    if (menuBusy) return;
    setMenuBusy('poke');
    try {
      const { data, error } = await supabase.rpc('poke_user', { p_user_id: p.user_id });
      if (error || !data?.success) throw new Error(data?.message || 'SQL Run করা হয়েছে কিনা দেখো');
      setMenuOpen(false); setMsg('👋 Poke পাঠানো হয়েছে!');
    } catch (e) { setMenuOpen(false); setMsg(e.message || 'Poke হয়নি, আবার চেষ্টা করো'); }
    setMenuBusy('');
  }
  async function doReport() {
    if (menuBusy) return;
    setMenuBusy('report');
    try {
      const { data, error } = await supabase.rpc('report_user', { p_user_id: p.user_id, p_reason: repReason, p_note: repNote.trim() });
      if (error || !data?.success) throw new Error(data?.message || 'SQL Run করা হয়েছে কিনা দেখো');
      setMenuOpen(false); setMenuView('menu'); setRepNote(''); setMsg('🚩 রিপোর্ট পাঠানো হয়েছে। ধন্যবাদ!');
    } catch (e) { setMsg(e.message || 'রিপোর্ট হয়নি, আবার চেষ্টা করো'); }
    setMenuBusy('');
  }
  async function doBlock() {
    if (menuBusy) return;
    setMenuBusy('block');
    try {
      const { data, error } = await supabase.rpc('toggle_block_user', { p_user_id: p.user_id });
      if (error || !data?.success) throw new Error(data?.message || 'SQL Run করা হয়েছে কিনা দেখো');
      setProf((prev) => ({ ...prev, is_blocked: !!data.blocked, is_following: data.blocked ? false : prev.is_following }));
      setMenuOpen(false); setMenuView('menu');
      setMsg(data.blocked ? '🚫 ব্লক করা হয়েছে' : '✅ আনব্লক করা হয়েছে');
    } catch (e) { setMsg(e.message || 'হয়নি, আবার চেষ্টা করো'); }
    setMenuBusy('');
  }
  const inputStyle = { width: '100%', padding: '12px 14px', borderRadius: 14, border: '1.5px solid #d1fae5', fontSize: 15, background: '#f0fdf4', color: '#1f2937', boxSizing: 'border-box', fontFamily: 'inherit' };
  const labelStyle = { display: 'block', fontWeight: 900, color: '#065f46', fontSize: 13.5, margin: '14px 0 6px' };
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(2,44,34,.72)', backdropFilter: 'blur(3px)', zIndex: 9999, overflowY: 'auto' }}>
      <div style={{ maxWidth: 560, margin: '0 auto', minHeight: '100%', background: '#f0f2f5', boxShadow: '0 0 60px rgba(0,0,0,.5)' }}>
        <div style={{ height: 190, position: 'relative', overflow: 'hidden', background: p.cover_url ? `url(${p.cover_url}) center/cover` : 'linear-gradient(120deg,#022c22,#065f46 40%,#10b981 72%,#facc15 135%)' }}>
          {!p.cover_url && <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 82% 18%, rgba(250,204,21,.55), transparent 42%), radial-gradient(circle at 12% 88%, rgba(52,211,153,.5), transparent 45%)' }} />}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.28), transparent 45%, rgba(0,0,0,.22))' }} />
          <button onClick={onClose} aria-label="ফিরে যাও" style={{ position: 'absolute', top: 16, left: 16, width: 42, height: 42, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,.65)', background: 'rgba(0,0,0,.45)', color: '#fff', fontSize: 20, cursor: 'pointer', boxShadow: '0 4px 14px rgba(0,0,0,.35)' }}>←</button>
          {!isMe && p.user_id && <button onClick={() => { setMenuView('menu'); setMenuOpen(true); }} aria-label="আরো অপশন" style={{ position: 'absolute', top: 16, right: 16, width: 42, height: 42, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,.65)', background: 'rgba(0,0,0,.45)', color: '#fff', fontSize: 22, fontWeight: 900, cursor: 'pointer', boxShadow: '0 4px 14px rgba(0,0,0,.35)', lineHeight: 1 }}>⋯</button>}
        </div>
        <div style={{ background: '#fff', padding: '0 20px 20px', textAlign: 'center', borderBottom: '1px solid #e5e7eb', boxShadow: '0 6px 22px rgba(6,95,70,.08)' }}>
          <div style={{ width: 132, height: 132, margin: '-66px auto 10px', borderRadius: '50%', padding: 5, background: 'linear-gradient(45deg,#b45309,#facc15,#f59e0b,#fde68a,#059669)', boxShadow: '0 14px 34px rgba(180,83,9,.42)', position: 'relative' }}>
            <div style={{ width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', border: '4px solid #fff', boxSizing: 'border-box', background: 'linear-gradient(135deg,#059669,#065f46)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {p.avatar_url
                ? <img src={p.avatar_url} alt={p.name || 'প্রোফাইল'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <span style={{ color: '#fff', fontSize: 56, fontWeight: 900 }}>{String(p.name || 'ই').trim().charAt(0).toUpperCase()}</span>}
            </div>
            {p.is_verified && <span style={{ position: 'absolute', right: 2, bottom: 8, background: '#fff', borderRadius: '50%', padding: 2, boxShadow: '0 3px 10px rgba(0,0,0,.28)', display: 'flex' }}><BlueTick size={26} /></span>}
          </div>
          <h3 style={{ margin: '0 0 6px', fontSize: 27, color: '#050505', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>{p.name || 'ইউজার'}{p.is_verified && <BlueTick size={23} label />}</h3>
          {levelBadge && <span style={{ display: 'inline-block', background: levelBadge.bg, color: levelBadge.c, fontSize: 13, fontWeight: 900, borderRadius: 999, padding: '5px 16px', boxShadow: '0 4px 12px rgba(180,83,9,.28)' }}>{levelBadge.t}</span>}
          {p.rank != null && <p style={{ margin: '10px 0 0', color: '#065f46', fontWeight: 800, fontSize: 14 }}>🏆 এই সপ্তাহে {toBnNum(p.rank)} নম্বর — 🪙 {toBnNum(p.coins)} কয়েন</p>}
          {p.bio ? <p style={{ margin: '12px 8px 0', color: '#374151', fontSize: 15.5, lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{p.bio}</p> : null}
          {p.loading ? <p style={{ color: '#065f46', fontWeight: 800, margin: '16px 0 4px' }}>লোড হচ্ছে...</p> : (
            <div style={{ display: 'flex', gap: 9, margin: '18px 0 16px' }}>
              {[['পোস্ট', p.post_count || 0], ['ফলোয়ার', p.follower_count || 0], ['ফলোয়িং', p.following_count || 0]].map(([label, n]) => (
                <div key={label} style={{ flex: 1, background: 'linear-gradient(160deg,#ecfdf5,#fffbeb)', border: '1.5px solid #a7f3d0', borderRadius: 18, padding: '13px 4px', boxShadow: '0 5px 16px rgba(6,95,70,.10)' }}>
                  <strong style={{ display: 'block', fontSize: 21, color: '#065f46' }}>{toBnNum(n)}</strong>
                  <small style={{ color: '#6b7280', fontWeight: 900 }}>{label}</small>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: 10 }}>
            {isMe
              ? <button onClick={openEdit} style={{ flex: 1, background: 'linear-gradient(135deg,#059669,#065f46)', color: '#fff', border: 'none', borderRadius: 14, padding: '14px 10px', fontSize: 15.5, fontWeight: 900, cursor: 'pointer', boxShadow: '0 8px 20px rgba(5,150,105,.38)' }}>✏️ প্রোফাইল এডিট</button>
              : <>{p.user_id && <FollowButton userId={p.user_id} following={p.is_following} full />}</>}
            {!isMe && onMessage && p.user_id && p.messages_enabled !== false && (
              <button onClick={() => onMessage(p)} style={{ flex: 1, background: 'linear-gradient(135deg,#e4e6eb,#f3f4f6)', color: '#050505', border: '1px solid #d1d5db', borderRadius: 14, padding: '14px 10px', fontSize: 15.5, fontWeight: 900, cursor: 'pointer' }}>💬 মেসেজ</button>
            )}
          </div>
          {msg && <p style={{ margin: '12px 0 0', color: '#065f46', fontSize: 14, fontWeight: 800 }}>{msg}</p>}
        </div>

        {editing && form && (
          <div style={{ background: '#fff', margin: 14, borderRadius: 22, padding: '18px 18px 20px', border: '1.5px solid #a7f3d0', boxShadow: '0 10px 28px rgba(6,95,70,.13)', textAlign: 'left' }}>
            <strong style={{ fontSize: 18, color: '#064e3b' }}>✏️ প্রোফাইল সাজাও</strong>
            <label style={labelStyle}>বায়ো</label>
            <textarea value={form.bio} maxLength={200} rows={2} placeholder="নিজের সম্পর্কে কিছু লিখো..." onChange={(e) => setForm({ ...form, bio: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} />
            <label style={labelStyle}>💼 কাজ (Work)</label>
            <input value={form.work} maxLength={80} placeholder="যেমন: SottoEarn" onChange={(e) => setForm({ ...form, work: e.target.value })} style={inputStyle} />
            <label style={labelStyle}>📍 থাকো কোথায় (Location)</label>
            <input value={form.location} maxLength={80} placeholder="যেমন: বাসাইল, টাঙ্গাইল" onChange={(e) => setForm({ ...form, location: e.target.value })} style={inputStyle} />
            <label style={labelStyle}>🎓 শিক্ষা (Education)</label>
            <input value={form.education} maxLength={80} placeholder="যেমন: HSC সম্পন্ন" onChange={(e) => setForm({ ...form, education: e.target.value })} style={inputStyle} />
            <label style={labelStyle}>👤 ছেলে / মেয়ে</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} style={inputStyle}>
              <option value="">বলতে চাই না</option><option value="male">ছেলে</option><option value="female">মেয়ে</option><option value="other">অন্যান্য</option>
            </select>
            <label style={labelStyle}>🎂 জন্ম তারিখ (বয়স দেখাবে, তারিখ দেখাবে না)</label>
            <input type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} style={inputStyle} />
            <label style={labelStyle}>❤️ সম্পর্ক</label>
            <select value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })} style={inputStyle}>
              <option value="">বলতে চাই না</option><option value="অবিবাহিত">অবিবাহিত</option><option value="বিবাহিত">বিবাহিত</option><option value="সম্পর্কে আছি">সম্পর্কে আছি</option>
            </select>
            <label style={labelStyle}>🖼️ Cover photo</label>
            <input ref={coverRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; pickCover(f); }} />
            <button onClick={() => coverRef.current && coverRef.current.click()} disabled={saving} style={{ width: '100%', padding: '13px 10px', borderRadius: 14, border: '1.5px dashed #059669', background: '#ecfdf5', color: '#065f46', fontWeight: 900, fontSize: 15, cursor: 'pointer' }}>🖼️ Cover photo বাছো</button>
            {form.cover_url && <img src={form.cover_url} alt="Cover" style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 14, marginTop: 10 }} />}
            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <button onClick={saveProfile} disabled={saving} style={{ flex: 1, background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', border: 'none', borderRadius: 14, padding: '14px 10px', fontSize: 15.5, fontWeight: 900, cursor: 'pointer', opacity: saving ? 0.6 : 1 }}>{saving ? 'সেভ হচ্ছে...' : '💾 সেভ করো'}</button>
              <button onClick={() => setEditing(false)} disabled={saving} style={{ flex: 1, background: '#e4e6eb', color: '#050505', border: 'none', borderRadius: 14, padding: '14px 10px', fontSize: 15.5, fontWeight: 900, cursor: 'pointer' }}>বাদ দাও</button>
            </div>
          </div>
        )}

        {infoRows.length > 0 && (
          <div style={{ background: '#fff', margin: 14, borderRadius: 22, padding: '18px 18px 12px', border: '1px solid #e5e7eb', boxShadow: '0 8px 24px rgba(0,0,0,.06)', textAlign: 'left' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 18.5, color: '#050505' }}>পরিচিতি</h3>
            {infoRows.map(([icon, text], i) => (
              <div key={i} style={{ display: 'flex', gap: 13, alignItems: 'center', padding: '8px 0', fontSize: 15.5, color: '#1f2937', borderTop: i ? '1px solid #f3f4f6' : 'none' }}>
                <span style={{ width: 38, height: 38, borderRadius: 12, background: 'linear-gradient(160deg,#ecfdf5,#fffbeb)', border: '1px solid #d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, flexShrink: 0 }}>{icon}</span>
                <span>{text}</span>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', background: '#fff', margin: '0 14px', borderRadius: 16, overflow: 'hidden', border: '1px solid #e5e7eb', boxShadow: '0 6px 18px rgba(0,0,0,.05)' }}>
          {[['posts', 'পোস্ট'], ['photos', 'ছবি']].map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} style={{ flex: 1, padding: '14px 6px', border: 'none', background: tab === key ? 'linear-gradient(180deg,#ecfdf5,#fff)' : '#fff', color: tab === key ? '#1877f2' : '#65676b', fontWeight: 900, fontSize: 15.5, cursor: 'pointer', borderBottom: tab === key ? '3.5px solid #1877f2' : '3.5px solid transparent' }}>{label}</button>
          ))}
        </div>

        <div style={{ padding: '14px 14px 90px' }}>
          {posts === null ? <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 900 }}>পোস্ট লোড হচ্ছে...</p>
            : posts.length === 0 ? (
              <div style={{ background: '#fff', borderRadius: 20, padding: '34px 18px', textAlign: 'center', border: '1px solid #e5e7eb' }}>
                <div style={{ fontSize: 44 }}>📸</div>
                <strong style={{ display: 'block', marginTop: 8, color: '#374151' }}>এখনো কোনো পোস্ট নাই</strong>
              </div>
            ) : tab === 'photos' ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5 }}>
                {posts.filter((x) => x.media_url).map((x) => (
                  <img key={x.id} src={x.media_url} alt={x.caption || 'ছবি'} loading="lazy" onClick={() => window.open(x.media_url, '_blank')}
                    style={{ width: '100%', height: 122, objectFit: 'cover', borderRadius: 10, cursor: 'pointer', boxShadow: '0 3px 10px rgba(0,0,0,.14)' }} />
                ))}
              </div>
            ) : posts.map((x) => (
              <div key={x.id} style={{ background: '#fff', borderRadius: 20, marginBottom: 14, overflow: 'hidden', border: '1px solid #e5e7eb', boxShadow: '0 8px 22px rgba(0,0,0,.06)', textAlign: 'left' }}>
                {x.caption ? <p style={{ margin: 0, padding: '14px 16px 10px', color: '#1f2937', fontSize: 15, lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{renderCaptionText(x.caption)}</p> : null}
                {x.media_url && <img src={x.media_url} alt={x.caption || 'ছবি'} loading="lazy" onClick={() => window.open(x.media_url, '_blank')} style={{ width: '100%', maxHeight: 420, objectFit: 'cover', display: 'block', cursor: 'pointer' }} />}
                <div style={{ display: 'flex', gap: 16, padding: '11px 16px', color: '#65676b', fontWeight: 800, fontSize: 13.5 }}>
                  <span>👍 {toBnNum(x.like_count || 0)}</span>
                  <span>💬 {toBnNum(x.comment_count || 0)}</span>
                  <span style={{ marginLeft: 'auto' }}>{feedTimeLabel(x.created_at)}</span>
                </div>
              </div>
            ))}
        </div>
      </div>
      {menuOpen && !isMe && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(2,20,14,0.72)', backdropFilter: 'blur(6px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={() => setMenuOpen(false)}>
          <div style={{ background: '#fff', borderRadius: '24px 24px 0 0', width: '100%', maxWidth: 520, maxHeight: '92vh', overflowY: 'auto', borderTop: '3px solid #f59e0b' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ background: 'linear-gradient(150deg,#022c22,#065f46 55%,#0aa15f)', padding: '18px 16px', textAlign: 'center', borderBottom: '3px solid #f59e0b' }}>
              <p style={{ margin: 0, color: '#fff', fontWeight: 900, fontSize: 21 }}>{menuView === 'report' ? '🚩 Report' : menuView === 'block' ? (p.is_blocked ? '✅ আনব্লক' : '🚫 ব্লক') : (p.name || 'ইউজার')}</p>
              <p style={{ margin: '4px 0 0', color: '#fde68a', fontWeight: 800, fontSize: 14 }}>{menuView === 'report' ? 'কেন রিপোর্ট করতেছো?' : menuView === 'block' ? 'নিশ্চিত তো?' : 'কী করতে চাও?'}</p>
            </div>
            <div style={{ padding: 14 }}>
              {menuView === 'menu' && (<>
                <button onClick={doPoke} disabled={!!menuBusy} style={{ display: 'flex', alignItems: 'center', gap: 13, width: '100%', textAlign: 'left', padding: '15px 16px', marginBottom: 9, borderRadius: 16, cursor: 'pointer', border: '1.5px solid #a7f3d0', background: '#f0fdf4', fontSize: 16, fontWeight: 900, color: '#064e3b' }}><span style={{ fontSize: 24 }}>👋</span>Poke{menuBusy === 'poke' ? ' ⏳' : ''}</button>
                <button onClick={() => setMenuView('report')} style={{ display: 'flex', alignItems: 'center', gap: 13, width: '100%', textAlign: 'left', padding: '15px 16px', marginBottom: 9, borderRadius: 16, cursor: 'pointer', border: '1.5px solid #fecaca', background: '#fef2f2', fontSize: 16, fontWeight: 900, color: '#991b1b' }}><span style={{ fontSize: 24 }}>🚩</span>প্রোফাইল রিপোর্ট</button>
                <button onClick={() => setMenuView('block')} style={{ display: 'flex', alignItems: 'center', gap: 13, width: '100%', textAlign: 'left', padding: '15px 16px', marginBottom: 9, borderRadius: 16, cursor: 'pointer', border: '1.5px solid #e5e7eb', background: '#f9fafb', fontSize: 16, fontWeight: 900, color: '#374151' }}><span style={{ fontSize: 24 }}>{p.is_blocked ? '✅' : '🚫'}</span>{p.is_blocked ? 'আনব্লক' : 'ব্লক'}</button>
                <button onClick={() => setMenuOpen(false)} style={{ width: '100%', padding: 14, borderRadius: 16, border: 'none', background: '#f3f4f6', color: '#374151', fontWeight: 900, fontSize: 15.5, cursor: 'pointer' }}>✖ বন্ধ করো</button>
              </>)}
              {menuView === 'report' && (<>
                {[['🔞','18+ / Nudity','অশ্লীল ছবি বা ভিডিও'],['👊','Violence','মারামারি / রক্ত / ভয়ংকর'],['😡','Harassment','গালি / হুমকি / বিরক্ত করা'],['🗑️','Spam','একই পোস্ট বারবার'],['💸','Scam / Fraud','টাকা হাতানোর ফাঁদ'],['🚫','Hate Speech','ধর্ম/জাতি নিয়ে ঘৃণা'],['📰','False Information','ভুয়া খবর'],['✏️','Other','অন্য কারণ']].map(([emoji, title, sub]) => (
                  <button key={title} onClick={() => setRepReason(title)} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', padding: '11px 14px', marginBottom: 8, borderRadius: 16, cursor: 'pointer', border: repReason === title ? '2px solid #f59e0b' : '1px solid #a7f3d0', background: repReason === title ? '#fef3c7' : '#f0fdf4' }}>
                    <span style={{ fontSize: 24 }}>{emoji}</span>
                    <span style={{ flex: 1 }}><strong style={{ display: 'block', color: '#064e3b', fontSize: 15 }}>{title}</strong><small style={{ color: '#6b7280', fontWeight: 700 }}>{sub}</small></span>
                    <span style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid #059669', background: repReason === title ? '#059669' : '#fff', boxShadow: repReason === title ? 'inset 0 0 0 3px #fff' : 'none' }} />
                  </button>
                ))}
                <input type="text" placeholder="আরো কিছু লিখতে চাইলে লেখো..." value={repNote} maxLength={200} onChange={(e) => setRepNote(e.target.value)} style={{ width: '100%', padding: '12px 14px', borderRadius: 14, border: '1px solid #a7f3d0', fontSize: 14, boxSizing: 'border-box', marginBottom: 12 }} />
                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={() => setMenuView('menu')} style={{ flex: 1, padding: 13, borderRadius: 16, border: 'none', background: '#f3f4f6', color: '#374151', fontWeight: 900, cursor: 'pointer' }}>বাতিল করো</button>
                  <button onClick={doReport} disabled={menuBusy === 'report'} style={{ flex: 1.4, padding: 13, borderRadius: 16, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>{menuBusy === 'report' ? '⏳' : '🚩 Report'}</button>
                </div>
              </>)}
              {menuView === 'block' && (<>
                <p style={{ margin: '2px 2px 16px', color: '#374151', fontSize: 15.5, fontWeight: 700, lineHeight: 1.55 }}>{p.is_blocked ? 'এই ইউজারকে আনব্লক করবে?' : 'এই ইউজারকে ব্লক করবে? ব্লক করলে তোমাদের follow সম্পর্কও মুছে যাবে।'}</p>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={() => setMenuView('menu')} style={{ flex: 1, padding: 13, borderRadius: 16, border: 'none', background: '#f3f4f6', color: '#374151', fontWeight: 900, cursor: 'pointer' }}>বাতিল করো</button>
                  <button onClick={doBlock} disabled={menuBusy === 'block'} style={{ flex: 1.4, padding: 13, borderRadius: 16, border: 'none', background: p.is_blocked ? '#059669' : '#dc2626', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>{menuBusy === 'block' ? '⏳' : (p.is_blocked ? '✅ আনব্লক' : '🚫 ব্লক')}</button>
                </div>
              </>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function WeeklyLeaderboard() {
  const [data, setData] = useState(null);
  const [profile, setProfile] = useState(null);
  async function openProfile(l) {
    if (!l.user_id) return;
    setProfile({ name: l.masked_name, avatar_url: l.avatar_url, is_verified: l.is_verified, coins: l.coins, rank: l.rank, loading: true });
    try {
      const { data: d } = await supabase.rpc('get_public_profile', { p_user_id: l.user_id });
      if (d?.success) setProfile({ ...d.profile, coins: l.coins, rank: l.rank });
    } catch (e) {}
  }
  useEffect(() => { let alive = true; (async () => {
    try { const { data: d } = await supabase.rpc('get_weekly_leaderboard'); if (alive) setData(d?.success ? d : { leaders: [] }); }
    catch (e) { if (alive) setData({ leaders: [] }); }
  })(); return () => { alive = false; }; }, []);
  if (!data) return <div style={darkCard}><p style={{ margin: 0, color: '#a7f3d0', fontWeight: 800 }}>লিডারবোর্ড লোড হচ্ছে...</p></div>;
  const leaders = data.leaders || [];
  const medal = ['🥇', '🥈', '🥉'];
  return (
    <div style={darkCard}>
      <h3 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 900 }}>📊 সাপ্তাহিক লিডারবোর্ড</h3>
      <p style={{ margin: '0 0 14px', color: '#a7f3d0', fontSize: 13.5, fontWeight: 700 }}>সেশ ৭ দিনে সবচেয়ে বেশি আয় করা ইউজাররা।</p>
      {data.my_rank > 0 && <div style={{ marginBottom: 14, padding: '11px 14px', borderRadius: 14, background: 'linear-gradient(135deg,rgba(250,204,21,.25),rgba(255,255,255,.06))', border: '1px solid rgba(253,230,138,.6)', color: '#fef3c7', fontWeight: 900, fontSize: 14.5, textAlign: 'center' }}>তুমি এই সপ্তাহে {toBnNum(data.my_rank)} নম্বরে আছো — {toBnNum(data.my_coins)} কয়েন</div>}
      {leaders.length === 0 ? <EmptyState icon="📊" title="এই সপ্তাহে এখনো কেউ আয় করেনি।" sub="টাস্ক বা গেম করে প্রথম হও!" /> : (
        <div style={{ display: 'grid', gap: 9 }}>
          {leaders.map((l) => (
            <div key={l.rank} onClick={() => openProfile(l)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', borderRadius: 15, cursor: 'pointer', background: l.is_me ? 'linear-gradient(135deg,rgba(250,204,21,.32),rgba(245,158,11,.14))' : 'rgba(255,255,255,.07)', border: l.is_me ? '1.5px solid #facc15' : '1px solid rgba(255,255,255,.14)' }}>
              <span style={{ fontSize: l.rank <= 3 ? 24 : 16, fontWeight: 900, minWidth: 36, textAlign: 'center', color: '#fde68a' }}>{medal[l.rank - 1] || toBnNum(l.rank)}</span>
              <AvatarFrame src={l.avatar_url} name={l.masked_name} size={38} level="Free" verified={!!l.is_verified} />
              <strong style={{ flex: 1, minWidth: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6 }}>{l.masked_name}{l.is_verified && <BlueTick size={16} />}</strong>
              <span style={{ fontWeight: 900, color: '#fde68a', whiteSpace: 'nowrap' }}>🪙 {toBnNum(l.coins)}</span>
            </div>
          ))}
        </div>
      )}
      {profile && (
        <div onClick={() => setProfile(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: 'linear-gradient(160deg,#064e3b,#065f46)', border: '2px solid #facc15', borderRadius: 24, padding: '28px 22px', textAlign: 'center', maxWidth: 340, width: '100%', color: '#fff' }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}><AvatarFrame src={profile.avatar_url} name={profile.name} size={84} level="Free" verified={!!profile.is_verified} /></div>
            <h3 style={{ margin: '12px 0 4px', fontSize: 21, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>{profile.name}{profile.is_verified && <BlueTick size={18} />}</h3>
            <p style={{ margin: '0 0 14px', color: '#a7f3d0', fontWeight: 800, fontSize: 13.5 }}>🏆 এই সপ্তাহে {toBnNum(profile.rank)} নম্বর — 🪙 {toBnNum(profile.coins)} কয়েন</p>
            {!profile.loading && <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {[['ফলোয়ার', profile.follower_count || 0], ['ফলোয়িং', profile.following_count || 0], ['পোস্ট', profile.post_count || 0]].map(([label, n]) => (
                <div key={label} style={{ flex: 1, background: 'rgba(255,255,255,.1)', borderRadius: 14, padding: '10px 4px' }}>
                  <strong style={{ display: 'block', fontSize: 17, color: '#fde68a' }}>{toBnNum(n)}</strong>
                  <small style={{ color: '#a7f3d0', fontWeight: 800 }}>{label}</small>
                </div>
              ))}
            </div>}
            {profile.loading && <p style={{ color: '#a7f3d0', fontWeight: 800 }}>লোড হচ্ছে...</p>}
            <button onClick={() => setProfile(null)} style={{ background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', border: 'none', borderRadius: 999, padding: '11px 34px', fontSize: 15, fontWeight: 900, cursor: 'pointer' }}>বন্ধ করো</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Achievements() {
  const [st, setSt] = useState(null);
  useEffect(() => { let alive = true; (async () => {
    try { const { data: d } = await supabase.rpc('get_my_achievements'); if (alive) setSt(d?.success ? d : {}); }
    catch (e) { if (alive) setSt({}); }
  })(); return () => { alive = false; }; }, []);
  const badges = [
    { icon: '💸', title: 'প্রথম উত্তোলন', cur: Number(st?.approved_withdrawals || 0), goal: 1 },
    { icon: '📋', title: '১০০ টাস্ক সম্পূর্ণ', cur: Number(st?.approved_tasks || 0), goal: 100 },
    { icon: '🔥', title: '৭ দিনের চেক-ইন', cur: Number(st?.best_streak || 0), goal: 7 },
    { icon: '👥', title: 'প্রথম রেফারেল', cur: Number(st?.referrals || 0), goal: 1 },
    { icon: '🪙', title: '১০০০ কয়েন আয়', cur: Number(st?.total_earned || 0), goal: 1000 },
    { icon: '🏆', title: '১০ বন্ধু রেফার', cur: Number(st?.referrals || 0), goal: 10 },
  ];
  return (
    <div style={darkCard}>
      <h3 style={{ margin: '0 0 14px', fontSize: 20, fontWeight: 900 }}>🎖️ অর্জন ব্যাজ</h3>
      {!st ? <p style={{ margin: 0, color: '#a7f3d0', fontWeight: 800 }}>ব্যাজ লোড হচ্ছে...</p> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 11 }}>
          {badges.map((b) => {
            const done = b.cur >= b.goal;
            const pct = Math.min(100, Math.round((b.cur / b.goal) * 100));
            return (
              <div key={b.title} style={{ textAlign: 'center', padding: '16px 10px 13px', borderRadius: 18, background: done ? 'linear-gradient(160deg,rgba(250,204,21,.30),rgba(245,158,11,.12))' : 'rgba(255,255,255,.06)', border: done ? '1.5px solid #facc15' : '1px solid rgba(255,255,255,.15)', boxShadow: done ? '0 8px 22px rgba(250,204,21,.35)' : 'none', opacity: done ? 1 : .85 }}>
                <div style={{ fontSize: 36, lineHeight: 1, filter: done ? 'none' : 'grayscale(1) opacity(.55)' }}>{b.icon}</div>
                <strong style={{ display: 'block', marginTop: 8, fontSize: 14, color: done ? '#fde68a' : '#d1fae5' }}>{b.title}</strong>
                <small style={{ display: 'block', marginTop: 4, color: '#a7f3d0', fontWeight: 800 }}>{done ? '✅ অর্জিত' : `${toBnNum(Math.min(b.cur, b.goal))} / ${toBnNum(b.goal)}`}</small>
                <div style={{ height: 7, borderRadius: 999, background: 'rgba(255,255,255,.16)', overflow: 'hidden', marginTop: 9 }}>
                  <div style={{ height: '100%', width: pct + '%', borderRadius: 999, background: 'linear-gradient(90deg,#f59e0b,#fde68a,#facc15)' }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CoinGraph() {
  const [days, setDays] = useState(null);
  useEffect(() => { let alive = true; (async () => {
    try { const { data: d } = await supabase.rpc('get_my_coin_history'); if (alive) setDays(d?.success && Array.isArray(d.days) ? d.days : []); }
    catch (e) { if (alive) setDays([]); }
  })(); return () => { alive = false; }; }, []);
  const bnDay = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
  const max = Math.max(1, ...(days || []).map((d) => Number(d.coins || 0)));
  const total = (days || []).reduce((a, d) => a + Number(d.coins || 0), 0);
  return (
    <div style={darkCard}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, fontSize: 19, fontWeight: 900 }}>📈 সেশ ৭ দিনের আয়</h3>
        {days && <span style={{ padding: '5px 12px', borderRadius: 999, background: 'linear-gradient(135deg,#f59e0b,#fde68a,#facc15)', color: '#451a03', fontSize: 12.5, fontWeight: 900 }}>এই সপ্তাহে মোট 🪙 {toBnNum(total)}</span>}
      </div>
      {!days ? <p style={{ margin: '14px 0 0', color: '#a7f3d0', fontWeight: 800 }}>গ্রাফ লোড হচ্ছে...</p> : (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 150, marginTop: 18 }}>
          {days.map((d) => {
            const coins = Number(d.coins || 0);
            const h = Math.max(4, Math.round((coins / max) * 105));
            const dow = bnDay[new Date(d.day + 'T12:00:00').getDay()];
            return (
              <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', minWidth: 0 }}>
                <small style={{ color: '#fde68a', fontWeight: 900, fontSize: 11.5, marginBottom: 5 }}>{toBnNum(coins)}</small>
                <div style={{ width: '100%', maxWidth: 38, height: h, borderRadius: '9px 9px 3px 3px', background: coins > 0 ? 'linear-gradient(180deg,#fde68a,#f59e0b 70%,#b45309)' : 'rgba(255,255,255,.14)', boxShadow: coins > 0 ? '0 6px 16px rgba(245,158,11,.45)' : 'none', transition: 'height .6s ease' }} />
                <small style={{ color: '#a7f3d0', fontWeight: 800, fontSize: 11.5, marginTop: 7 }}>{dow}</small>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ===== Post / Feed (photo, video/reels, like, comment, share) =====
// Table: posts/post_likes/post_comments/post_reports, bucket: post-media
// SQL: post-feed.sql
function feedTimeLabel(iso) {
  try {
    const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (mins < 1) return 'এইমাত্র';
    if (mins < 60) return `${toBnNum(mins)} মিনিট আগে`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${toBnNum(hrs)} ঘণ্টা আগে`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${toBnNum(days)} দিন আগে`;
    return new Date(iso).toLocaleDateString('bn-BD');
  } catch (e) { return ''; }
}

function FeedVideo({ src, big = false }) {
  const ref = useRef(null);
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const v = ref.current;
    if (!v || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        try {
          if (en.isIntersecting && en.intersectionRatio >= 0.45) {
            const p = v.play();
            if (p && p.catch) p.catch(() => {});
          } else v.pause();
        } catch (e) {}
      });
    }, { threshold: [0, 0.45, 0.75] });
    obs.observe(v);
    return () => { try { obs.disconnect(); v.pause(); } catch (e) {} };
  }, [src]);
  return (
    <div style={{ position: 'relative', background: '#000', borderRadius: big ? 18 : 0, overflow: 'hidden' }}>
      <video
        ref={ref}
        src={src}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        onClick={() => setMuted((m) => !m)}
        style={{ width: '100%', maxHeight: big ? '70vh' : 520, minHeight: big ? 0 : 260, objectFit: 'cover', display: 'block', cursor: 'pointer', background: '#000' }}
      />
      <button
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? 'শব্দ চালু করো' : 'শব্দ বন্ধ করো'}
        style={{ position: 'absolute', right: 10, bottom: 10, width: 38, height: 38, borderRadius: '50%', border: '1px solid rgba(255,255,255,.55)', background: 'rgba(0,0,0,.55)', color: '#fff', fontSize: 17, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >{muted ? '🔇' : '🔊'}</button>
      <span style={{ position: 'absolute', left: 10, top: 10, background: 'rgba(0,0,0,.55)', color: '#fde68a', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '3px 10px', pointerEvents: 'none' }}>🎬 রিলস</span>
    </div>
  );
}

// ===== Ads (Hasan order 2027-01-01): web = Adsterra only, all old web
// Monetag removed. Telegram Mini App = Monetag rewarded only, SDK loaded
// dynamically only when Telegram initData exists, so web loads no Monetag.
function isTelegramMiniApp() {
  return !!(window.Telegram && Telegram.WebApp && Telegram.WebApp.initData);
}

let telegramMonetagSdkPromise = null;
function loadTelegramMonetagSdk() {
  if (!isTelegramMiniApp()) return Promise.resolve(false);
  if (typeof window.show_12615508 === 'function') return Promise.resolve(true);
  if (telegramMonetagSdkPromise) return telegramMonetagSdkPromise;
  telegramMonetagSdkPromise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = '//libtl.com/sdk.js';
    s.dataset.zone = '12615508';
    s.dataset.sdk = 'show_12615508';
    let waited = 0;
    const poll = () => {
      if (typeof window.show_12615508 === 'function') { resolve(true); return; }
      waited += 100;
      if (waited >= 10000) { resolve(false); return; }
      setTimeout(poll, 100);
    };
    s.onload = poll;
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
  return telegramMonetagSdkPromise;
}

// Web-only Adsterra Popunder (code from Hasan 2027-01-01), capped at
// 3 per user per rolling 24h via localStorage timestamps. Never tied to
// any coin/reward claim.
let webPopunderInjected = false;
function injectWebPopunderOnce() {
  if (webPopunderInjected || isTelegramMiniApp()) return;
  webPopunderInjected = true;
  try {
    const now = Date.now();
    let times = [];
    try { times = JSON.parse(localStorage.getItem('sottoearn-popunder-times') || '[]'); } catch (e) { times = []; }
    if (!Array.isArray(times)) times = [];
    times = times.filter((t) => typeof t === 'number' && now - t < 24 * 60 * 60 * 1000);
    if (times.length >= 3) return;
    times.push(now);
    try { localStorage.setItem('sottoearn-popunder-times', JSON.stringify(times)); } catch (e) {}
    const s = document.createElement('script');
    s.dataset.cfasync = 'false';
    s.src = 'https://abscloud.org/1/a0a895baf964b4c90178c1d170fd360c';
    document.body.appendChild(s);
  } catch (e) { /* popunder fail hole app cholbe */ }
}

// Web-only Adsterra Social Bar (code from Hasan 2027-01-01, both sites).
// Telegram Mini App shows no Adsterra, so skip there.
let webSocialBarInjected = false;
function injectWebSocialBarOnce() {
  if (webSocialBarInjected || isTelegramMiniApp()) return;
  webSocialBarInjected = true;
  try {
    const s = document.createElement('script');
    s.dataset.cfasync = 'false';
    s.src = 'https://bauval.org/14/cb8448ed9119ecae1c576f3c51725b4c';
    document.body.appendChild(s);
  } catch (e) { /* social bar fail hole app cholbe */ }
}

// In-feed Adsterra Banner 300x250 (code from Hasan 2027-01-01),
// Facebook-style Sponsored card. Web only; Telegram shows no Adsterra.
function FeedAdCard() {
  const adRef = useRef(null);
  const [showFallback, setShowFallback] = useState(false);
  const inTelegram = isTelegramMiniApp();
  useEffect(() => {
    if (inTelegram) return undefined;
    const container = adRef.current;
    if (!container) return undefined;
    if (!container.dataset.feedAdLoaded) {
      container.dataset.feedAdLoaded = '1';
      window.atOptions = { key: 'f3268ba2db9f0bda7e8c7658ab640cfd', format: 'iframe', height: 250, width: 300, params: {} };
      const s = document.createElement('script');
      s.dataset.cfasync = 'false';
      s.src = 'https://bauval.org/22/f3268ba2db9f0bda7e8c7658ab640cfd';
      container.appendChild(s);
    }
    const t = setTimeout(() => {
      const hasAd = Array.from(container.children).some((el) => el.tagName !== 'SCRIPT');
      if (!hasAd) setShowFallback(true);
    }, 4000);
    return () => clearTimeout(t);
  }, [inTelegram]);
  if (inTelegram) return null;
  return (
    <div style={{ background: '#fff', marginBottom: 12, padding: '12px 14px', borderTop: '1px solid #e4e6eb', borderBottom: '1px solid #e4e6eb' }}>
      <small style={{ color: '#65676b', fontWeight: 700, fontSize: 11, letterSpacing: 1 }}>Sponsored · বিজ্ঞাপন</small>
      <div ref={adRef} style={{ minHeight: 250, width: 300, maxWidth: '100%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }} />
      {showFallback && (
        <div style={{ textAlign: 'center', paddingBottom: 4 }}>
          <p style={{ margin: '4px 0 2px', color: '#050505', fontWeight: 800, fontSize: 15 }}>🎮 SottoEarn এ গেম খেলে কয়েন আয় করো!</p>
          <p style={{ margin: 0, color: '#65676b', fontSize: 13 }}>প্রতিদিন চেক-ইন, টাস্ক আর পোস্ট করে আয় করো।</p>
        </div>
      )}
    </div>
  );
}

// Web-only Adsterra Native Banner (code from Hasan 2027-01-01), once on
// Home lower area, image-like. Reserved height avoids layout shift.
function WebNativeAd() {
  const wrapRef = useRef(null);
  const inTelegram = isTelegramMiniApp();
  useEffect(() => {
    if (inTelegram) return undefined;
    const wrap = wrapRef.current;
    if (!wrap || wrap.dataset.nativeAdLoaded) return undefined;
    wrap.dataset.nativeAdLoaded = '1';
    const s = document.createElement('script');
    s.async = true;
    s.setAttribute('fetchpriority', 'high');
    s.dataset.cfasync = 'false';
    s.src = 'https://bauval.org/21/5b7752866e6ac1f50f4f770173266048';
    wrap.appendChild(s);
    return undefined;
  }, [inTelegram]);
  if (inTelegram) return null;
  return (
    <div ref={wrapRef} style={{ background: '#fff', margin: '12px 0', padding: '12px 14px', borderRadius: 14, border: '1px solid #e4e6eb' }}>
      <small style={{ color: '#65676b', fontWeight: 700, fontSize: 11, letterSpacing: 1 }}>Sponsored · বিজ্ঞাপন</small>
      <div id="container-5b7752866e6ac1f50f4f770173266048" style={{ minHeight: 250 }} />
    </div>
  );
}

// Full-screen ad with countdown + Skip (style 1, user choice 2026-12-21):
// ad opens inside SottoEarn, countdown runs, Skip Ad button enables after
// the countdown, clicking it closes the ad. Resolves true only if an ad
// actually rendered (in-page container got content or a new iframe appeared);
// if no ad loaded, resolves false so no coin is paid for a blank ad.
function showAdCountdownOverlay(totalSecs = 10, onTick) {
  return new Promise((resolve) => {
    const beforeEls = new Set(document.querySelectorAll('iframe, img, video, canvas'));
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:999999;background:linear-gradient(180deg,#1e3a8a,#6d28d9 55%,#be123c);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:inherit;';
    const timer = document.createElement('div');
    timer.style.cssText = 'position:absolute;top:18px;left:18px;background:rgba(0,0,0,.85);color:#fff;font-weight:900;font-size:20px;border-radius:10px;padding:8px 16px;';
    const label = document.createElement('div');
    label.textContent = 'বিজ্ঞাপন';
    label.style.cssText = 'color:#fff;font-weight:900;font-size:26px;margin-bottom:14px;text-shadow:0 2px 10px rgba(0,0,0,.5);';
    const adBox = document.createElement('div');
    adBox.style.cssText = 'width:min(96vw,340px);height:300px;display:flex;align-items:center;justify-content:center;overflow:hidden;border:2px solid rgba(255,255,255,.7);border-radius:20px;background:rgba(0,0,0,.25);color:#fff;font-weight:800;';
    adBox.textContent = 'বিজ্ঞাপন লোড হচ্ছে...';
    setTimeout(() => { if (adBox.isConnected && adBox.textContent.includes('লোড')) adBox.textContent = 'অ্যাড এলে পুরো স্ক্রিনে দেখাবে। না এলে স্কিপ করে পরে আবার চেষ্টা করো — অ্যাড না এলে কয়েন পাবে না।'; }, 4000);
    const skip = document.createElement('button');
    skip.style.cssText = 'position:absolute;right:0;bottom:90px;background:rgba(0,0,0,.85);color:#9ca3af;font-weight:900;font-size:20px;border:none;border-radius:10px 0 0 10px;padding:14px 26px;cursor:not-allowed;';
    overlay.appendChild(timer);
    overlay.appendChild(label);
    overlay.appendChild(adBox);
    overlay.appendChild(skip);
    document.body.appendChild(overlay);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Telegram Mini App: Monetag Rewarded Interstitial (zone 12615508,
    // tag from Hasan 2026-12-31). Full-screen video ad; coin only if the
    // SDK promise resolves (ad actually shown). Web keeps Adsterra box.
    const inTelegram = isTelegramMiniApp();
    if (inTelegram) {
      // Telegram: Monetag rewarded only. SDK loads dynamically here;
      // coin only if its promise resolves. Load error/timeout = no coin,
      // and no Adsterra fallthrough inside Telegram.
      adBox.textContent = 'ভিডিও বিজ্ঞাপন লোড হচ্ছে...';
      let done = false;
      const finish = (ok) => { if (done) return; done = true; overlay.remove(); document.body.style.overflow = prevOverflow; resolve(!!ok); };
      loadTelegramMonetagSdk().then((ready) => {
        if (!ready || typeof window.show_12615508 !== 'function') { finish(false); return; }
        try { Promise.resolve(window.show_12615508()).then(() => finish(true)).catch(() => finish(false)); }
        catch (e) { finish(false); }
      }).catch(() => finish(false));
      setTimeout(() => finish(false), 120000);
      return;
    }
    // Adsterra Banner 300x250 (code from Hasan 2026-12-31): sits INSIDE
    // the box where placed. Monetag formats never sit in the box.
    try {
      adBox.textContent = '';
      window.atOptions = { key: '5b89781befb54da4d45167c2d978c1bd', format: 'iframe', height: 250, width: 300, params: {} };
      const s = document.createElement('script');
      s.dataset.cfasync = 'false';
      s.src = 'https://bicea.org/22/5b89781befb54da4d45167c2d978c1bd';
      adBox.appendChild(s);
      const scaleAd = () => { const f = adBox.querySelector('iframe'); if (f) { f.style.transform = 'scale(1.18)'; f.style.transformOrigin = 'center'; } };
      setInterval(scaleAd, 500);
    } catch (e) { /* ad load fail hole niche check e dhora porbe */ }
    // Hasan 2026-12-31: ad must appear INSIDE the box. Monetag In-Page
    // Push attaches at page top; watch for its new creative container and
    // move that container into the box (position static, full width).
    const moveAdIntoBox = () => {
      const els = Array.from(document.querySelectorAll('iframe, img, video, canvas'))
        .filter((el) => !adBox.contains(el) && !overlay.contains(el) && isVisibleAdEl(el) && el.getBoundingClientRect().top < 260);
      if (!els.length) return false;
      let node = els[0];
      while (node.parentElement && node.parentElement !== document.body && !overlay.contains(node.parentElement)) node = node.parentElement;
      if (overlay.contains(node)) return false;
      // Moving the node reloads its iframe blank (Hasan screenshot
      // 2026-12-31). Instead pin it over the box without reparenting.
      const br = adBox.getBoundingClientRect();
      adBox.textContent = '';
      node.dataset.sottoAdBox = '1';
      node.style.position = 'fixed';
      node.style.top = br.top + 'px';
      node.style.left = br.left + 'px';
      node.style.width = br.width + 'px';
      node.style.maxWidth = br.width + 'px';
      node.style.margin = '0';
      node.style.zIndex = '1000001'; node.style.transform = 'none'; node.style.animation = 'none'; node.style.bottom = 'auto'; node.style.right = 'auto';
      return true;
    };
    // Pinning disabled 2026-12-31: vignette shows its own full-screen ad.
    let left = totalSecs;
    const paint = () => {
      timer.textContent = '0:' + String(left).padStart(2, '0');
      if (left > 0) {
        skip.textContent = 'স্কিপ হবে ' + left;
        skip.disabled = true;
      } else {
        skip.textContent = 'অ্যাড স্কিপ >>';
        skip.disabled = false;
        skip.style.color = '#fff';
        skip.style.cursor = 'pointer';
      }
      if (onTick) onTick(left);
    };
    paint();
    const iv = setInterval(() => {
      if (document.hidden) return; // page lukano thakle countdown thambe
      left -= 1;
      if (left <= 0) { left = 0; clearInterval(iv); }
      paint();
    }, 1000);
    // Ad actually rendered = a visible, sized element appeared: inside the
    // overlay box, or a new visible iframe anywhere (in-page push may attach
    // to body). Empty/hidden containers Monetag injects do not count.
    const isVisibleAdEl = (el) => {
      // Strict (Hasan 2026-12-31: ad na ashle claim hobe na): only a real
      // creative element inside the box counts — iframe/img/video/canvas
      // with a real size. Empty Monetag containers or unrelated iframes
      // elsewhere on the page do NOT count.
      if (!el || !['IFRAME', 'IMG', 'VIDEO', 'CANVAS'].includes(el.tagName)) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 150 || r.height < 40) return false;
      const cs = window.getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0;
    };
    // Monetag In-Page Push attaches its creative to the top of the page,
    // not inside our box (Hasan screenshot 2026-12-31). Count a real,
    // sized creative that NEWLY appeared after the overlay opened,
    // anywhere on the page. Pre-existing/empty elements do not count.
    // Hasan 2026-12-31: coin only if the ad is actually inside the box
    // where the user can see it. Top banners / hidden iframes do not count.
    const adRendered = () => Array.from(adBox.querySelectorAll('iframe, img, video, canvas')).some((el) => isVisibleAdEl(el) && el.getBoundingClientRect().width >= 250 && el.getBoundingClientRect().height >= 150);
    skip.onclick = () => {
      if (left > 0) return;
      clearInterval(iv);
      const rendered = adRendered();
      document.querySelectorAll('[data-sotto-ad-box="1"]').forEach((n) => n.remove());
      overlay.remove();
      document.body.style.overflow = prevOverflow;
      resolve(rendered);
    };
  });
}

function renderCaptionText(text) {
  const parts = String(text || '').split(/(#[\p{L}\p{N}_]+)/gu);
  return parts.map((part, i) => part.startsWith('#')
    ? <span key={i} onClick={(e) => { e.stopPropagation(); try { window.dispatchEvent(new CustomEvent('sotto-hashtag', { detail: part.slice(1) })); } catch (err) {} }}
        style={{ color: '#1877f2', fontWeight: 800, cursor: 'pointer' }}>{part}</span>
    : <span key={i}>{part}</span>);
}

function PostCard({ post, userRole, onChanged, onDeleted, onRepostRemoved, trendRank = 0, viewSource = 'foryou' }) {
  const [liked, setLiked] = useState(!!post.liked_by_me);
  const [likeCount, setLikeCount] = useState(Number(post.like_count || 0));
  const [commentCount, setCommentCount] = useState(Number(post.comment_count || 0));
  const [shareCount, setShareCount] = useState(Number(post.share_count || 0));
  const [reposted, setReposted] = useState(!!(post.is_reposted || post.reposted_by_me));
  const [repostCount, setRepostCount] = useState(Number(post.repost_count || 0));
  const [reported, setReported] = useState(!!post.reported_by_me);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('18+ / Nudity');
  const [reportNote, setReportNote] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [likers, setLikers] = useState(null);
  const [comments, setComments] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [viewCount, setViewCount] = useState(Number(post.view_count || 0));
  const [captionText, setCaptionText] = useState(post.caption || '');
  const [editingCaption, setEditingCaption] = useState(false);
  const [profileCard, setProfileCard] = useState(null);
  const [showGift, setShowGift] = useState(false);
  const [giftBusy, setGiftBusy] = useState('');
  const [captionDraft, setCaptionDraft] = useState(post.caption || '');
  const cardRef = useRef(null);
  const isAdmin = userRole === 'admin' || userRole === 'moderator';
  useEffect(() => {
    if (post.is_mine || !cardRef.current) return;
    let done = false;
    const ob = new IntersectionObserver((entries) => {
      if (!done && entries[0] && entries[0].isIntersecting) {
        done = true; ob.disconnect();
        supabase.rpc('record_post_view', { p_post_id: post.id, p_source: viewSource }).then(({ data }) => {
          if (data?.success && typeof data.view_count === 'number') setViewCount(data.view_count);
        }).catch(() => {});
      }
    }, { threshold: 0.5 });
    ob.observe(cardRef.current);
    return () => ob.disconnect();
  }, [post.id]);

  useEffect(() => {
    setLiked(!!post.liked_by_me);
    setLikeCount(Number(post.like_count || 0));
    setCommentCount(Number(post.comment_count || 0));
    setShareCount(Number(post.share_count || 0));
    setReposted(!!(post.is_reposted || post.reposted_by_me));
    setRepostCount(Number(post.repost_count || 0));
    setReported(!!post.reported_by_me);
  }, [post.id, post.feed_id]);

  async function openProfile() {
    setProfileCard({ user_id: post.user_id, name: post.name, avatar_url: post.avatar, is_verified: post.is_verified, level: post.level, follower_count: post.follower_count || 0, loading: true });
    try {
      const { data } = await supabase.rpc('get_public_profile', { p_user_id: post.user_id });
      if (data?.success) setProfileCard({ ...data.profile, user_id: post.user_id, level: post.level });
    } catch (e) {}
  }
  async function toggleLike() {
    if (busy) return;
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked(!prevLiked);
    setLikeCount(Math.max(0, prevCount + (prevLiked ? -1 : 1)));
    setBusy('like'); setMsg('');
    try {
      const { data, error } = await supabase.rpc('toggle_post_like', { p_post_id: post.id });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setLiked(!!data.liked);
      setLikeCount(Number(data.like_count || 0));
    } catch (e) {
      setLiked(prevLiked); setLikeCount(prevCount);
      setMsg('লাইক হয়নি, আবার চেষ্টা করো');
    }
    setBusy('');
  }

  async function openLikers() {
    setLikers('loading');
    try {
      const { data, error } = await supabase.rpc('get_post_likers', { p_post_id: post.id });
      if (!error && data?.success && Array.isArray(data.likers)) setLikers(data.likers);
      else setLikers([]);
    } catch (e) { setLikers([]); }
  }

  async function loadComments() {
    try {
      const { data, error } = await supabase.rpc('get_post_comments', { p_post_id: post.id });
      if (!error && data?.success && Array.isArray(data.comments)) {
        setComments(data.comments);
        setCommentCount(data.comments.length);
      } else setComments([]);
    } catch (e) { setComments([]); }
  }

  function toggleComments() {
    const next = !showComments;
    setShowComments(next);
    if (next && comments === null) loadComments();
  }

  async function addComment() {
    const body = commentText.trim();
    if (!body || busy) return;
    setBusy('comment'); setMsg('');
    try {
      const mention = replyTo ? '@' + String(replyTo.name || 'ইউজার').split(' ')[0] + ' ' : '';
      const { data, error } = replyTo
        ? await supabase.rpc('add_post_reply', { p_post_id: post.id, p_parent_id: replyTo.id, p_body: body.startsWith('@') ? body : mention + body })
        : await supabase.rpc('add_post_comment', { p_post_id: post.id, p_body: body });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setCommentText(''); setReplyTo(null);
      if (typeof data.comment_count === 'number') setCommentCount(data.comment_count);
      await loadComments();
    } catch (e) { setMsg(replyTo ? 'রিপ্লাই হয়নি, আবার চেষ্টা করো' : 'কমেন্ট হয়নি, আবার চেষ্টা করো'); }
    setBusy('');
  }

  async function pinComment(c) {
    if (busy) return;
    setBusy('pin-' + c.id); setMsg('');
    try {
      const { data, error } = await supabase.rpc('pin_comment', { p_comment_id: c.id, p_pin: !c.is_pinned });
      if (error || !data?.success) throw new Error(error?.message || data?.message || 'fail');
      setMsg(data.is_pinned ? '📌 কমেন্ট পিন হয়েছে!' : 'পিন সরানো হয়েছে');
      await loadComments();
    } catch (e) { setMsg('পিন হয়নি, আবার চেষ্টা করো'); }
    setBusy('');
  }

  async function toggleRepost() {
    if (busy || post.is_mine) return;
    const prevReposted = reposted;
    const prevCount = repostCount;
    setReposted(!prevReposted);
    setRepostCount(Math.max(0, prevCount + (prevReposted ? -1 : 1)));
    setBusy('repost'); setMsg('');
    try {
      const { data, error } = await supabase.rpc('toggle_repost', { p_post_id: post.id });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      const nowReposted = !!(data.reposted ?? data.is_reposted);
      setReposted(nowReposted);
      setRepostCount(Number(data.repost_count || 0));
      setMsg(nowReposted ? '🔁 রিপোস্ট হয়েছে!' : 'রিপোস্ট সরানো হয়েছে');
      // Nijer repost entry theke undo korle feed theke soriye daw
      if (!nowReposted && post.is_repost && post.reposted_by?.is_me && onRepostRemoved) {
        onRepostRemoved(post.feed_id || post.id);
      }
      if (onChanged) onChanged();
    } catch (e) {
      setReposted(prevReposted); setRepostCount(prevCount);
      setMsg('রিপোস্ট হয়নি, আবার চেষ্টা করো');
    }
    setBusy('');
  }

  async function sharePost() {
    if (busy) return;
    setBusy('share'); setMsg('');
    const shareText = (post.caption ? post.caption + '\n' : '') + 'SottoEarn ফিডে দেখো 📸';
    const shareUrl = window.location.origin + window.location.pathname;
    let shared = false;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'SottoEarn Post', text: shareText, url: shareUrl });
        shared = true;
      }
    } catch (e) { shared = false; }
    if (!shared) {
      try {
        await navigator.clipboard.writeText(shareText + '\n' + shareUrl);
        setMsg('লিংক কপি হয়েছে!');
        shared = true;
      } catch (e) { setMsg('শেয়ার হয়নি, আবার চেষ্টা করো'); }
    }
    if (shared) {
      setShareCount((c) => c + 1);
      try {
        const { data } = await supabase.rpc('share_post', { p_post_id: post.id });
        if (data?.success && typeof data.share_count === 'number') setShareCount(data.share_count);
      } catch (e) {}
    }
    setBusy('');
  }

  async function saveCaption() {
    if (busy) return;
    setBusy('edit'); setMsg('');
    try {
      const { data, error } = await supabase.rpc('update_post_caption', { p_post_id: post.id, p_caption: captionDraft.trim() });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setCaptionText(captionDraft.trim());
      setEditingCaption(false);
      setMsg('✏️ ক্যাপশন আপডেট হয়েছে!');
    } catch (e) { setMsg('এডিট হয়নি, আবার চেষ্টা করো'); }
    setBusy('');
  }

  async function deletePost() {
    if (busy) return;
    if (!window.confirm(post.is_mine ? 'এই পোস্টটা মুছে ফেলবে?' : 'অ্যাডমিন হিসেবে এই পোস্টটা মুছে ফেলবে?')) return;
    setBusy('delete'); setMsg('');
    try {
      const { data, error } = await supabase.rpc('delete_post', { p_post_id: post.id });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      // Storage file-o muchar chesta (na holeo post muche gese)
      try {
        const marker = '/post-media/';
        const idx = String(post.media_url || '').indexOf(marker);
        if (idx >= 0) {
          const path = decodeURIComponent(String(post.media_url).slice(idx + marker.length).split('?')[0]);
          await supabase.storage.from('post-media').remove([path]);
        }
      } catch (e) {}
      if (onDeleted) onDeleted(post.id);
      if (onChanged) onChanged();
    } catch (e) { setMsg('পোস্ট মোছা যায়নি'); setBusy(''); }
  }

  async function reportPost() {
    if (busy || reported) return;
    const reason = reportReason + (reportNote.trim() ? ' — ' + reportNote.trim() : '');
    setBusy('report'); setMsg('');
    try {
      const { data, error } = await supabase.rpc('report_post', { p_post_id: post.id, p_reason: reason || '' });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setReported(true); setShowReport(false);
      setMsg('রিপোর্ট পাঠানো হয়েছে। ধন্যবাদ!');
    } catch (e) { setMsg('রিপোর্ট হয়নি, আবার চেষ্টা করো'); }
    setBusy('');
  }

  async function sendGift(giftName) {
    if (giftBusy) return;
    setGiftBusy(giftName); setMsg('');
    try {
      const { data, error } = await supabase.rpc('send_post_gift', { p_post_id: post.id, p_gift_name: giftName });
      if (error || !data?.success) throw new Error(error?.message || data?.message || 'Gift pathano jayni');
      setShowGift(false);
      setMsg('🎁 ' + (data.gift_emoji || '') + ' ' + giftName + ' গিফট পাঠানো হয়েছে! কমেন্টেও দেখাবে।');
      setCommentCount((c) => c + 1);
      if (showComments) loadComments();
      if (onChanged) onChanged();
    } catch (e) {
      setMsg('⚠️ ' + (e.message || 'Gift pathano jayni, abar chesta koro'));
    }
    setGiftBusy('');
  }

  function commentBody(body) {
    const text = String(body || '');
    const m = text.match(/^(@\S+)\s?([\s\S]*)$/);
    if (!m) return text;
    return (<><b style={{ color: '#1877f2' }}>{m[1]}</b>{m[2] ? ' ' + m[2] : ''}</>);
  }
  function renderComment(c, isReply) {
    return (
      <div key={c.id} style={{ display: 'flex', gap: 9, alignItems: 'flex-start', marginLeft: isReply ? 43 : 0 }}>
        <AvatarFrame src={c.avatar} name={c.name} size={isReply ? 30 : 34} level={c.level || 'Free'} verified={!!c.is_verified} />
        <div style={{ flex: 1, minWidth: 0, background: c.is_pinned ? '#fffbeb' : '#fff', border: c.is_pinned ? '1.5px solid #f59e0b' : '1px solid #d1fae5', borderRadius: '4px 16px 16px 16px', padding: '8px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            <strong style={{ color: '#064e3b', fontSize: 13.5 }}>{c.name || 'ইউজার'}</strong>
            {c.is_verified && <BlueTick size={13} />}
            {c.is_pinned && <span style={{ background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 10.5, fontWeight: 900, borderRadius: 999, padding: '2px 8px' }}>📌 পিন করা</span>}
            <small style={{ color: '#9ca3af', fontSize: 11, fontWeight: 700 }}>{feedTimeLabel(c.created_at)}</small>
            {(post.is_mine || isAdmin) && !isReply && (
              <button onClick={() => pinComment(c)} disabled={busy === 'pin-' + c.id}
                style={{ marginLeft: 'auto', border: '1px solid #fcd34d', background: c.is_pinned ? '#fef3c7' : '#fff', color: '#b45309', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '3px 9px', cursor: 'pointer' }}>
                {busy === 'pin-' + c.id ? '⏳' : c.is_pinned ? '📌 আনপিন' : '📌 পিন'}
              </button>
            )}
          </div>
          <p style={{ margin: '3px 0 0', color: '#1f2937', fontSize: 14, lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{commentBody(c.body)}</p>
          <button onClick={() => setReplyTo({ id: isReply ? c.parent_id : c.id, name: c.name || 'ইউজার' })}
            style={{ background: 'none', border: 'none', padding: '4px 0 0', color: '#059669', fontSize: 12, fontWeight: 900, cursor: 'pointer' }}>রিপ্লাই</button>
        </div>
      </div>
    );
  }
  const actionBtn = (active) => ({
    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
    padding: '9px 2px', borderRadius: 12, border: 'none', cursor: 'pointer',
    background: active ? '#e7f3ff' : 'transparent',
    color: active ? '#1877f2' : '#65676b', fontSize: 12, fontWeight: 900, minWidth: 0, whiteSpace: 'nowrap',
  });

  return (
    <article ref={cardRef} style={{ background: '#fff', border: trendRank > 0 && trendRank <= 3 ? '1.5px solid #f59e0b' : '1px solid #d1fae5', borderRadius: 0, overflow: 'hidden', boxShadow: trendRank > 0 && trendRank <= 3 ? '0 4px 16px rgba(245,158,11,.35)' : '0 1px 4px rgba(0,0,0,.16)', marginBottom: 12, textAlign: 'left' }}>
      {post.is_repost && post.reposted_by && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', background: 'linear-gradient(90deg,#ecfdf5,#fef3c7)', borderBottom: '1px solid #d1fae5' }}>
          <span style={{ fontSize: 15 }}>🔁</span>
          <AvatarFrame src={post.reposted_by.avatar} name={post.reposted_by.name} size={24} verified={!!post.reposted_by.is_verified} />
          <span style={{ color: '#065f46', fontSize: 13, fontWeight: 900, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {post.reposted_by.is_me ? 'তুমি রিপোস্ট করেছো' : `${post.reposted_by.name || 'ইউজার'} রিপোস্ট করেছে`}
          </span>
          {post.reposted_by.is_verified && <BlueTick size={13} />}
          <small style={{ marginLeft: 'auto', color: '#6b7280', fontSize: 11.5, fontWeight: 700, flexShrink: 0 }}>{feedTimeLabel(post.reposted_at)}</small>
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '16px 14px 12px' }}>
        <div onClick={openProfile} style={{ cursor: 'pointer', flexShrink: 0 }}><AvatarFrame src={post.avatar} name={post.name} size={46} level={post.level || 'Free'} verified={!!post.is_verified} /></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <strong onClick={openProfile} style={{ color: '#064e3b', fontSize: 15.5, cursor: 'pointer' }}>{post.name || 'ইউজার'}</strong>
            {post.is_verified && <BlueTick size={16} />}
            {post.level === 'Crown' && <span style={{ background: 'linear-gradient(135deg,#7c3aed,#facc15)', color: '#fff', fontSize: 10.5, fontWeight: 900, borderRadius: 999, padding: '2px 8px' }}>👑 Crown</span>}
            {post.level === 'Gold' && <span style={{ background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 10.5, fontWeight: 900, borderRadius: 999, padding: '2px 8px' }}>👑 Gold</span>}
            {post.level === 'Silver' && <span style={{ background: 'linear-gradient(135deg,#9ca3af,#e5e7eb)', color: '#1f2937', fontSize: 10.5, fontWeight: 900, borderRadius: 999, padding: '2px 8px' }}>🥈 Silver</span>}
            {trendRank > 0 && trendRank <= 10 && (
              <span style={{ background: 'linear-gradient(135deg,#dc2626,#f59e0b)', color: '#fff', fontSize: 10.5, fontWeight: 900, borderRadius: 999, padding: '2px 9px', boxShadow: '0 4px 12px rgba(220,38,38,.4)' }}>🔥 ট্রেন্ডিং #{toBnNum(trendRank)}</span>
            )}
          </div>
          <small style={{ color: '#6b7280', fontWeight: 700, fontSize: 12 }}>{feedTimeLabel(post.created_at)} · 👥 {toBnNum(post.follower_count || 0)} ফলোয়ার</small>
        </div>
        {!post.is_mine && <FollowButton userId={post.user_id} following={post.is_following} compact />}
        {post.is_mine && (
          <button onClick={() => { setCaptionDraft(captionText); setEditingCaption(!editingCaption); }} aria-label="পোস্ট এডিট" title="পোস্ট এডিট"
            style={{ width: 36, height: 36, borderRadius: '50%', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1877f2', fontSize: 15, cursor: 'pointer', flexShrink: 0 }}>✏️</button>
        )}
        {isAdmin && (
          <button onClick={deletePost} disabled={busy === 'delete'} aria-label="পোস্ট মুছো" title="পোস্ট মুছো"
            style={{ width: 36, height: 36, borderRadius: '50%', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 15, cursor: 'pointer', flexShrink: 0 }}>
            {busy === 'delete' ? '⏳' : '🗑️'}
          </button>
        )}
      </div>

      {editingCaption ? (
        <div style={{ margin: '0 14px 10px' }}>
          <textarea value={captionDraft} maxLength={1000} rows={3} onChange={(e) => setCaptionDraft(e.target.value)}
            placeholder="ক্যাপশন লিখো..."
            style={{ width: '100%', padding: '10px 12px', borderRadius: 12, border: '1px solid #bfdbfe', fontSize: 14.5, boxSizing: 'border-box', fontFamily: 'inherit', resize: 'vertical' }} />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button onClick={saveCaption} disabled={busy === 'edit'}
              style={{ flex: 1, padding: '10px', borderRadius: 10, border: 'none', background: '#1877f2', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>{busy === 'edit' ? '⏳' : 'সেভ করো'}</button>
            <button onClick={() => setEditingCaption(false)}
              style={{ flex: 1, padding: '10px', borderRadius: 10, border: '1px solid #e4e6eb', background: '#f0f2f5', color: '#050505', fontWeight: 900, cursor: 'pointer' }}>বাতিল</button>
          </div>
        </div>
      ) : captionText ? (
        <p style={{ margin: '0 14px 10px', color: '#1f2937', fontSize: 15, lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{renderCaptionText(captionText)}</p>
      ) : null}

      {post.media_type === 'video'
        ? <FeedVideo src={post.media_url} />
        : <img src={post.media_url} alt={post.caption || 'ছবি'} loading="lazy" onClick={() => window.open(post.media_url, '_blank')}
            style={{ width: '100%', maxHeight: 560, objectFit: 'cover', display: 'block', cursor: 'pointer', background: '#ecfdf5' }} />}

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 14px 7px', color: '#65676b', fontSize: 13.5, fontWeight: 600 }}>
        <button onClick={openLikers} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#65676b', fontSize: 13.5, fontWeight: 600 }}>
          <span style={{ background: '#1877f2', color: '#fff', borderRadius: '50%', width: 20, height: 20, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>👍</span>
          <span>{toBnNum(likeCount)}</span>
        </button>
        <span style={{ marginLeft: 'auto' }}>👁️ {toBnNum(viewCount)} · {toBnNum(commentCount)} কমেন্ট · {toBnNum(shareCount)} শেয়ার · {toBnNum(repostCount)} রিপোস্ট</span>
      </div>
      {post.is_mine && (
        <div style={{ margin: '0 14px 8px', background: 'linear-gradient(90deg,#ecfdf5,#fef3c7)', border: '1px solid #a7f3d0', borderRadius: 10, padding: '8px 12px', color: '#065f46', fontSize: 12.5, fontWeight: 800 }}>
          💰 মনিটাইজেশন চালু · 👁️ {toBnNum(viewCount)} ভিউ
          <div style={{ height: 6, background: '#d1fae5', borderRadius: 999, marginTop: 6, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: Math.min(100, (viewCount % 1000) / 10) + '%', background: 'linear-gradient(90deg,#059669,#f59e0b)', borderRadius: 999 }} />
          </div>
        </div>
      )}
      <div style={{ display: 'flex', gap: 4, padding: '4px 10px 6px', margin: '0 8px', borderTop: '1px solid #e4e6eb', borderBottom: '1px solid #e4e6eb' }}>
        <button onClick={toggleLike} style={{ ...actionBtn(liked), background: liked ? '#1877f2' : 'transparent', color: liked ? '#fff' : '#65676b' }}>👍 {liked ? 'Liked' : 'Like'}</button>
        <button onClick={toggleComments} style={actionBtn(showComments)}>💬 কমেন্ট</button>
        <button onClick={sharePost} style={actionBtn(false)}>↗️ শেয়ার</button>
        {!post.is_mine && (
          <button onClick={toggleRepost} disabled={busy === 'repost'}
            style={{ ...actionBtn(reposted), background: reposted ? 'linear-gradient(135deg,#d1fae5,#a7f3d0)' : 'transparent', color: reposted ? '#047857' : '#374151' }}>
            🔁 রিপোস্ট
          </button>
        )}
        {post.is_mine && repostCount > 0 && (
          <span style={{ ...actionBtn(false), cursor: 'default', color: '#047857' }}>🔁 রিপোস্ট</span>
        )}
        {!post.is_mine && (
          <button onClick={() => setShowGift(!showGift)} style={{ ...actionBtn(showGift), background: showGift ? 'linear-gradient(135deg,#f59e0b,#facc15)' : 'transparent', color: showGift ? '#451a03' : '#b45309' }}>🎁 গিফট</button>
        )}
        {!post.is_mine && (
          <button onClick={() => setShowReport(true)} disabled={reported} style={{ ...actionBtn(reported), flex: '0 0 auto', padding: '10px 10px', opacity: reported ? 0.65 : 1 }}>
            {reported ? '🚩 রিপোর্ট হয়েছে' : '🚩'}
          </button>
        )}
      </div>

      {showReport && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(2,20,14,0.72)', backdropFilter: 'blur(6px)', zIndex: 9999, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={() => setShowReport(false)}>
          <div style={{ background: '#fff', borderRadius: '24px 24px 0 0', width: '100%', maxWidth: 520, maxHeight: '92vh', overflowY: 'auto', borderTop: '3px solid #f59e0b' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ background: 'linear-gradient(150deg,#022c22,#065f46 55%,#0aa15f)', padding: '18px 16px', textAlign: 'center', borderBottom: '3px solid #f59e0b' }}>
              <p style={{ margin: 0, color: '#fff', fontWeight: 900, fontSize: 22 }}>🚩 Report</p>
              <p style={{ margin: '4px 0 0', color: '#fde68a', fontWeight: 800 }}>কেন রিপোর্ট করতেছো?</p>
            </div>
            <div style={{ padding: 14 }}>
              {[['🔞','18+ / Nudity','অশ্লীল ছবি বা ভিডিও'],['👊','Violence','মারামারি / রক্ত / ভয়ংকর'],['😡','Harassment','গালি / হুমকি / বিরক্ত করা'],['🗑️','Spam','একই পোস্ট বারবার'],['💸','Scam / Fraud','টাকা হাতানোর ফাঁদ'],['🚫','Hate Speech','ধর্ম/জাতি নিয়ে ঘৃণা'],['📰','False Information','ভুয়া খবর'],['✏️','Other','অন্য কারণ']].map(([emoji, title, sub]) => (
                <button key={title} onClick={() => setReportReason(title)} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', padding: '11px 14px', marginBottom: 8, borderRadius: 16, cursor: 'pointer', border: reportReason === title ? '2px solid #f59e0b' : '1px solid #a7f3d0', background: reportReason === title ? '#fef3c7' : '#f0fdf4' }}>
                  <span style={{ fontSize: 24 }}>{emoji}</span>
                  <span style={{ flex: 1 }}><strong style={{ display: 'block', color: '#064e3b', fontSize: 15 }}>{title}</strong><small style={{ color: '#6b7280', fontWeight: 700 }}>{sub}</small></span>
                  <span style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid #059669', background: reportReason === title ? '#059669' : '#fff', boxShadow: reportReason === title ? 'inset 0 0 0 3px #fff' : 'none' }} />
                </button>
              ))}
              <input type="text" placeholder="আরো কিছু লিখতে চাইলে লেখো..." value={reportNote} maxLength={200} onChange={(e) => setReportNote(e.target.value)} style={{ width: '100%', padding: '12px 14px', borderRadius: 14, border: '1px solid #a7f3d0', fontSize: 14, boxSizing: 'border-box', marginBottom: 12 }} />
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setShowReport(false)} style={{ flex: 1, padding: 13, borderRadius: 16, border: 'none', background: '#f3f4f6', color: '#374151', fontWeight: 900, cursor: 'pointer' }}>বাতিল করো</button>
                <button onClick={reportPost} disabled={busy === 'report'} style={{ flex: 1.4, padding: 13, borderRadius: 16, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>{busy === 'report' ? '⏳' : '🚩 Report'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {isAdmin && Number(post.report_count || 0) > 0 && (
        <p style={{ margin: '0 14px 8px', color: '#dc2626', fontSize: 12.5, fontWeight: 900 }}>🚩 {toBnNum(post.report_count)}টি রিপোর্ট এসেছে</p>
      )}
      {msg && <p style={{ margin: '0 14px 10px', color: '#065f46', fontSize: 13, fontWeight: 800 }}>{msg}</p>}
      <ProfileCardModal profile={profileCard} onClose={() => setProfileCard(null)} />
      {showGift && !post.is_mine && (
        <div style={{ margin: '0 14px 12px', background: 'linear-gradient(135deg,#fffbeb,#fef3c7)', border: '1px solid #f59e0b', borderRadius: 16, padding: 12 }}>
          <strong style={{ display: 'block', color: '#92400e', fontSize: 14, marginBottom: 8 }}>🎁 গিফট পাঠাও — coin পোস্ট যার, তার wallet এ যাবে</strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {[['Rose', '🌹', 10], ['Heart', '❤️', 50], ['Crown', '👑', 500], ['Rocket', '🚀', 1000]].map(([name, emoji, coins]) => (
              <button key={name} onClick={() => sendGift(name)} disabled={!!giftBusy}
                style={{ border: '1px solid #fcd34d', background: '#fff', borderRadius: 14, padding: '10px 4px', cursor: 'pointer', opacity: giftBusy && giftBusy !== name ? 0.5 : 1 }}>
                <span style={{ display: 'block', fontSize: 28 }}>{giftBusy === name ? '⏳' : emoji}</span>
                <strong style={{ display: 'block', fontSize: 12.5, color: '#92400e' }}>{name}</strong>
                <small style={{ fontWeight: 900, color: '#b45309' }}>🪙 {toBnNum(coins)}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      {showComments && (
        <div style={{ padding: '4px 14px 14px', borderTop: '1px solid #ecfdf5', background: '#f0fdf4' }}>
          {comments === null ? (
            <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 800, fontSize: 13.5, margin: '12px 0' }}>কমেন্ট লোড হচ্ছে...</p>
          ) : comments.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#6b7280', fontWeight: 700, fontSize: 13.5, margin: '12px 0' }}>এখনো কোনো কমেন্ট নাই। প্রথম কমেন্টটা করো!</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '12px 0', maxHeight: 320, overflowY: 'auto' }}>
              {comments.filter((c) => !c.parent_id).map((c) => (
                <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {renderComment(c, false)}
                  {comments.filter((r) => r.parent_id === c.id).map((r) => renderComment(r, true))}
                </div>
              ))}
              {comments.filter((c) => c.parent_id && !comments.some((x) => x.id === c.parent_id)).map((c) => renderComment(c, true))}
            </div>
          )}
          {replyTo && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ background: '#d1fae5', color: '#065f46', borderRadius: 999, padding: '5px 12px', fontSize: 12.5, fontWeight: 900 }}>@{String(replyTo.name || 'ইউজার').split(' ')[0]} কে reply</span>
              <button onClick={() => setReplyTo(null)} style={{ background: 'none', border: 'none', color: '#b45309', fontWeight: 900, fontSize: 12.5, cursor: 'pointer' }}>✕ বাদ দাও</button>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              placeholder={replyTo ? '@' + String(replyTo.name || 'ইউজার').split(' ')[0] + ' কে reply লিখো...' : 'কমেন্ট লিখো...'}
              value={commentText}
              maxLength={500}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addComment(); }}
              style={{ flex: 1, minWidth: 0, padding: '11px 14px', borderRadius: 999, border: '1px solid #a7f3d0', fontSize: 14, background: '#fff', boxSizing: 'border-box' }}
            />
            <button onClick={addComment} disabled={busy === 'comment' || !commentText.trim()}
              style={{ padding: '11px 18px', borderRadius: 999, border: 'none', fontWeight: 900, fontSize: 14, cursor: 'pointer', background: 'linear-gradient(135deg,#059669,#0aa15f)', color: '#fff', opacity: busy === 'comment' || !commentText.trim() ? 0.5 : 1, flexShrink: 0 }}>
              {busy === 'comment' ? '⏳' : 'পাঠাও'}
            </button>
          </div>
        </div>
      )}
      {likers !== null && (
        <div onClick={() => setLikers(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 9999, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', width: '100%', maxWidth: 480, maxHeight: '72vh', borderRadius: '20px 20px 0 0', padding: '14px 16px 20px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span style={{ background: '#1877f2', color: '#fff', borderRadius: '50%', width: 24, height: 24, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>👍</span>
              <strong style={{ flex: 1, color: '#064e3b', fontSize: 16 }}>কে কে লাইক করেছে ({toBnNum(likeCount)})</strong>
              <button onClick={() => setLikers(null)} style={{ background: '#ecfdf5', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', fontSize: 15, fontWeight: 900, color: '#065f46' }}>✕</button>
            </div>
            {likers === 'loading' ? (
              <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 800, fontSize: 14, margin: '18px 0' }}>লোড হচ্ছে...</p>
            ) : likers.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#6b7280', fontWeight: 700, fontSize: 14, margin: '18px 0' }}>এখনো কেউ লাইক করেনি।</p>
            ) : (
              <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {likers.map((u) => (
                  <div key={u.user_id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 4px', borderBottom: '1px solid #ecfdf5' }}>
                    <AvatarFrame src={u.avatar} name={u.name} size={40} level={u.level || 'Free'} verified={!!u.is_verified} />
                    <strong style={{ flex: 1, minWidth: 0, color: '#064e3b', fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 5 }}>{u.name || 'ইউজার'}{u.is_verified && <BlueTick size={14} />}{u.is_mine && <span style={{ color: '#059669', fontSize: 12 }}>(তুমি)</span>}</strong>
                    <small style={{ color: '#9ca3af', fontSize: 11.5, fontWeight: 700 }}>{feedTimeLabel(u.created_at)}</small>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

function GroupsPanel({ session }) {
  const uid = session?.user?.id;
  const [groups, setGroups] = useState(null);
  const [open, setOpen] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [gName, setGName] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [members, setMembers] = useState(null);
  const [myGroupRole, setMyGroupRole] = useState('member');
  const chatEndRef = useRef(null);

  async function loadGroups() {
    try {
      const { data, error } = await supabase.rpc('get_groups');
      setGroups(!error && data?.success && Array.isArray(data.groups) ? data.groups : []);
    } catch (e) { setGroups([]); }
  }
  useEffect(() => { loadGroups(); try { const gid = new URLSearchParams(window.location.search).get('group'); if (gid) supabase.rpc('toggle_group_join', { p_group_id: gid }).then(() => loadGroups()).catch(() => {}); } catch (e) {} }, []);

  async function loadMessages(gid) {
    try {
      const { data, error } = await supabase.rpc('get_group_messages', { p_group_id: gid });
      if (!error && data?.success && Array.isArray(data.messages)) setMessages(data.messages);
    } catch (e) {}
  }
  useEffect(() => {
    if (!open) return;
    loadMessages(open.id);
    const iv = setInterval(() => loadMessages(open.id), 5000);
    return () => clearInterval(iv);
  }, [open?.id]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length, open?.id]);

  async function createGroup() {
    if (busy || gName.trim().length < 2) { setMsg('Group এর নাম দাও'); return; }
    setBusy(true); setMsg('');
    try {
      const { data, error } = await supabase.rpc('create_group', { p_name: gName.trim(), p_description: gDesc.trim(), p_cover_url: null });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setGName(''); setGDesc(''); setShowCreate(false);
      await loadGroups();
      setMsg('🎉 Group তৈরি হয়েছে!');
    } catch (e) { setMsg('Group হয়নি: ' + (e.message || 'আবার চেষ্টা করো')); }
    setBusy(false);
  }

  async function toggleJoin(g) {
    try {
      const { data, error } = await supabase.rpc('toggle_group_join', { p_group_id: g.id });
      if (error || !data?.success) { setMsg(data?.message || 'হয়নি, আবার চেষ্টা করো'); return; }
      await loadGroups();
      if (data.is_member) setOpen({ ...g, is_member: true, member_count: (g.member_count || 0) + 1 });
    } catch (e) { setMsg('হয়নি, আবার চেষ্টা করো'); }
  }

  async function loadMembers() {
    try {
      const { data } = await supabase.rpc('get_group_members', { p_group_id: open.id });
      if (data?.success) { setMembers(data.members || []); setMyGroupRole(data.my_role || 'member'); }
    } catch (e) {}
  }
  async function memberAction(m, action) {
    try {
      const { data } = await supabase.rpc('group_member_action', { p_group_id: open.id, p_user_id: m.user_id, p_action: action });
      setMsg(data?.message || 'হয়েছে');
      loadMembers(); loadGroups();
    } catch (e) { setMsg('হয়নি, আবার চেষ্টা করো'); }
  }
  async function sendMsg() {
    if (!open || !text.trim()) return;
    const t = text.trim(); setText('');
    try {
      const { data, error } = await supabase.rpc('send_group_message', { p_group_id: open.id, p_message: t });
      if (error || !data?.success) { setMsg(data?.message || 'Message যায়নি'); setText(t); return; }
      loadMessages(open.id);
    } catch (e) { setText(t); }
  }

  if (open) {
    return (
      <div style={{ background: '#fff', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderBottom: '1px solid #e4e6eb', position: 'sticky', top: 52, background: '#fff', zIndex: 40 }}>
          <button onClick={() => setOpen(null)} style={{ width: 36, height: 36, borderRadius: '50%', border: 'none', background: '#e4e6eb', fontSize: 16, cursor: 'pointer' }}>←</button>
          <span style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg,#1877f2,#42b883)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>👥</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ color: '#050505', fontSize: 16, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{open.name}</strong>
            <small onClick={() => { setMembers([]); loadMembers(); }} style={{ color: '#1877f2', fontWeight: 800, cursor: 'pointer' }}>{toBnNum(open.member_count || 0)} members · দেখো</small>
          </div>
          <button onClick={async () => { const link = window.location.origin + '/?group=' + open.id; try { if (navigator.share) await navigator.share({ title: open.name, text: open.name + ' group e join koro!', url: link }); else { await navigator.clipboard.writeText(link); setMsg('🔗 Group link copy হয়েছে!'); } } catch (e) {} }} style={{ padding: '9px 14px', borderRadius: 999, border: 'none', background: '#1877f2', color: '#fff', fontWeight: 900, fontSize: 13, cursor: 'pointer', flexShrink: 0 }}>🔗 Share</button>
        </div>
        <div style={{ padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 10, minHeight: 320, background: '#f0f2f5' }}>
          {messages.length === 0 && <p style={{ textAlign: 'center', color: '#65676b', fontWeight: 700 }}>এখনো কোনো message নাই, প্রথম message তুমিই দাও!</p>}
          {messages.map((m) => (
            <div key={m.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexDirection: m.is_mine ? 'row-reverse' : 'row' }}>
              <AvatarFrame src={m.sender_avatar} name={m.sender_name} size={30} level="Free" verified={!!m.is_verified} />
              <div style={{ maxWidth: '75%' }}>
                {!m.is_mine && <small style={{ display: 'block', color: '#65676b', fontWeight: 800, fontSize: 12, marginBottom: 2 }}>{m.sender_name}</small>}
                <div style={{ background: m.is_mine ? '#1877f2' : '#fff', color: m.is_mine ? '#fff' : '#050505', padding: '9px 13px', borderRadius: 18, fontSize: 14.5, boxShadow: '0 1px 3px rgba(0,0,0,.12)', wordBreak: 'break-word' }}>{m.message}</div>
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
        <div style={{ display: 'flex', gap: 8, padding: '10px 12px', borderTop: '1px solid #e4e6eb', background: '#fff', position: 'sticky', bottom: 76 }}>
          <input type="text" placeholder="Message লেখো..." value={text} maxLength={1000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') sendMsg(); }}
            style={{ flex: 1, minWidth: 0, padding: '11px 16px', borderRadius: 999, border: 'none', background: '#f0f2f5', fontSize: 14.5, boxSizing: 'border-box' }} />
          <button onClick={sendMsg} style={{ width: 44, height: 44, borderRadius: '50%', border: 'none', background: '#1877f2', color: '#fff', fontSize: 18, cursor: 'pointer', flexShrink: 0 }}>➤</button>
        </div>
        {msg && <p style={{ padding: '0 14px 10px', color: '#dc2626', fontWeight: 800, fontSize: 13 }}>{msg}</p>}
        {members !== null && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 200, display: 'flex', alignItems: 'flex-end' }} onClick={() => setMembers(null)}>
            <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', width: '100%', maxHeight: '78dvh', overflowY: 'auto', borderRadius: '22px 22px 0 0', padding: 18, boxSizing: 'border-box' }}>
              <strong style={{ fontSize: 18, color: '#050505', display: 'block', marginBottom: 12 }}>👥 Members ({toBnNum(members.length)})</strong>
              {members.map((m) => (
                <div key={m.user_id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid #e4e6eb' }}>
                  <AvatarFrame src={m.avatar_url} name={m.name} size={42} level="Free" verified={!!m.is_verified} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ color: '#050505', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}{m.is_me ? ' (তুমি)' : ''}</strong>
                    <small style={{ color: m.role === 'owner' ? '#b45309' : m.role === 'admin' ? '#1877f2' : '#65676b', fontWeight: 900 }}>{m.role === 'owner' ? '👑 Owner' : m.role === 'admin' ? '🛡️ Admin' : 'Member'}</small>
                  </div>
                  {!m.is_me && m.role !== 'owner' && myGroupRole === 'owner' && m.role !== 'admin' && (
                    <button onClick={() => memberAction(m, 'make_admin')} style={{ padding: '8px 12px', borderRadius: 10, border: 'none', background: '#e7f3ff', color: '#1877f2', fontWeight: 900, fontSize: 12.5, cursor: 'pointer' }}>Admin বানাও</button>
                  )}
                  {!m.is_me && m.role === 'admin' && myGroupRole === 'owner' && (
                    <button onClick={() => memberAction(m, 'remove_admin')} style={{ padding: '8px 12px', borderRadius: 10, border: 'none', background: '#fef3c7', color: '#92400e', fontWeight: 900, fontSize: 12.5, cursor: 'pointer' }}>Admin সরাও</button>
                  )}
                  {!m.is_me && m.role !== 'owner' && (myGroupRole === 'owner' || myGroupRole === 'admin') && (
                    <button onClick={() => memberAction(m, 'kick')} style={{ padding: '8px 12px', borderRadius: 10, border: 'none', background: '#fee2e2', color: '#991b1b', fontWeight: 900, fontSize: 12.5, cursor: 'pointer' }}>Remove</button>
                  )}
                </div>
              ))}
              <button onClick={() => setMembers(null)} style={{ width: '100%', marginTop: 14, padding: 13, borderRadius: 12, border: 'none', background: '#f0f2f5', color: '#050505', fontWeight: 900, cursor: 'pointer' }}>বন্ধ করো</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ padding: '0 12px' }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, boxShadow: '0 1px 4px rgba(0,0,0,.1)' }}>
        <strong style={{ fontSize: 19, color: '#050505' }}>Groups</strong>
        <p style={{ margin: '4px 0 12px', color: '#65676b', fontSize: 13.5, fontWeight: 600 }}>তোমার পছন্দের group এ join করে সবাই মিলে message করো।</p>
        <button onClick={() => setShowCreate(!showCreate)} style={{ width: '100%', padding: '12px', borderRadius: 12, border: 'none', background: '#e7f3ff', color: '#1877f2', fontWeight: 900, fontSize: 15, cursor: 'pointer' }}>⊕ Create Group</button>
        {showCreate && (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input type="text" placeholder="Group এর নাম" value={gName} maxLength={60} onChange={(e) => setGName(e.target.value)}
              style={{ padding: '12px 14px', borderRadius: 12, border: '1px solid #e4e6eb', background: '#f0f2f5', fontSize: 15, boxSizing: 'border-box' }} />
            <input type="text" placeholder="Group সম্পর্কে কিছু লেখো (ঐচ্ছিক)" value={gDesc} maxLength={300} onChange={(e) => setGDesc(e.target.value)}
              style={{ padding: '12px 14px', borderRadius: 12, border: '1px solid #e4e6eb', background: '#f0f2f5', fontSize: 15, boxSizing: 'border-box' }} />
            <button onClick={createGroup} disabled={busy} style={{ padding: '12px', borderRadius: 12, border: 'none', background: '#1877f2', color: '#fff', fontWeight: 900, fontSize: 15, cursor: 'pointer', opacity: busy ? 0.6 : 1 }}>{busy ? 'তৈরি হচ্ছে...' : 'Group তৈরি করো'}</button>
          </div>
        )}
        {msg && <p style={{ margin: '10px 0 0', color: '#1877f2', fontWeight: 800, fontSize: 13.5 }}>{msg}</p>}
      </div>

      {groups === null ? (
        <p style={{ textAlign: 'center', color: '#65676b', fontWeight: 900, margin: '24px 0' }}>Groups লোড হচ্ছে...</p>
      ) : groups.length === 0 ? (
        <EmptyState icon="👥" title="এখনো কোনো group নাই" sub="প্রথম group টা তুমিই তৈরি করো!" />
      ) : (
        <>
          {groups.some((g) => !g.is_member) && <strong style={{ display: 'block', fontSize: 17, color: '#050505', margin: '4px 2px 10px' }}>✨ Suggested for you</strong>}
          {groups.filter((g) => !g.is_member).map((g) => (
        <div key={g.id} style={{ background: '#fff', borderRadius: 16, padding: 14, marginBottom: 10, boxShadow: '0 1px 4px rgba(0,0,0,.1)', display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ width: 64, height: 64, borderRadius: 16, background: 'linear-gradient(135deg,#1877f2,#42b883)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, flexShrink: 0 }}>👥</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ color: '#050505', fontSize: 16, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</strong>
            <small style={{ color: '#65676b', fontWeight: 700, display: 'block' }}>{toBnNum(g.member_count || 0)} members{g.is_owner ? ' · তুমি Owner' : ''}</small>
            {g.description && <small style={{ color: '#65676b', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.description}</small>}
          </div>
          {g.is_member ? (
            <button onClick={() => setOpen(g)} style={{ padding: '10px 18px', borderRadius: 10, border: 'none', background: '#e7f3ff', color: '#1877f2', fontWeight: 900, fontSize: 14, cursor: 'pointer', flexShrink: 0 }}>Open</button>
          ) : (
            <button onClick={() => toggleJoin(g)} style={{ padding: '10px 20px', borderRadius: 10, border: 'none', background: '#1877f2', color: '#fff', fontWeight: 900, fontSize: 14, cursor: 'pointer', flexShrink: 0 }}>Join</button>
          )}
        </div>
          ))}
          {groups.some((g) => g.is_member) && <strong style={{ display: 'block', fontSize: 17, color: '#050505', margin: '16px 2px 10px' }}>👥 Your groups</strong>}
          {groups.filter((g) => g.is_member).map((g) => (
        <div key={g.id} style={{ background: '#fff', borderRadius: 16, padding: 14, marginBottom: 10, boxShadow: '0 1px 4px rgba(0,0,0,.1)', display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ width: 64, height: 64, borderRadius: 16, background: 'linear-gradient(135deg,#1877f2,#42b883)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, flexShrink: 0 }}>👥</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ color: '#050505', fontSize: 16, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</strong>
            <small style={{ color: '#65676b', fontWeight: 700, display: 'block' }}>{toBnNum(g.member_count || 0)} members{g.is_owner ? ' · তুমি Owner' : ''}</small>
            {g.description && <small style={{ color: '#65676b', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.description}</small>}
          </div>
          <button onClick={() => setOpen(g)} style={{ padding: '10px 18px', borderRadius: 10, border: 'none', background: '#e7f3ff', color: '#1877f2', fontWeight: 900, fontSize: 14, cursor: 'pointer', flexShrink: 0 }}>Open</button>
        </div>
          ))}
        </>
      )}
    </div>
  );
}


function StoryBar({ session, profileAvatar, profileName, profileVerified, myLevel }) {
  const uid = session?.user?.id;
  const [users, setUsers] = useState([]);
  const [viewer, setViewer] = useState(null); // {user, index}
  const [replyText, setReplyText] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const storyFileRef = useRef(null);

  async function loadStories() {
    try {
      const { data, error } = await supabase.rpc('get_stories');
      if (!error && data?.success && Array.isArray(data.users)) setUsers(data.users);
      else setUsers([]);
    } catch (e) { setUsers([]); }
    // Silent cleanup: nijer 30 ghontar beshi purono story file + row auto-delete.
    // Post/profile image kokhonoi na: shudhu story_ path gula.
    // File muchte fail hole row thake, porer bar abar try hobe.
    try {
      const { data: expired, error: expErr } = await supabase.rpc('get_my_expired_stories');
      const rows = (!expErr && expired?.success && Array.isArray(expired.stories)) ? expired.stories : [];
      const deletable = [];
      const paths = [];
      for (const r of rows) {
        const url = String(r?.media_url || '');
        const idx = url.indexOf('/post-media/');
        if (!r?.id || idx < 0) continue;
        let path = url.slice(idx + '/post-media/'.length).split('?')[0];
        try { path = decodeURIComponent(path); } catch (e) { /* raw path-i thak */ }
        if (!path.includes('/story_')) continue;
        deletable.push(r.id);
        paths.push(path);
      }
      if (paths.length) {
        const { error: rmErr } = await supabase.storage.from('post-media').remove(paths);
        if (!rmErr) await supabase.rpc('delete_my_expired_stories', { p_ids: deletable });
      }
    } catch (e) { /* silent: cleanup fail hole story load atkabe na */ }
  }
  useEffect(() => { loadStories(); }, []);

  async function addStory(f) {
    if (!f || !uid || busy) return;
    const isImage = f.type && f.type.startsWith('image/');
    const isVideo = f.type && f.type.startsWith('video/');
    if (!isImage && !isVideo) { setMsg('শুধু ছবি বা ভিডিও দেওয়া যাবে'); return; }
    if (isImage && f.size > 20 * 1024 * 1024) { setMsg('ছবি সর্বোচ্চ 20MB'); return; }
    if (isVideo && f.size > 50 * 1024 * 1024) { setMsg('ভিডিও সর্বোচ্চ 50MB'); return; }
    setBusy('add'); setMsg('');
    try {
      const cf = await compressImage(f);
      const safeName = (cf.name || 'media').replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${uid}/story_${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage.from('post-media').upload(path, cf, { contentType: cf.type });
      if (upErr) throw new Error(upErr.message);
      const publicUrl = supabase.storage.from('post-media').getPublicUrl(path).data.publicUrl;
      const { data, error } = await supabase.rpc('create_story', {
        p_media_url: publicUrl, p_media_type: isVideo ? 'video' : 'image', p_caption: '',
      });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setMsg('🎉 Story হয়েছে! ২৪ ঘণ্টা থাকবে।');
      await loadStories();
    } catch (e) { setMsg('Story হয়নি: ' + (e.message || 'আবার চেষ্টা করো')); }
    setBusy('');
  }

  async function sendStoryReply(body) {
    const text = String(body || '').trim();
    if (!text || !viewer || busy) return;
    const story = viewer.user.stories[viewer.index];
    if (!story) return;
    setBusy('reply');
    try {
      const { data, error } = await supabase.rpc('reply_story', { p_story_id: story.id, p_body: text });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setReplyText(''); setMsg('রিপ্লাই পাঠানো হয়েছে 💬');
    } catch (e) { setMsg('রিপ্লাই হয়নি, আবার চেষ্টা করো'); }
    setBusy('');
  }

  async function removeStory() {
    if (!viewer || busy) return;
    const story = viewer.user.stories[viewer.index];
    if (!story) return;
    setBusy('delete');
    try {
      const { data, error } = await supabase.rpc('delete_story', { p_story_id: story.id });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setViewer(null); setMsg('Story মুছে ফেলা হয়েছে');
      await loadStories();
    } catch (e) { setMsg('Story মোছা হয়নি, আবার চেষ্টা করো'); }
    setBusy('');
  }

  function moveStory(dir) {
    if (!viewer) return;
    const next = viewer.index + dir;
    if (next < 0) return;
    if (next >= viewer.user.stories.length) { setViewer(null); return; }
    setViewer({ user: viewer.user, index: next });
  }

  const ringStyle = { width: 64, height: 64, borderRadius: '50%', padding: 3, background: 'linear-gradient(45deg,#f59e0b,#facc15,#059669)', margin: '0 auto', boxSizing: 'border-box' };
  const cur = viewer ? viewer.user.stories[viewer.index] : null;

  return (
    <div style={{ background: '#fff', padding: '12px 12px 8px', marginBottom: 10 }}>
      <div style={{ display: 'flex', gap: 14, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 4 }}>
        <div style={{ textAlign: 'center', width: 72, flexShrink: 0 }}>
          <button onClick={() => storyFileRef.current && storyFileRef.current.click()} disabled={busy === 'add'}
            style={{ ...ringStyle, border: 'none', cursor: 'pointer', display: 'block', position: 'relative', background: '#d1fae5' }}>
            <span style={{ display: 'flex', width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', background: '#ecfdf5' }}>
              <AvatarFrame src={profileAvatar} name={profileName} size={56} level={myLevel || 'Free'} verified={!!profileVerified} />
            </span>
            <span style={{ position: 'absolute', right: 0, bottom: 0, width: 22, height: 22, borderRadius: '50%', background: '#059669', color: '#fff', fontSize: 16, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff' }}>{busy === 'add' ? '⏳' : '+'}</span>
          </button>
          <small style={{ display: 'block', marginTop: 5, fontSize: 11.5, fontWeight: 800, color: '#065f46' }}>তোমার Story</small>
        </div>
        {users.map((u) => (
          <div key={u.user_id} style={{ textAlign: 'center', width: 72, flexShrink: 0 }}>
            <button onClick={() => setViewer({ user: u, index: 0 })}
              style={{ ...ringStyle, border: 'none', cursor: 'pointer', display: 'block' }}>
              <span style={{ display: 'flex', width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', background: '#ecfdf5', border: '2px solid #fff', boxSizing: 'border-box' }}>
                <AvatarFrame src={u.avatar} name={u.name} size={54} level={u.level || 'Free'} verified={!!u.is_verified} />
              </span>
            </button>
            <small style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, marginTop: 5, fontSize: 11.5, fontWeight: 800, color: '#065f46', overflow: 'hidden', whiteSpace: 'nowrap' }}>
              {u.is_mine ? 'তুমি' : String(u.name || 'ইউজার').split(' ')[0]}{u.is_verified && <BlueTick size={11} />}
            </small>
          </div>
        ))}
      </div>
      <input ref={storyFileRef} type="file" accept="image/*,video/*" style={{ display: 'none' }}
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; addStory(f); }} />
      {msg && <p style={{ margin: '6px 2px 2px', color: '#059669', fontSize: 13, fontWeight: 800 }}>{msg}</p>}

      {viewer && cur && (
        <div style={{ position: 'fixed', inset: 0, background: '#000', zIndex: 10000, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', gap: 5, padding: '14px 14px 8px' }}>
            {viewer.user.stories.map((st, i) => (
              <span key={st.id} style={{ flex: 1, height: 4, borderRadius: 99, background: i <= viewer.index ? '#fff' : 'rgba(255,255,255,.35)' }} />
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 14px 10px', color: '#fff' }}>
            <AvatarFrame src={viewer.user.avatar} name={viewer.user.name} size={40} level={viewer.user.level || 'Free'} verified={!!viewer.user.is_verified} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 15 }}>{viewer.user.name || 'ইউজার'}{viewer.user.is_verified && <BlueTick size={14} />}</strong>
              <small style={{ color: '#d1d5db', fontWeight: 700 }}>{feedTimeLabel(cur.created_at)}</small>
            </div>
            {viewer.user.is_mine && (
              <button onClick={removeStory} disabled={busy === 'delete'}
                style={{ background: 'rgba(255,255,255,.15)', border: 'none', color: '#fff', borderRadius: 999, padding: '8px 13px', fontWeight: 900, fontSize: 13, cursor: 'pointer' }}>
                {busy === 'delete' ? '⏳' : '🗑️ মুছো'}
              </button>
            )}
            <button onClick={() => setViewer(null)}
              style={{ background: 'rgba(255,255,255,.15)', border: 'none', color: '#fff', borderRadius: '50%', width: 38, height: 38, fontSize: 16, fontWeight: 900, cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: 'linear-gradient(160deg,#064e3b,#059669)' }}>
            {cur.media_type === 'video'
              ? <video key={cur.id} src={cur.media_url} autoPlay muted playsInline controls style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              : <img key={cur.id} src={cur.media_url} alt="Story" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
            <button onClick={() => moveStory(-1)} aria-label="আগেরটা"
              style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '28%', background: 'transparent', border: 'none', cursor: 'pointer' }} />
            <button onClick={() => moveStory(1)} aria-label="পরেরটা"
              style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '28%', background: 'transparent', border: 'none', cursor: 'pointer' }} />
            {cur.caption && <p style={{ position: 'absolute', left: 16, right: 16, bottom: 14, margin: 0, color: '#fff', fontWeight: 800, fontSize: 15, textAlign: 'center', textShadow: '0 1px 6px rgba(0,0,0,.7)' }}>{cur.caption}</p>}
          </div>
          {!viewer.user.is_mine && (
            <div style={{ display: 'flex', gap: 8, padding: '12px 14px 18px', alignItems: 'center' }}>
              <input type="text" placeholder="Reply লিখো..." value={replyText} maxLength={300}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') sendStoryReply(replyText); }}
                style={{ flex: 1, minWidth: 0, padding: '12px 16px', borderRadius: 999, border: '2px solid rgba(255,255,255,.6)', background: 'transparent', color: '#fff', fontSize: 14.5, boxSizing: 'border-box' }} />
              <button onClick={() => sendStoryReply(replyText)} disabled={busy === 'reply' || !replyText.trim()}
                style={{ background: '#059669', border: 'none', color: '#fff', borderRadius: 999, padding: '12px 18px', fontWeight: 900, cursor: 'pointer', opacity: busy === 'reply' || !replyText.trim() ? 0.5 : 1 }}>
                {busy === 'reply' ? '⏳' : 'পাঠাও'}
              </button>
              <button onClick={() => sendStoryReply('❤️')} disabled={busy === 'reply'}
                style={{ background: 'none', border: 'none', fontSize: 28, cursor: 'pointer', padding: 2 }}>❤️</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FeedPage({ session, userRole, profileAvatar, profileName, profileVerified, myLevel }) {
  const uid = session?.user?.id;
  const [filter, setFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [posts, setPosts] = useState(null);
  const [loadErr, setLoadErr] = useState(false);
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [posting, setPosting] = useState(false);
  const [msg, setMsg] = useState('');
  const [showReports, setShowReports] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [reports, setReports] = useState(null);
  const fileRef = useRef(null);
  const isAdmin = userRole === 'admin' || userRole === 'moderator';

  async function loadFeed(f) {
    try {
      const { data, error } = await supabase.rpc('get_feed', { p_filter: f || filter, p_limit: 30, p_offset: 0 });
      if (!error && data?.success && Array.isArray(data.posts)) {
        setPosts(data.posts);
        setLoadErr(false);
      } else { setPosts([]); setLoadErr(true); }
    } catch (e) { setPosts([]); setLoadErr(true); }
  }

  useEffect(() => { if (filter !== 'search' && filter !== 'groups') { setPosts(null); loadFeed(filter); } if (isAdmin) loadReports(); }, [filter]);
  useEffect(() => {
    const onTag = async (e) => {
      const tag = String(e.detail || '').trim();
      if (!tag) return;
      setFilter('search'); setSearchText('#' + tag); setPosts(null);
      try {
        const { data, error } = await supabase.rpc('search_posts', { p_query: tag });
        setPosts(!error && data?.success && Array.isArray(data.posts) ? data.posts : []);
        setLoadErr(!!error);
      } catch (err) { setPosts([]); setLoadErr(true); }
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) {}
    };
    window.addEventListener('sotto-hashtag', onTag);
    return () => window.removeEventListener('sotto-hashtag', onTag);
  }, []);
  async function doSearch() {
    if (!searchText.trim()) return;
    setPosts(null);
    try {
      const { data, error } = await supabase.rpc('search_posts', { p_query: searchText.trim() });
      setPosts(!error && data?.success && Array.isArray(data.posts) ? data.posts : []);
      setLoadErr(!!error);
    } catch (e) { setPosts([]); setLoadErr(true); }
  }

  async function loadReports() {
    try {
      const { data, error } = await supabase.rpc('get_reported_posts');
      if (!error && data?.success && Array.isArray(data.posts)) setReports(data.posts);
      else setReports([]);
    } catch (e) { setReports([]); }
  }

  function pickFile(f) {
    setMsg('');
    if (!f) return;
    const isImage = f.type && f.type.startsWith('image/');
    if (!isImage) { setMsg('শুধু ছবি দেওয়া যাবে'); return; }
    const maxBytes = isImage ? 20 * 1024 * 1024 : 50 * 1024 * 1024;
    if (f.size > maxBytes) { setMsg('ছবি সর্বোচ্চ 20MB, ভিডিও সর্বোচ্চ 50MB'); return; }
    if (preview) { try { URL.revokeObjectURL(preview); } catch (e) {} }
    setFile(f);
    try { setPreview(URL.createObjectURL(f)); } catch (e) { setPreview(''); }
  }

  function clearFile() {
    if (preview) { try { URL.revokeObjectURL(preview); } catch (e) {} }
    setFile(null); setPreview('');
  }

  async function createPost() {
    if (posting || !uid) return;
    if (!file) { setMsg('আগে ছবি বাছো'); return; }
    const isImage = file.type.startsWith('image/');
    setPosting(true); setMsg('');
    try {
      const upFile = await compressImage(file);
      const safeName = (upFile.name || 'media').replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${uid}/${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage
        .from('post-media')
        .upload(path, upFile, { contentType: upFile.type });
      if (upErr) throw new Error(upErr.message);
      const publicUrl = supabase.storage.from('post-media').getPublicUrl(path).data.publicUrl;
      const { data, error } = await supabase.rpc('create_post', {
        p_caption: caption.trim(),
        p_media_url: publicUrl,
        p_media_type: isImage ? 'image' : 'video',
      });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setCaption('');
      clearFile();
      setMsg('🎉 পোস্ট হয়েছে!'); setShowComposer(false);
      if (filter !== 'all') setFilter('all');
      else loadFeed('all');
    } catch (e) {
      setMsg('পোস্ট হয়নি: ' + (e.message || 'আবার চেষ্টা করো'));
    }
    setPosting(false);
  }

  const tabBtn = (active) => ({
    flex: '0 0 auto', padding: '11px 14px', borderRadius: 999, border: 'none', cursor: 'pointer',
    fontSize: 12.5, fontWeight: 900, whiteSpace: 'nowrap', minWidth: 0,
    background: active ? '#e7f3ff' : 'transparent',
    color: active ? '#1877f2' : '#65676b',
    boxShadow: 'none', borderBottom: active ? '3px solid #1877f2' : '3px solid transparent', borderRadius: 8,
  });

  return (
    <div style={{ textAlign: 'left', background: '#f0f2f5', minHeight: '100vh', padding: '0 0 90px', margin: '0 -16px' }}>
      {showComposer && (
      <div onClick={() => setShowComposer(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.55)', zIndex: 9998, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: '18px 18px 0 0', padding: 16, width: '100%', maxWidth: 560, boxSizing: 'border-box', maxHeight: '88vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <strong style={{ fontSize: 17, color: '#050505' }}>পোস্ট তৈরি করো</strong>
          <button onClick={() => setShowComposer(false)} style={{ width: 36, height: 36, borderRadius: '50%', border: 'none', background: '#e4e6eb', fontSize: 16, cursor: 'pointer' }}>✕</button>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <AvatarFrame src={profileAvatar} name={profileName} size={42} level={myLevel || 'Free'} verified={!!profileVerified} />
          <div style={{ flex: 1, minWidth: 0 }}>
        <textarea
          placeholder="তুমি কি ভাবছো?"
          value={caption}
          maxLength={1000}
          rows={2}
          onChange={(e) => setCaption(e.target.value)}
          style={{ width: '100%', padding: '12px 14px', borderRadius: 20, border: '1px solid #e4e6eb', fontSize: 15, background: '#f0f2f5', color: '#1f2937', boxSizing: 'border-box', resize: 'vertical', fontFamily: 'inherit' }}
        />
          </div>
        </div>
        {preview && file && (
          <div style={{ position: 'relative', marginTop: 10, borderRadius: 16, overflow: 'hidden', background: '#000' }}>
            {file.type.startsWith('video/')
              ? <video src={preview} controls muted playsInline style={{ width: '100%', maxHeight: 340, objectFit: 'cover', display: 'block' }} />
              : <img src={preview} alt="ছবি" style={{ width: '100%', maxHeight: 340, objectFit: 'cover', display: 'block' }} />}
            <button onClick={clearFile} aria-label="বাদ দাও"
              style={{ position: 'absolute', right: 10, top: 10, width: 34, height: 34, borderRadius: '50%', border: '1px solid rgba(255,255,255,.6)', background: 'rgba(0,0,0,.6)', color: '#fff', fontSize: 15, cursor: 'pointer' }}>✕</button>
          </div>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; pickFile(f); }}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button onClick={() => fileRef.current && fileRef.current.click()} disabled={posting}
            style={{ flex: 1, padding: '12px 8px', borderRadius: 14, border: '1px solid #e4e6eb', background: '#fff', color: '#050505', fontWeight: 900, fontSize: 14, cursor: 'pointer' }}>
            🖼️ ছবি
          </button>
          <button onClick={createPost} disabled={posting || !file}
            style={{ flex: 1, padding: '12px 8px', borderRadius: 14, border: 'none', background: '#1877f2', color: '#fff', fontWeight: 900, fontSize: 14.5, cursor: 'pointer', opacity: posting || !file ? 0.55 : 1 }}>
            {posting ? 'আপলোড হচ্ছে...' : '📤 পোস্ট করো'}
          </button>
        </div>
        <small style={{ display: 'block', marginTop: 9, color: '#65676b', fontWeight: 700, fontSize: 12 }}>ছবি সর্বোচ্চ 20MB</small>
        {msg && <p style={{ margin: '10px 0 0', color: '#1877f2', fontSize: 13.5, fontWeight: 800 }}>{msg}</p>}
      </div>
      </div>
      )}

      <div style={{ display: 'flex', gap: 8, background: '#fff', borderBottom: '1px solid #e4e6eb', padding: '8px 10px 0', marginBottom: 10, position: 'sticky', top: 0, zIndex: 50, boxShadow: '0 1px 4px rgba(0,0,0,.12)', overflowX: 'auto', scrollbarWidth: 'none' }}>
        <button onClick={() => setFilter('all')} style={tabBtn(filter === 'all')}>📸 For You</button>
        <button onClick={() => setFilter('trending')} style={tabBtn(filter === 'trending')}>🔥 ট্রেন্ডিং</button>
        <button onClick={() => setFilter('following')} style={tabBtn(filter === 'following')}>👥 Following</button>
        <button onClick={() => setFilter('groups')} style={tabBtn(filter === 'groups')}>👥 Groups</button>
        <button onClick={() => { setFilter('search'); setPosts([]); setSearchText(''); }} style={tabBtn(filter === 'search')}>🔍 সার্চ</button>
      </div>
      {filter === 'search' && (
        <div style={{ display: 'flex', gap: 8, background: '#fff', padding: '10px 12px', marginBottom: 10 }}>
          <input type="text" placeholder="🔍 পোস্ট বা ইউজারের নাম সার্চ করো" value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }}
            style={{ flex: 1, minWidth: 0, padding: '11px 16px', borderRadius: 999, border: 'none', background: '#f0f2f5', fontSize: 14.5, boxSizing: 'border-box' }} />
          <button onClick={doSearch} style={{ padding: '11px 20px', borderRadius: 999, border: 'none', background: '#1877f2', color: '#fff', fontWeight: 900, fontSize: 14, cursor: 'pointer' }}>সার্চ</button>
        </div>
      )}

      {(filter === 'all' || filter === 'trending' || filter === 'following') && (
        <StoryBar session={session} profileAvatar={profileAvatar} profileName={profileName} profileVerified={profileVerified} myLevel={myLevel} />
      )}
      {isAdmin && reports && reports.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <button
            onClick={() => { const next = !showReports; setShowReports(next); if (next && reports === null) loadReports(); }}
            style={{ width: '100%', padding: '12px 14px', borderRadius: 16, border: '1.5px solid #fca5a5', background: '#fef2f2', color: '#991b1b', fontWeight: 900, fontSize: 14.5, cursor: 'pointer' }}>
            🚩 রিপোর্ট করা পোস্ট {showReports ? '▲' : '▼'}
          </button>
          {showReports && (
            <div style={{ marginTop: 12 }}>
              {reports === null ? (
                <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 800, fontSize: 14 }}>লোড হচ্ছে...</p>
              ) : reports.length === 0 ? (
                <EmptyState icon="✅" title="কোনো রিপোর্ট নাই" sub="রিপোর্ট এলে এখানে দেখা যাবে।" />
              ) : reports.map((p) => (
                <PostCard key={'report-' + p.id} post={p} userRole={userRole}
                  onDeleted={(id) => { setReports((prev) => (prev || []).filter((x) => x.id !== id)); setPosts((prev) => (prev || []).filter((x) => x.id !== id)); }} />
              ))}
            </div>
          )}
        </div>
      )}

      {filter === 'groups' ? <GroupsPanel session={session} /> : posts === null ? (
        <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 900, fontSize: 15, margin: '26px 0' }}>📸 ফিড লোড হচ্ছে...</p>
      ) : loadErr ? (
        <EmptyState icon="⚠️" title="ফিড লোড হয়নি" sub="আবার চেষ্টা করো।" />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={filter === 'trending' ? '🔥' : '📸'}
          title={filter === 'following' ? 'Following ফিড খালি' : filter === 'trending' ? 'এখনো ট্রেন্ডিং পোস্ট নাই' : 'এখনো কোনো পোস্ট নাই'}
          sub={filter === 'following' ? 'কাউকে ফলো করলে তার পোস্ট এখানে আসবে।' : filter === 'trending' ? 'লাইক, কমেন্ট, শেয়ার আর রিপোস্ট বেশি পেলে পোস্ট এখানে আসবে।' : 'প্রথম পোস্টটা তুমিই করো!'}
        />
      ) : posts.map((p, i) => (
        <div key={p.feed_id || p.id}>
        <PostCard post={p} userRole={userRole}
          viewSource={filter === 'all' ? 'foryou' : filter}
          trendRank={Number(p.trend_rank || 0)}
          onRepostRemoved={(fid) => setPosts((prev) => (prev || []).filter((x) => (x.feed_id || x.id) !== fid))}
          onDeleted={(id) => setPosts((prev) => (prev || []).filter((x) => x.id !== id))} />
        {(i + 1) % 3 === 0 && <FeedAdCard />}
        </div>
      ))}
      {filter !== 'groups' && <button onClick={() => setShowComposer(true)} aria-label="নতুন পোস্ট"
        style={{ position: 'fixed', right: 18, bottom: 92, width: 60, height: 60, borderRadius: '50%', border: 'none', background: '#1877f2', color: '#fff', fontSize: 34, fontWeight: 300, lineHeight: 1, cursor: 'pointer', boxShadow: '0 8px 24px rgba(24,119,242,.55)', zIndex: 9997 }}>+</button>}
    </div>
  );
}

const COUNTRY_NAMES = { BD: 'বাংলাদেশ', IN: 'ভারত', PK: 'পাকিস্তান', SA: 'সৌদি আরব', AE: 'দুবাই (UAE)', QA: 'কাতার', KW: 'কুয়েত', OM: 'ওমান', MY: 'মালয়েশিয়া', SG: 'সিঙ্গাপুর', US: 'আমেরিকা', GB: 'যুক্তরাজ্য', CA: 'কানাডা', AU: 'অস্ট্রেলিয়া', IT: 'ইতালি', ES: 'স্পেন', DE: 'জার্মানি', FR: 'ফ্রান্স', NP: 'নেপাল', LK: 'শ্রীলঙ্কা', MM: 'মিয়ানমার', ID: 'ইন্দোনেশিয়া', PH: 'ফিলিপাইন', TH: 'থাইল্যান্ড', JP: 'জাপান', KR: 'কোরিয়া', CN: 'চীন', TR: 'তুরস্ক', EG: 'মিশর', Unknown: 'অজানা' };
function countryName(code) { return COUNTRY_NAMES[code] || code; }
function countryFlag(code) {
  if (!code || !/^[A-Z]{2}$/.test(code)) return '🌐';
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
}

function followerSplit(totalViews, followingViews) {
  const total = Math.max(0, Number(totalViews || 0));
  const followers = Math.min(total, Math.max(0, Number(followingViews || 0)));
  if (!total) return { followers: 0, nonFollowers: 0, followersPct: 0, nonFollowersPct: 0 };
  const followersPct = Math.round((followers / total) * 100);
  return { followers, nonFollowers: total - followers, followersPct, nonFollowersPct: 100 - followersPct };
}
function MyPostsGrid({ session, userRole }) {
  const [posts, setPosts] = useState(null);
  const [income, setIncome] = useState(null);
  const [mStatus, setMStatus] = useState(null);
  useEffect(() => { supabase.rpc('get_my_post_income').then(({ data }) => { if (data?.success) setIncome(data); }).catch(() => {});
    supabase.rpc('get_monetization_status').then(({ data }) => { if (data?.success) setMStatus(data); }).catch(() => {}); }, []);
  const [open, setOpen] = useState(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [viewSources, setViewSources] = useState({});
  const [viewLocations, setViewLocations] = useState(null);
  useEffect(() => {
    supabase.rpc('get_my_view_sources').then(({ data }) => {
      if (data?.success && Array.isArray(data.sources)) {
        const m = {}; data.sources.forEach((x) => { m[x.post_id] = x; }); setViewSources(m);
      }
    }).catch(() => {});
    supabase.rpc('get_my_view_locations').then(({ data }) => {
      if (data?.success && Array.isArray(data.locations)) {
        const m = {}; data.locations.forEach((x) => { (m[x.post_id] = m[x.post_id] || []).push(x); }); setViewLocations(m);
      }
    }).catch(() => {});
  }, []);
  const totalViews = Number(income?.total_views || 0);
  const milestonePct = Math.round((totalViews % 1000) / 10);
  const nextIn = 1000 - (totalViews % 1000);
  const ownPosts = (posts || []).filter((x) => !x.is_repost).slice().sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc('get_user_posts', { p_user_id: null, p_limit: 60 });
        if (alive) setPosts(!error && data?.success && Array.isArray(data.posts) ? data.posts : []);
      } catch (e) { if (alive) setPosts([]); }
    })();
    return () => { alive = false; };
  }, [session?.user?.id]);

  return (
    <div style={{ marginTop: 16, textAlign: 'left' }}>
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 26, padding: '22px 20px 20px', marginBottom: 14, color: '#fff', background: 'linear-gradient(155deg,#011a13 0%,#022c22 34%,#064e3b 68%,#0a3d2e 100%)', border: '2px solid rgba(250,204,21,.65)', boxShadow: '0 20px 44px rgba(2,44,34,.5), 0 0 34px rgba(250,204,21,.22)' }}>
        <div style={{ position: 'absolute', top: -90, right: -60, width: 230, height: 230, borderRadius: '50%', background: 'radial-gradient(circle, rgba(250,204,21,.4), transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 52, height: 52, flexShrink: 0, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 27, background: 'linear-gradient(135deg,#f59e0b,#fde68a 55%,#facc15)', boxShadow: '0 8px 20px rgba(250,204,21,.45)' }}>💰</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <small style={{ color: '#fde68a', fontWeight: 900, letterSpacing: '.14em', fontSize: 10.5, textTransform: 'uppercase' }}>SottoEarn Creator</small>
            <strong style={{ display: 'block', fontSize: 21, fontWeight: 900, lineHeight: 1.25, color: '#facc15' }}>পোস্ট মনিটাইজেশন</strong>
          </div>
          {mStatus?.status === 'approved'
            ? <span style={{ flexShrink: 0, padding: '7px 13px', borderRadius: 999, background: 'linear-gradient(135deg,#22c55e,#4ade80)', color: '#052e16', fontWeight: 900, fontSize: 12.5, boxShadow: '0 5px 16px rgba(34,197,94,.5)' }}>● ON</span>
            : mStatus?.status === 'pending'
            ? <span style={{ flexShrink: 0, padding: '7px 13px', borderRadius: 999, background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontWeight: 900, fontSize: 12.5 }}>⏳ Pending</span>
            : <span style={{ flexShrink: 0, padding: '7px 13px', borderRadius: 999, background: 'rgba(255,255,255,.16)', color: '#e5e7eb', fontWeight: 900, fontSize: 12.5 }}>○ OFF</span>}
        </div>
        <p style={{ position: 'relative', margin: '14px 0 0', color: '#d1fae5', fontSize: 13.5, fontWeight: 700, lineHeight: 1.55 }}>{mStatus?.status === 'approved' ? 'তোমার সব পোস্টে Monetization ON আছে। কোনো সমস্যা নেই, কোনো ইস্যু নেই। ✅' : mStatus?.status === 'pending' ? '⏳ Monetization apply করা আছে, Admin approval এর অপেক্ষা করো।' : '○ Monetization এখনো ON হয়নি। Monetization পেজে গিয়ে Apply করো।'}</p>
        <button onClick={() => setShowAnalytics(true)} style={{ position: 'relative', display: 'block', width: '100%', marginTop: 16, padding: '16px 18px', borderRadius: 18, textAlign: 'center', background: 'linear-gradient(135deg, rgba(250,204,21,.22), rgba(255,255,255,.06))', border: '1px solid rgba(253,230,138,.55)', color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
          <small style={{ color: '#fde68a', fontWeight: 900, fontSize: 12.5, letterSpacing: '.08em' }}>পোস্ট থেকে মোট আয়</small>
          <span style={{ display: 'block', fontSize: 40, fontWeight: 1000, lineHeight: 1.15, textShadow: '0 3px 14px rgba(250,204,21,.45)' }}>{toBnNum(income?.coins_earned || 0)} <span style={{ fontSize: 18, color: '#fde68a', fontWeight: 900 }}>কয়েন</span></span>
        </button>
        <div style={{ position: 'relative', marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800, color: '#fef3c7' }}><span>পরের ভিউ মাইলফলক</span><span>{toBnNum(milestonePct)}%</span></div>
          <div style={{ height: 11, borderRadius: 999, background: 'rgba(255,255,255,.16)', overflow: 'hidden', marginTop: 8 }}>
            <div style={{ height: '100%', width: milestonePct + '%', borderRadius: 999, background: 'linear-gradient(90deg,#f59e0b,#fde68a,#facc15)', boxShadow: '0 0 14px rgba(250,204,21,.8)' }} />
          </div>
          <small style={{ display: 'block', marginTop: 7, color: '#a7f3d0', fontSize: 12.5, fontWeight: 700 }}>আর {toBnNum(nextIn)} ভিউ হলেই পরের মাইলফলক পূর্ণ হবে 🎯</small>
        </div>
        <div style={{ position: 'relative', display: 'flex', gap: 10, marginTop: 16 }}>
          <button onClick={() => setShowAnalytics(true)} style={{ flex: 1, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(253,230,138,.35)', borderRadius: 16, padding: '13px 4px', textAlign: 'center', color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
            <span style={{ fontSize: 19 }}>👁️</span>
            <strong style={{ display: 'block', fontSize: 19, fontWeight: 1000, marginTop: 3 }}>{toBnNum(totalViews)}</strong>
            <small style={{ color: '#a7f3d0', fontSize: 12, fontWeight: 800 }}>মোট ভিউ ›</small>
          </button>
          <button onClick={() => setShowAnalytics(true)} style={{ flex: 1, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(253,230,138,.35)', borderRadius: 16, padding: '13px 4px', textAlign: 'center', color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
            <span style={{ fontSize: 19 }}>📸</span>
            <strong style={{ display: 'block', fontSize: 19, fontWeight: 1000, marginTop: 3 }}>{toBnNum(income?.posts || 0)}</strong>
            <small style={{ color: '#a7f3d0', fontSize: 12, fontWeight: 800 }}>মোট পোস্ট ›</small>
          </button>
          <div style={{ flex: 1, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(253,230,138,.35)', borderRadius: 16, padding: '13px 4px', textAlign: 'center' }}>
            <span style={{ fontSize: 19 }}>✅</span>
            <strong style={{ display: 'block', fontSize: 19, fontWeight: 1000, marginTop: 3 }}>{mStatus?.status === 'approved' ? 'চালু' : mStatus?.status === 'pending' ? 'Pending' : 'OFF'}</strong>
            <small style={{ color: '#a7f3d0', fontSize: 12, fontWeight: 800 }}>স্ট্যাটাস</small>
          </div>
        </div>
        <button onClick={() => setShowAnalytics(true)} style={{ position: 'relative', display: 'block', width: '100%', marginTop: 18, padding: 15, border: 'none', borderRadius: 999, cursor: 'pointer', background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 16.5, fontWeight: 1000, fontFamily: 'inherit', boxShadow: '0 10px 26px rgba(245,158,11,.5)' }}>📊 অ্যানালিটিক্স দেখো</button>
      </div>
      <h3 style={{ color: '#065f46', fontSize: 17, fontWeight: 900, margin: '0 0 10px' }}>
        📸 আমার পোস্ট ও রিপোস্ট{posts && posts.length > 0 ? ` (${toBnNum(posts.length)})` : ''}
      </h3>
      {posts === null ? (
        <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 800, fontSize: 14, margin: '18px 0' }}>পোস্ট লোড হচ্ছে...</p>
      ) : posts.length === 0 ? (
        <EmptyState icon="📸" title="এখনো কোনো পোস্ট করোনি" sub="ফিডে গিয়ে ছবি বা ভিডিও পোস্ট করো।" />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5, borderRadius: 18, overflow: 'hidden' }}>
          {posts.map((p) => (
            <button key={p.feed_id || p.id} onClick={() => setOpen(p)}
              style={{ position: 'relative', padding: 0, border: 'none', cursor: 'pointer', background: '#04231a', aspectRatio: '1 / 1', overflow: 'hidden', display: 'block' }}>
              {p.media_type === 'video'
                ? <video src={p.media_url} muted playsInline preload="metadata" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', pointerEvents: 'none' }} />
                : <img src={p.media_url} alt={p.caption || 'ছবি'} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
              {p.media_type === 'video' && (
                <span style={{ position: 'absolute', right: 6, top: 6, fontSize: 15, textShadow: '0 1px 5px rgba(0,0,0,.8)' }}>🎬</span>
              )}
              {p.is_repost && (
                <span style={{ position: 'absolute', left: 6, top: 6, background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', fontSize: 10.5, fontWeight: 900, borderRadius: 999, padding: '2px 8px', boxShadow: '0 4px 12px rgba(0,0,0,.45)' }}>🔁 রিপোস্ট</span>
              )}
              <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '14px 7px 5px', background: 'linear-gradient(transparent, rgba(0,0,0,.72))', color: '#fff', fontSize: 11.5, fontWeight: 900, textAlign: 'left' }}>
                ❤️ {toBnNum(p.like_count || 0)} · 💬 {toBnNum(p.comment_count || 0)} · 🔁 {toBnNum(p.repost_count || 0)}
              </span>
            </button>
          ))}
        </div>
      )}

      {open && (
        <div onClick={() => setOpen(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.78)', zIndex: 9998, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 14, boxSizing: 'border-box', overflowY: 'auto' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 480 }}>
            <button onClick={() => setOpen(null)} aria-label="বন্ধ করো"
              style={{ display: 'block', marginLeft: 'auto', marginBottom: 8, width: 38, height: 38, borderRadius: '50%', border: '1px solid rgba(255,255,255,.6)', background: 'rgba(0,0,0,.55)', color: '#fff', fontSize: 16, cursor: 'pointer' }}>✕</button>
            <PostCard post={open} userRole={userRole}
              onRepostRemoved={(fid) => { setPosts((prev) => (prev || []).filter((x) => (x.feed_id || x.id) !== fid)); setOpen(null); }}
              onDeleted={(id) => { setPosts((prev) => (prev || []).filter((x) => x.id !== id)); setOpen(null); }} />
          </div>
        </div>
      )}
      {showAnalytics && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'linear-gradient(180deg,#022c22,#064e3b 40%,#eef4f1 40.2%)', overflowY: 'auto', boxSizing: 'border-box' }}>
          <div style={{ maxWidth: 560, margin: '0 auto', padding: '18px 14px 30px', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#fff' }}>
              <button onClick={() => setShowAnalytics(false)} aria-label="বন্ধ করো" style={{ width: 40, height: 40, flexShrink: 0, borderRadius: '50%', border: '1px solid rgba(250,204,21,.6)', background: 'rgba(255,255,255,.1)', color: '#fff', fontSize: 16, cursor: 'pointer' }}>←</button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ fontSize: 20, fontWeight: 1000, display: 'block', color: '#facc15' }}>📊 পোস্ট অ্যানালিটিক্স</strong>
                <small style={{ color: '#a7f3d0', fontWeight: 800 }}>মোট {toBnNum(totalViews)} ভিউ · {toBnNum(income?.posts || 0)} পোস্ট · {toBnNum(income?.coins_earned || 0)} কয়েন আয়</small>
              </div>
            </div>
            <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {posts === null ? (
                <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 800 }}>লোড হচ্ছে...</p>
              ) : ownPosts.length === 0 ? (
                <EmptyState icon="📸" title="এখনো কোনো পোস্ট নাই" sub="পোস্ট করলে প্রতিটা পোস্টের ভিউ আর details এখানে দেখা যাবে।" />
              ) : ownPosts.map((post) => {
                const src = viewSources[post.id] || {};
                const split = followerSplit(post.view_count, src.following);
                const locs = viewLocations ? (viewLocations[post.id] || []) : null;
                const topLocs = locs ? locs.slice(0, 3) : [];
                const otherViews = locs ? locs.slice(3).reduce((a, x) => a + Number(x.views || 0), 0) : 0;
                return (
                <div key={post.id} style={{ background: '#fff', border: '1.5px solid rgba(250,204,21,.55)', borderRadius: 20, padding: 12, boxShadow: '0 8px 24px rgba(2,44,34,.14)' }}>
                  <div style={{ display: 'flex', gap: 12 }}>
                    {post.media_type === 'video'
                      ? <video src={post.media_url} muted playsInline preload="metadata" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 14, flexShrink: 0, background: '#04231a', pointerEvents: 'none' }} />
                      : <img src={post.media_url} alt="" loading="lazy" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 14, flexShrink: 0, background: '#ecfdf5' }} />}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ color: '#064e3b', fontSize: 14.5, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{post.media_type === 'video' ? '🎬 ' : ''}{post.caption || 'ক্যাপশন নাই'}</strong>
                      <small style={{ color: '#6b7280', fontWeight: 700 }}>{feedTimeLabel(post.created_at)}</small>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', marginTop: 7, fontSize: 13, fontWeight: 800, color: '#374151' }}>
                        <span>👁️ {toBnNum(post.view_count || 0)} ভিউ</span>
                        <span>❤️ {toBnNum(post.like_count || 0)}</span>
                        <span>💬 {toBnNum(post.comment_count || 0)}</span>
                        <span>🔁 {toBnNum(post.repost_count || 0)}</span>
                        <span style={{ color: '#b45309' }}>💰 {toBnNum(((post.view_count || 0) / 100).toFixed(2))} কয়েন</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 10, background: 'linear-gradient(135deg,#064e3b,#065f46)', borderRadius: 12, padding: '9px 12px', fontSize: 13.5, fontWeight: 900, color: '#fff', display: 'flex', flexWrap: 'wrap', gap: '3px 14px' }}>
                    <span>👥 ফলোয়ার {toBnNum(split.followersPct)}%</span>
                    <span style={{ color: '#fde68a' }}>🌍 নন-ফলোয়ার {toBnNum(split.nonFollowersPct)}%</span>
                  </div>
                  <div style={{ marginTop: 8, background: '#ecfdf5', borderRadius: 12, padding: '8px 10px', fontSize: 12.5, fontWeight: 700, color: '#065f46', display: 'flex', flexWrap: 'wrap', gap: '3px 12px' }}>
                    <span>ভিউ কোথা থেকে:</span>
                    <span>📸 For You ফিড {toBnNum(src.foryou || 0)}</span>
                    <span>🔥 ট্রেন্ডিং {toBnNum(src.trending || 0)}</span>
                    <span>👥 ফলোয়িং ফিড {toBnNum(src.following || 0)}</span>
                    <span>🔍 সার্চ {toBnNum(src.search || 0)}</span>
                    <span>👤 প্রোফাইল {toBnNum(src.profile || 0)}</span>
                  </div>
                  {locs && locs.length > 0 && (
                    <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                      <span style={{ fontSize: 12.5, fontWeight: 800, color: '#065f46' }}>🌍 লোকেশন:</span>
                      {topLocs.map((l) => (
                        <span key={l.country} style={{ background: 'linear-gradient(135deg,#064e3b,#065f46)', color: '#fef3c7', fontSize: 12, fontWeight: 800, borderRadius: 999, padding: '4px 10px' }}>{countryFlag(l.country)} {countryName(l.country)} · {toBnNum(l.views)}</span>
                      ))}
                      {otherViews > 0 && <span style={{ background: '#f0f2f5', color: '#374151', fontSize: 12, fontWeight: 800, borderRadius: 999, padding: '4px 10px' }}>অন্যান্য · {toBnNum(otherViews)}</span>}
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}



function viewGraphPoints(detail, sources) {
  const s = sources?.[detail.id] || {};
  const vals = [0, s.foryou || 0, (s.foryou || 0) + (s.trending || 0), (s.foryou || 0) + (s.trending || 0) + (s.following || 0), detail.view_count || 0];
  const max = Math.max(1, ...vals);
  return vals.map((v, i) => [i * 80, 108 - (v / max) * 88]);
}
function viewGraphLine(detail, sources) {
  const pts = viewGraphPoints(detail, sources);
  return 'M' + pts.map((pt) => pt[0] + ',' + pt[1].toFixed(1)).join(' L');
}
function viewGraphPath(detail, sources) {
  return viewGraphLine(detail, sources) + ' L320,120 L0,120 Z';
}

function MonetizationPage() {
  const [income, setIncome] = useState(null);
  const [mStatus, setMStatus] = useState(null);
  const [sources, setSources] = useState({});
  const [detail, setDetail] = useState(null);
  const [earnDetail, setEarnDetail] = useState(null);
  const [applyMsg, setApplyMsg] = useState('');
  const [applying, setApplying] = useState(false);
  function loadMStatus() { supabase.rpc('get_monetization_status').then(({ data }) => { if (data?.success) setMStatus(data); }).catch(() => {}); }
  useEffect(() => { loadMStatus();
    supabase.rpc('get_my_view_sources').then(({ data }) => {
      if (data?.success && Array.isArray(data.sources)) {
        const m = {}; data.sources.forEach((s) => { m[s.post_id] = s; }); setSources(m);
      }
    }).catch(() => {});
  }, []);
  async function applyMonetization() {
    if (applying) return;
    setApplying(true); setApplyMsg('');
    try {
      const { data, error } = await supabase.rpc('apply_monetization');
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setApplyMsg('✅ ' + (data.message || 'Apply hoise!'));
      loadMStatus();
    } catch (e) { setApplyMsg('⚠️ ' + (e.message || 'Apply hoy nai')); }
    setApplying(false);
  }
  const [posts, setPosts] = useState(null);
  useEffect(() => {
    supabase.rpc('get_my_post_income').then(({ data }) => { if (data?.success) setIncome(data); }).catch(() => {});
    supabase.rpc('get_user_posts', { p_user_id: null, p_limit: 60 }).then(({ data }) => {
      setPosts(data?.success && Array.isArray(data.posts) ? data.posts.filter((x) => !x.is_repost) : []);
    }).catch(() => setPosts([]));
  }, []);
  const totalViews = Number(income?.total_views || 0);
  const coins = Number(income?.coins_earned || 0);
  const nextIn = 1000 - (totalViews % 1000);
  return (
    <div style={{ marginTop: 14, textAlign: 'left' }}>
      <div style={{ background: '#fff', border: '1px solid #e4e6eb', border: '1.5px solid rgba(250,204,21,.6)', borderRadius: 16, padding: 18, color: '#050505', boxShadow: '0 1px 4px rgba(0,0,0,.12)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <strong style={{ fontSize: 18, color: '#050505' }}>💰 Monetization</strong>
          {mStatus?.status === 'approved'
            ? <span style={{ background: '#22c55e', color: '#052e16', fontWeight: 900, fontSize: 12.5, borderRadius: 999, padding: '5px 12px' }}>● ON · চালু আছে</span>
            : mStatus?.status === 'pending'
            ? <span style={{ background: '#facc15', color: '#451a03', fontWeight: 900, fontSize: 12.5, borderRadius: 999, padding: '5px 12px' }}>⏳ Pending · Admin approval</span>
            : <span style={{ background: '#e4e6eb', color: '#374151', fontWeight: 900, fontSize: 12.5, borderRadius: 999, padding: '5px 12px' }}>○ OFF · Apply করো</span>}
        </div>
        <p style={{ margin: '8px 0 0', color: '#65676b', fontSize: 13.5, fontWeight: 600, lineHeight: 1.6 }}>
          {mStatus?.status === 'approved' ? 'তোমার সব পোস্টে Monetization ON আছে। কোনো সমস্যা নেই, কোনো ইস্যু নেই। ✅' : mStatus?.status === 'pending' ? '⏳ Apply করা আছে, Admin approval এর অপেক্ষা করো।' : '○ এখনো apply করোনি। নিচের criteria পূরণ করে Apply করো।'}
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <div style={{ flex: 1, background: '#f0f2f5', borderRadius: 14, padding: '12px 6px', textAlign: 'center' }}>
            <strong style={{ fontSize: 20, display: 'block' }}>{toBnNum(totalViews)}</strong><small>মোট ভিউ</small>
          </div>
          <div style={{ flex: 1, background: '#f0f2f5', borderRadius: 14, padding: '12px 6px', textAlign: 'center' }}>
            <strong style={{ fontSize: 20, display: 'block' }}>{toBnNum(coins)}</strong><small>আয় কয়েন</small>
          </div>
          <div style={{ flex: 1, background: '#f0f2f5', borderRadius: 14, padding: '12px 6px', textAlign: 'center' }}>
            <strong style={{ fontSize: 20, display: 'block' }}>{toBnNum(income?.posts || 0)}</strong><small>মোট পোস্ট</small>
          </div>
        </div>
      </div>

      {mStatus && mStatus.status !== 'approved' && (
        <div style={{ background: '#fff', border: '1px solid #d1fae5', borderRadius: 16, padding: 16, marginTop: 14, boxShadow: '0 6px 18px rgba(4,35,26,.08)' }}>
          <strong style={{ color: '#064e3b', fontSize: 16 }}>✅ মনিটাইজেশনের শর্ত</strong>
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, fontWeight: 700, color: '#374151' }}>
            <span>{mStatus.has_name ? '✅' : '❌'} Username / নাম দেওয়া আছে</span>
            <span>{mStatus.has_email ? '✅' : '❌'} Email add করা আছে</span>
            <span>{mStatus.has_phone ? '✅' : '❌'} Phone number add করা আছে</span>
            <span>{mStatus.has_picture ? '✅' : '❌'} Profile picture add করা আছে</span>
            <span>{mStatus.has_dob ? '✅' : '❌'} Date of Birth add করা আছে</span>
            <span>{mStatus.age_ok ? '✅' : '❌'} Account এর বয়স কমপক্ষে ৭ দিন (এখন {toBnNum(mStatus.account_days || 0)} দিন)</span>
            <span>{mStatus.followers_ok ? '✅' : '❌'} কমপক্ষে ১০ জন Follower (এখন {toBnNum(mStatus.followers || 0)} জন)</span>
            <span>{mStatus.posts_ok ? '✅' : '❌'} কমপক্ষে ৫টা Post (এখন {toBnNum(mStatus.posts_count || 0)}টা)</span>
          </div>
          <p style={{ margin: '10px 0 0', color: '#6b7280', fontSize: 12.5, fontWeight: 700 }}>কিছু বাকি থাকলে Profile এ গিয়ে Edit করে পূরণ করো।</p>
          {mStatus.status === 'pending' ? (
            <p style={{ margin: '12px 0 0', background: '#fef3c7', color: '#92400e', fontWeight: 900, borderRadius: 12, padding: '12px', textAlign: 'center' }}>⏳ Apply করা আছে, Admin approval এর অপেক্ষা করো</p>
          ) : (
            <button onClick={applyMonetization} disabled={applying || !(mStatus.has_name && mStatus.has_email && mStatus.has_phone && mStatus.has_picture && mStatus.has_dob && mStatus.age_ok && mStatus.followers_ok && mStatus.posts_ok)}
              style={{ width: '100%', marginTop: 12, padding: '14px', borderRadius: 14, border: 'none', background: '#1877f2', color: '#fff', fontWeight: 900, fontSize: 15, cursor: 'pointer', opacity: (mStatus.has_name && mStatus.has_email && mStatus.has_phone && mStatus.has_picture && mStatus.has_dob && mStatus.age_ok && mStatus.followers_ok && mStatus.posts_ok) ? 1 : 0.45 }}>
              {applying ? '⏳ Apply হচ্ছে...' : '💰 Apply Monetization'}
            </button>
          )}
          {applyMsg && <p style={{ margin: '10px 0 0', color: '#065f46', fontWeight: 800, fontSize: 13.5 }}>{applyMsg}</p>}
        </div>
      )}

      <h3 style={{ color: '#065f46', fontSize: 17, fontWeight: 900, margin: '18px 0 10px' }}>📊 পোস্ট অ্যানালিটিক্স</h3>
      {posts === null ? (
        <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 800 }}>লোড হচ্ছে...</p>
      ) : posts.length === 0 ? (
        <EmptyState icon="📸" title="এখনো কোনো পোস্ট নাই" sub="For You পেজে গিয়ে ছবি পোস্ট করো, ভিউ এলেই এখানে দেখা যাবে।" />
      ) : posts.map((post) => (
        <div key={post.id} onClick={() => setDetail(post)} style={{ display: 'flex', gap: 12, background: '#fff', border: '1px solid #e4e6eb', borderRadius: 16, padding: 10, marginBottom: 10, boxShadow: '0 1px 4px rgba(0,0,0,.1)', cursor: 'pointer' }}>
          <img src={post.media_url} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 12, flexShrink: 0, background: '#ecfdf5' }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ color: '#064e3b', fontSize: 14, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{post.caption || 'ক্যাপশন নাই'}</strong>
            <small style={{ color: '#6b7280', fontWeight: 700 }}>{feedTimeLabel(post.created_at)}</small>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', marginTop: 7, fontSize: 13, fontWeight: 800, color: '#374151' }}>
              <span>👁️ {toBnNum(post.view_count || 0)} ভিউ</span>
              <span>👍 {toBnNum(post.like_count || 0)}</span>
              <span>💬 {toBnNum(post.comment_count || 0)}</span>
              <span>↗️ {toBnNum(post.share_count || 0)}</span>
              <span>🔁 {toBnNum(post.repost_count || 0)}</span>
              <span style={{ color: '#1877f2' }}>💰 {toBnNum(((post.view_count || 0) / 100).toFixed(2))} কয়েন</span>
            </div>
            <div style={{ marginTop: 8, background: 'linear-gradient(135deg,#064e3b,#065f46)', borderRadius: 10, padding: '8px 10px', fontSize: 13, fontWeight: 900, color: '#fff', display: 'flex', flexWrap: 'wrap', gap: '3px 14px' }}>
              <span>👥 ফলোয়ার {toBnNum(followerSplit(post.view_count, sources[post.id]?.following).followersPct)}%</span>
              <span style={{ color: '#fde68a' }}>🌍 নন-ফলোয়ার {toBnNum(followerSplit(post.view_count, sources[post.id]?.following).nonFollowersPct)}%</span>
            </div>
            <div style={{ marginTop: 8, background: '#f0f2f5', borderRadius: 10, padding: '8px 10px', fontSize: 12.5, fontWeight: 700, color: '#65676b', display: 'flex', flexWrap: 'wrap', gap: '3px 12px' }}>
              <span>ভিউ কোথা থেকে:</span>
              <span>📸 For You ফিড {toBnNum(sources[post.id]?.foryou || 0)}</span>
              <span>🔥 ট্রেন্ডিং {toBnNum(sources[post.id]?.trending || 0)}</span>
              <span>👥 ফলোয়িং ফিড {toBnNum(sources[post.id]?.following || 0)}</span>
              <span>🔍 সার্চ {toBnNum(sources[post.id]?.search || 0)}</span>
              <span>👤 প্রোফাইল {toBnNum(sources[post.id]?.profile || 0)}</span>
            </div>
            <div style={{ height: 6, background: '#ecfdf5', borderRadius: 999, marginTop: 8, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: Math.min(100, ((post.view_count || 0) % 1000) / 10) + '%', background: 'linear-gradient(90deg,#059669,#f59e0b)', borderRadius: 999 }} />
            </div>
          </div>
        </div>
      ))}
      {detail && (
        <div onClick={() => setDetail(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 9998, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#f9f9f9', borderRadius: '20px 20px 0 0', width: '100%', maxWidth: 560, maxHeight: '94vh', overflowY: 'auto', boxSizing: 'border-box' }}>
            <div style={{ background: '#0f0f0f', color: '#fff', padding: '16px 18px', borderRadius: '20px 20px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <strong style={{ fontSize: 19, display: 'block' }}>পোস্ট অ্যানালিটিক্স</strong>
                <small style={{ color: '#aaa', fontWeight: 700 }}>▶️ SottoEarn Studio</small>
              </div>
              <button onClick={() => setDetail(null)} style={{ width: 36, height: 36, borderRadius: '50%', border: '1px solid #333', background: '#1f1f1f', color: '#fff', fontSize: 15, cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ padding: 14 }}>
              <div style={{ display: 'flex', gap: 12, background: '#fff', borderRadius: 16, padding: 12, boxShadow: '0 1px 6px rgba(0,0,0,.08)', alignItems: 'center' }}>
                <img src={detail.media_url} alt="" style={{ width: 104, height: 64, objectFit: 'cover', borderRadius: 10, flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <strong style={{ color: '#0f0f0f', fontSize: 15, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{detail.caption || 'ক্যাপশন নাই'}</strong>
                  <small style={{ color: '#606060', fontWeight: 700 }}>{feedTimeLabel(detail.created_at)} · 👁️ {toBnNum(detail.view_count || 0)} views</small>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                {[
                  ['👁️', 'Impressions', detail.view_count || 0, '#fee2e2'],
                  ['❤️', 'Engagement', (detail.like_count || 0) + (detail.comment_count || 0) + (detail.share_count || 0) + (detail.repost_count || 0), '#ffe4e6'],
                  ['💰', 'Earnings', ((detail.view_count || 0) / 100).toFixed(2), '#fef3c7'],
                ].map(([icon, label, val, bg]) => (
                  <div key={label} onClick={() => label === 'Earnings' && setEarnDetail(detail)} style={{ flex: 1, background: '#fff', borderRadius: 16, padding: '14px 6px', textAlign: 'center', boxShadow: '0 1px 6px rgba(0,0,0,.08)', cursor: label === 'Earnings' ? 'pointer' : 'default' }}>
                    <span style={{ display: 'inline-flex', width: 42, height: 42, borderRadius: '50%', background: bg, alignItems: 'center', justifyContent: 'center', fontSize: 19 }}>{icon}</span>
                    <small style={{ display: 'block', marginTop: 7, color: '#606060', fontWeight: 800, fontSize: 12 }}>{label}</small>
                    <strong style={{ fontSize: 21, color: '#0f0f0f' }}>{toBnNum(val)}{label === 'Earnings' ? <small style={{ fontSize: 12, color: '#606060' }}> coins</small> : ''}</strong>
                  </div>
                ))}
              </div>

              <div style={{ background: '#fff', borderRadius: 16, padding: 16, marginTop: 12, boxShadow: '0 1px 6px rgba(0,0,0,.08)' }}>
                <strong style={{ color: '#0f0f0f', fontSize: 16 }}>এনগেজমেন্ট বিবরণ</strong>
                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {[
                    ['👍', 'Likes', detail.like_count || 0, '#fee2e2'],
                    ['💬', 'Comments', detail.comment_count || 0, '#dbeafe'],
                    ['↗️', 'Shares', detail.share_count || 0, '#dcfce7'],
                  ].map(([icon, label, val, bg]) => (
                    <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ display: 'inline-flex', width: 40, height: 40, borderRadius: '50%', background: bg, alignItems: 'center', justifyContent: 'center', fontSize: 17, flexShrink: 0 }}>{icon}</span>
                      <span style={{ flex: 1, fontWeight: 800, color: '#0f0f0f', fontSize: 15 }}>{label}</span>
                      <strong style={{ fontSize: 17, color: '#0f0f0f' }}>{toBnNum(val)}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background: '#fff', borderRadius: 16, padding: 16, marginTop: 12, marginBottom: 8, boxShadow: '0 1px 6px rgba(0,0,0,.08)' }}>
                <strong style={{ color: '#0f0f0f', fontSize: 16 }}>পারফরম্যান্স</strong>
                <small style={{ display: 'block', color: '#606060', fontWeight: 700, marginTop: 2 }}>সময়ের সাথে ভিউ</small>
                <strong style={{ display: 'block', fontSize: 24, color: '#0f0f0f', marginTop: 10 }}>{toBnNum(detail.view_count || 0)} <small style={{ fontSize: 13, color: '#606060' }}>views</small></strong>
                <svg viewBox="0 0 320 120" style={{ width: '100%', height: 130, marginTop: 8, display: 'block' }}>
                  <defs>
                    <linearGradient id="ytFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ff0000" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#ff0000" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {[30, 60, 90].map((y) => <line key={y} x1="0" y1={y} x2="320" y2={y} stroke="#e5e5e5" strokeWidth="1" />)}
                  <path d={viewGraphPath(detail, sources)} fill="url(#ytFill)" />
                  <path d={viewGraphLine(detail, sources)} fill="none" stroke="#ff0000" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
                <div style={{ marginTop: 10, background: 'linear-gradient(135deg,#064e3b,#065f46)', borderRadius: 12, padding: '9px 12px', fontSize: 13.5, fontWeight: 900, color: '#fff', display: 'flex', flexWrap: 'wrap', gap: '3px 14px' }}>
                  <span>👥 ফলোয়ার {toBnNum(followerSplit(detail.view_count, sources[detail.id]?.following).followersPct)}%</span>
                  <span style={{ color: '#fde68a' }}>🌍 নন-ফলোয়ার {toBnNum(followerSplit(detail.view_count, sources[detail.id]?.following).nonFollowersPct)}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '3px 10px', color: '#909090', fontSize: 11.5, fontWeight: 700, marginTop: 8 }}>
                  <span>For You ফিড {toBnNum(sources[detail.id]?.foryou || 0)}</span>
                  <span>ট্রেন্ডিং {toBnNum(sources[detail.id]?.trending || 0)}</span>
                  <span>ফলোয়িং ফিড {toBnNum(sources[detail.id]?.following || 0)}</span>
                  <span>সার্চ {toBnNum(sources[detail.id]?.search || 0)}</span>
                  <span>প্রোফাইল {toBnNum(sources[detail.id]?.profile || 0)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}


      {earnDetail && (
        <div onClick={() => setEarnDetail(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.65)', zIndex: 9999, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#f9f9f9', borderRadius: '20px 20px 0 0', width: '100%', maxWidth: 560, maxHeight: '92vh', overflowY: 'auto', boxSizing: 'border-box' }}>
            <div style={{ background: '#0f0f0f', color: '#fff', padding: '16px 18px', borderRadius: '20px 20px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div><strong style={{ fontSize: 19, display: 'block' }}>আয়</strong><small style={{ color: '#aaa', fontWeight: 700 }}>▶️ SottoEarn Studio</small></div>
              <button onClick={() => setEarnDetail(null)} style={{ width: 36, height: 36, borderRadius: '50%', border: '1px solid #333', background: '#1f1f1f', color: '#fff', fontSize: 15, cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ padding: 14 }}>
              <div style={{ background: 'linear-gradient(135deg,#fef3c7,#fde68a)', borderRadius: 16, padding: 18, textAlign: 'center', boxShadow: '0 1px 6px rgba(0,0,0,.08)' }}>
                <small style={{ fontWeight: 800, color: '#92400e' }}>💰 মোট আয়</small>
                <strong style={{ display: 'block', fontSize: 34, color: '#78350f', marginTop: 4 }}>{toBnNum(((earnDetail.view_count || 0) / 100).toFixed(2))} <small style={{ fontSize: 15 }}>coins</small></strong>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <div style={{ flex: 1, background: '#fff', borderRadius: 16, padding: '16px 8px', textAlign: 'center', boxShadow: '0 1px 6px rgba(0,0,0,.08)' }}>
                  <small style={{ fontWeight: 800, color: '#606060', display: 'block' }}>📊 RPM</small>
                  <strong style={{ fontSize: 24, color: '#0f0f0f' }}>{earnDetail.view_count ? toBnNum('10.00') : '০.০০'}</strong>
                  <small style={{ display: 'block', color: '#909090', fontWeight: 700 }}>coins / 1000 views</small>
                </div>
                <div style={{ flex: 1, background: '#fff', borderRadius: 16, padding: '16px 8px', textAlign: 'center', boxShadow: '0 1px 6px rgba(0,0,0,.08)' }}>
                  <small style={{ fontWeight: 800, color: '#606060', display: 'block' }}>📈 CPM</small>
                  <strong style={{ fontSize: 24, color: '#0f0f0f' }}>{earnDetail.view_count ? toBnNum('10.00') : '০.০০'}</strong>
                  <small style={{ display: 'block', color: '#909090', fontWeight: 700 }}>coins / 1000 impressions</small>
                </div>
              </div>
              <div style={{ background: '#fff', borderRadius: 16, padding: 16, marginTop: 12, marginBottom: 8, boxShadow: '0 1px 6px rgba(0,0,0,.08)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: '#0f0f0f' }}><span>👁️ Impressions</span><span>{toBnNum(earnDetail.view_count || 0)}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: '#0f0f0f', marginTop: 12 }}><span>❤️ Engagement</span><span>{toBnNum((earnDetail.like_count || 0) + (earnDetail.comment_count || 0) + (earnDetail.share_count || 0) + (earnDetail.repost_count || 0))}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}


const DARK_CSS = `
html[data-se-theme="dark"] body { background:#04120c !important; }
html[data-se-theme="dark"] .earn-app { background:linear-gradient(180deg,#04120c,#071a12) !important; color:#ecfdf5 !important; }
html[data-se-theme="dark"] .earn-header { background:linear-gradient(90deg,#022c22,#064e3b) !important; color:#fff !important; }
html[data-se-theme="dark"] .side-menu { background:linear-gradient(180deg,#022c22,#04120c) !important; color:#ecfdf5 !important; }
html[data-se-theme="dark"] .page-card, html[data-se-theme="dark"] .profile-form, html[data-se-theme="dark"] .withdraw-form,
html[data-se-theme="dark"] .task-item, html[data-se-theme="dark"] .wd-item, html[data-se-theme="dark"] .notif-item,
html[data-se-theme="dark"] .admin-item, html[data-se-theme="dark"] .coming-soon, html[data-se-theme="dark"] .referral-box,
html[data-se-theme="dark"] .my-orders, html[data-se-theme="dark"] .service-card, html[data-se-theme="dark"] .earning-stats > div,
html[data-se-theme="dark"] .feature-card { background:linear-gradient(160deg,#0a2e22,#06231a) !important; color:#ecfdf5 !important; border-color:rgba(250,204,21,.35) !important; box-shadow:0 10px 26px rgba(0,0,0,.45) !important; }
html[data-se-theme="dark"] .feature-card strong, html[data-se-theme="dark"] .section-heading h3,
html[data-se-theme="dark"] .page-card h2, html[data-se-theme="dark"] .profile-view-name { color:#fde68a !important; }
html[data-se-theme="dark"] .page-card p, html[data-se-theme="dark"] .profile-view-phone,
html[data-se-theme="dark"] .section-heading span { color:#a7f3d0 !important; }
html[data-se-theme="dark"] input, html[data-se-theme="dark"] textarea, html[data-se-theme="dark"] select {
  background:#0a2e22 !important; color:#ecfdf5 !important; border-color:rgba(110,231,183,.45) !important; }
html[data-se-theme="dark"] .bottom-nav, html[data-se-theme="dark"] .earn-footer { background:#022c22 !important; color:#d1fae5 !important; }
`;

const menuItems = [
  { icon: '🏠', title: 'হোম', page: 'Home' },
  { icon: '📸', title: 'For You', page: 'Feed' },
  { icon: '💰', title: 'Monetization', page: 'Monetization' },
  { icon: '📋', title: 'টাস্ক', page: 'Tasks' },
  { icon: '🛍️', title: 'সার্ভিস কিনুন', page: 'Services' },
  { icon: '🛒', title: 'কেনাকাটা', page: 'Shopping' },
  { icon: '🎮', title: 'গেমস', page: 'Games' },
  { icon: '🎡', title: 'স্পিন ও জিতুন', page: 'Spin' },
  { icon: '🎁', title: 'দৈনিক বোনাস', page: 'Bonus' },
  { icon: '👥', title: 'রেফার ও আয় করুন', page: 'Referral' },{ icon: '🏆', title: 'টপ আর্নার', page: 'Top' },{ icon: '🎁', title: 'টপ গিফটার', page: 'TopGifters' },
  { icon: '📊', title: 'সাপ্তাহিক লিডারবোর্ড', page: 'Leaderboard' },{ icon: '🛡️', title: 'অ্যাডমিন', page: 'Admin' },
  { icon: '💳', title: 'ওয়ালেট', page: 'Wallet' },
  { icon: '👤', title: 'প্রোফাইল', page: 'Profile' },
  { icon: '🎵', title: 'Music', page: 'Music' },
  { icon: '🎙️', title: 'Voice Room', page: 'VoiceRoom' },
  { icon: '📺', title: 'Live', page: 'Live' },
  { icon: '💬', title: 'লাইভ সাপোর্ট', page: 'Support' },
  { icon: '⚙️', title: 'সেটিংস', page: 'Settings' },
  { icon: '❓', title: 'সাহায্য ও সাধারণ প্রশ্ন', page: 'Faq' },
  { icon: '📜', title: 'শর্তাবলি ও গোপনীয়তা', page: 'Terms' },
  { icon: '📧', title: 'যোগাযোগ / বিজ্ঞাপন', page: 'Contact' }
];

export default function App() {
  const [session, setSession] = useState(null);const [page, setPage] = useState('Home');const [activeGame, setActiveGame] = useState(null);const snakeScoreRef = useRef(0);const [notifs, setNotifs] = useState([]);const [unreadCount, setUnreadCount] = useState(0);const [showNotifs, setShowNotifs] = useState(false);const [openNotif, setOpenNotif] = useState(null);const [wdAmount, setWdAmount] = useState('');const [wdMethod, setWdMethod] = useState('bKash');const [wdNumber, setWdNumber] = useState('');const [wdMsg, setWdMsg] = useState('');const [wdLoading, setWdLoading] = useState(false);const [myWds, setMyWds] = useState([]);const [openWd, setOpenWd] = useState(null);const [livePays, setLivePays] = useState([]);const [liveActs, setLiveActs] = useState([]);const [recentEarners, setRecentEarners] = useState([]);const [onlineUsers, setOnlineUsers] = useState(null);const [topEarners, setTopEarners] = useState(null);const [topUpdatedAt, setTopUpdatedAt] = useState(null);const [topDetail, setTopDetail] = useState(null);const [openOnline, setOpenOnline] = useState(null);const [showLevelPopup, setShowLevelPopup] = useState(false);const [myLevel, setMyLevel] = useState(null);const [chatTarget, setChatTarget] = useState(null);const [msgUnread, setMsgUnread] = useState(0);const [levelDetail, setLevelDetail] = useState(null);const [checkin, setCheckin] = useState(null);const [checkinClaiming, setCheckinClaiming] = useState(false);const [checkinMsg, setCheckinMsg] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
const [installPrompt, setInstallPrompt] = useState(null);
const [installDismissed, setInstallDismissed] = useState(() => { try { return localStorage.getItem('sottoearn-install-dismissed') === new Date().toDateString(); } catch (e) { return false; } });
useEffect(() => { injectWebPopunderOnce(); injectWebSocialBarOnce(); }, []);
useEffect(() => {
  const onPrompt = (e) => { e.preventDefault(); setInstallPrompt(e); };
  const onInstalled = () => setInstallPrompt(null);
  window.addEventListener('beforeinstallprompt', onPrompt);
  window.addEventListener('appinstalled', onInstalled);
  return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
}, []);
const [darkMode, setDarkMode] = useState(() => { try { return localStorage.getItem('sottoearn-theme') === 'dark'; } catch (e) { return false; } });
const [reminderOn, setReminderOn] = useState(() => { try { return localStorage.getItem('sottoearn-reminder') !== 'off'; } catch (e) { return true; } });
const [reminderDismissed, setReminderDismissed] = useState(() => { try { return localStorage.getItem('sottoearn-reminder-dismissed') === new Date().toDateString(); } catch (e) { return false; } });
useEffect(() => {
  try { localStorage.setItem('sottoearn-theme', darkMode ? 'dark' : 'light'); } catch (e) {}
  try { document.documentElement.setAttribute('data-se-theme', darkMode ? 'dark' : 'light'); } catch (e) {}
}, [darkMode]);
useEffect(() => { try { localStorage.setItem('sottoearn-reminder', reminderOn ? 'on' : 'off'); } catch (e) {} }, [reminderOn]);
useEffect(() => {
  if (!session || !reminderOn || !checkin || checkin.claimed_today) return;
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted'
        && localStorage.getItem('sottoearn-reminder-notified') !== new Date().toDateString()) {
      new Notification('🎁 আজকের চেক-ইন বাকি!', { body: 'SottoEarn এ চেক-ইন করে ফ্রি কয়েন নাও।' });
      localStorage.setItem('sottoearn-reminder-notified', new Date().toDateString());
    }
  } catch (e) {}
}, [session, reminderOn, checkin]);
  const [checking, setChecking] = useState(true);
const [lang, setLang] = useState(() => { try { return localStorage.getItem('sottoearn-lang') || 'bn'; } catch (e) { return 'bn'; } });
useEffect(() => {
  try { localStorage.setItem('sottoearn-lang', lang); } catch (e) {}
  let timer = null;
  let applyTimer = null;
  try {
    if (lang === 'en' && typeof MutationObserver !== 'undefined') {
      i18nObs = new MutationObserver(() => {
        try { clearTimeout(timer); timer = setTimeout(() => { try { applyLang('en'); } catch (e) {} }, 300); } catch (e) {}
      });
    } else {
      i18nObs = null;
    }
  } catch (e) { i18nObs = null; }
  // Render sesh howar por apply, try/catch shoho — effect theke error
  // ber hole React pura page unmount (blank) kore dey, tai ekhane atkano.
  applyTimer = setTimeout(() => { try { applyLang(lang); } catch (e) {} }, 50);
  return () => {
    try { clearTimeout(timer); } catch (e) {}
    try { clearTimeout(applyTimer); } catch (e) {}
    try { if (i18nObs) i18nObs.disconnect(); } catch (e) {}
    i18nObs = null;
  };
}, [lang]);
// Binance minimum = live USD rate (Math.round(live rate), buffer nai).
// Din e ekbar fetch, localStorage cache; fail hole fallback 125.
const [binanceMin, setBinanceMin] = useState(125);
useEffect(() => {
  let cancelled = false;
  try {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const cached = JSON.parse(localStorage.getItem('sottoearn-usd-rate') || 'null');
      if (cached && cached.date === today && cached.min >= 80 && cached.min <= 300) {
        setBinanceMin(cached.min);
        return;
      }
    } catch (e) {}
    fetch('https://open.er-api.com/v6/latest/USD')
      .then((r) => r.json())
      .then((d) => {
        try {
          const rate = d && d.rates && d.rates.BDT;
          if (!cancelled && rate > 50 && rate < 300) {
            const min = Math.round(rate);
            setBinanceMin(min);
            try { localStorage.setItem('sottoearn-usd-rate', JSON.stringify({ date: today, rate: rate, min: min })); } catch (e) {}
          }
        } catch (e) {}
      })
      .catch(() => { /* fallback 125 thakbe */ });
  } catch (e) {}
  return () => { cancelled = true; };
}, []);
const [walletCoins, setWalletCoins] = useState(0);const [todayCoins, setTodayCoins] = useState(0);
const [totalCoins, setTotalCoins] = useState(0);const [userRole, setUserRole] = useState('');const [videoAd, setVideoAd] = useState({ status: 'idle', secs: 0 });const [orderTasks, setOrderTasks] = useState([]);const [tgFile, setTgFile] = useState(null);
const [tgMsg, setTgMsg] = useState('');
const [tgLoading, setTgLoading] = useState(false);
const [tgDone, setTgDone] = useState(false);
const [ttFile, setTtFile] = useState(null);
const [ttMsg, setTtMsg] = useState('');
const [ttLoading, setTtLoading] = useState(false);
const [ttDone, setTtDone] = useState(false);
const [tlFile, setTlFile] = useState(null);
const [tlMsg, setTlMsg] = useState('');
const [tlLoading, setTlLoading] = useState(false);
const [tlDone, setTlDone] = useState(false);
const [tasksChecked, setTasksChecked] = useState(false);
const [giftStatus, setGiftStatus] = useState(null);
const [giftClaiming, setGiftClaiming] = useState(false);
useEffect(() => { (async () => { const { data: { user } } = await supabase.auth.getUser(); if (!user) { setTasksChecked(true); return; } const { data } = await supabase.from('task_submissions').select('task_id,status').eq('user_id', user.id).in('task_id', ['930d9c52-60a6-4597-9c94-d3ee4c6dbd19','f561e7f1-c943-40fd-9463-92bd8ae4fbda','9025b400-d394-4396-92e0-1574c94b1bdc']).in('status', ['pending','approved']); (data || []).forEach((r) => { if (r.task_id === '930d9c52-60a6-4597-9c94-d3ee4c6dbd19') setTgDone(true); if (r.task_id === 'f561e7f1-c943-40fd-9463-92bd8ae4fbda') setTtDone(true); if (r.task_id === '9025b400-d394-4396-92e0-1574c94b1bdc') setTlDone(true); }); setTasksChecked(true); })(); }, []);
useEffect(() => { (async () => { try {
  try {
    const qs = new URLSearchParams(window.location.search);
    let src = qs.get('utm_source') || '';
    if (!src && qs.get('ref')) src = 'referral link';
    if (!src) {
      const r = (document.referrer || '').toLowerCase();
      if (r.includes('google.')) src = 'google';
      else if (r.includes('facebook.') || r.includes('fb.')) src = 'facebook';
      else if (r.includes('tiktok.')) src = 'tiktok';
      else if (r.includes('youtube.') || r.includes('youtu.be')) src = 'youtube';
      else if (r.includes('t.me') || r.includes('telegram.')) src = 'telegram';
      else if (r.includes('instagram.')) src = 'instagram';
      else if (r.includes('bing.')) src = 'bing';
      else if (r.includes('sottotrend')) src = 'sottotrend blog';
      else if (r) { try { src = new URL(document.referrer).hostname.replace('www.', ''); } catch (e) { src = 'other link'; } }
      else src = 'direct / app';
    }
    if (!localStorage.getItem('sotto_source')) localStorage.setItem('sotto_source', src);
    await supabase.rpc('record_my_source', { p_source: localStorage.getItem('sotto_source') || src });
  } catch (e) {}
  await supabase.rpc('maybe_send_referral_promo'); await supabase.rpc('maybe_send_daily_update'); await loadNotifs();
      try {
        if ('serviceWorker' in navigator && 'PushManager' in window && Notification.permission !== 'denied') {
          const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
          if (perm === 'granted') {
            const reg = await navigator.serviceWorker.ready;
            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
              const key = Uint8Array.from(atob('BPBvdTMOR4lIr30iFkn-IdI2QmBI912bKDg94Jx6_-CdXu8dBjExxhtJZEBbeLeo2T_s3pwc4dUC6VkzYql-n_0'.replace(/-/g, '+').replace(/_/g, '/') + '=='.slice(0, (4 - 'BPBvdTMOR4lIr30iFkn-IdI2QmBI912bKDg94Jx6_-CdXu8dBjExxhtJZEBbeLeo2T_s3pwc4dUC6VkzYql-n_0'.length % 4) % 4)), (c) => c.charCodeAt(0));
              sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
            }
            const j = sub.toJSON();
            await supabase.rpc('save_push_subscription', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
          }
        }
      } catch (e) {} } catch (e) {} })(); }, []);
const [workProof, setWorkProof] = useState('');
const [workTaskId, setWorkTaskId] = useState(null);
const [workMsg, setWorkMsg] = useState('');const [workFile, setWorkFile] = useState(null);const [profileName, setProfileName] = useState('');const [profileVerified, setProfileVerified] = useState(false);
const [profilePhone, setProfilePhone] = useState('');
const [profileDob, setProfileDob] = useState('');
const [profileAvatar, setProfileAvatar] = useState('');
const [profileFile, setProfileFile] = useState(null);
const [profileMsg, setProfileMsg] = useState('');
const [profileSaving, setProfileSaving] = useState(false);const [isEditing, setIsEditing] = useState(false);const [myProfileCard, setMyProfileCard] = useState(null);
const [myLimit, setMyLimit] = useState(null);

async function loadMyLimit() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { data } = await supabase.from('profiles').select('is_limited, limited_reason, limited_until').eq('id', user.id).maybeSingle();
  if (data && data.is_limited && (!data.limited_until || new Date(data.limited_until) > new Date())) setMyLimit(data);
  else setMyLimit(null);
}
async function loadMyLevel() {
  try {
    const { data: lv } = await supabase.rpc('get_my_level');
    if (lv?.level) { setMyLevel(lv.level); setLevelDetail(lv); }
  } catch (e) {}
}
async function loadCheckin() {
  try {
    const { data } = await supabase.rpc('get_checkin_status');
    if (data?.success) setCheckin(data);
  } catch (e) {}
}
async function claimCheckin() {
  if (checkinClaiming || checkin?.claimed_today) return;
  setCheckinClaiming(true); setCheckinMsg('');
  try {
    const { data, error } = await supabase.rpc('claim_daily_checkin');
    if (error) setCheckinMsg(error.message);
    else if (data?.success) {
      setCheckin(data);
      setCheckinMsg(`🎉 তুমি পেয়েছো ${toBnNum(data.reward_coins)} কয়েন!`);
      refreshWallet();
    } else setCheckinMsg(data?.message || 'আজকের চেক-ইন নেওয়া হয়েছে');
  } catch (e) { setCheckinMsg('আবার চেষ্টা করো'); }
  setCheckinClaiming(false);
}
useEffect(() => { if (page === 'Profile') { loadProfile(); loadMyLevel(); } if (page === 'Withdraw' || page === 'Wallet') loadMyWds(); if (page === 'Home' || page === 'Bonus') loadCheckin(); }, [page]);
useEffect(() => { if (session) { supabase.rpc('set_current_page', { p_page: page }).then(() => {}, () => {}); } }, [page, session]);
useEffect(() => {
  if (!session) return;
  const heartbeat = async () => {
    try {
      const { error } = await supabase.rpc('touch_last_seen');
      if (error) console.error('touch_last_seen error:', error.message);
    } catch (e) { console.error('touch_last_seen failed:', e); }
  };
  heartbeat();
  (async () => {
    try {
      const trace = await fetch('https://www.cloudflare.com/cdn-cgi/trace').then((r) => r.text());
      const ipLine = trace.split('\n').find((l) => l.startsWith('ip='));
      const ip = ipLine ? ipLine.slice(3).trim() : '';
      const locLine = trace.split('\n').find((l) => l.startsWith('loc='));
      const country = locLine ? locLine.slice(4).trim() : '';
      if (ip) await supabase.rpc('set_last_ip', { p_ip: ip, p_country: country || null });
    } catch (e) {}
  })();
  (async () => {
    try {
      const { data: lv } = await supabase.rpc('get_my_level');
      const level = lv?.level;
      if (level) setMyLevel(level);
      const uid = session.user?.id;
      if (!level || !uid) return;
      const key = 'sottoearn-level-' + uid;
      const prev = localStorage.getItem(key);
      const rank = { Free: 0, Silver: 1, Gold: 2, Crown: 3 };
      if (prev && (rank[level] ?? 0) > (rank[prev] ?? 0)) setShowLevelPopup(level);
      localStorage.setItem(key, level);
    } catch (e) {}
  })();
  const hbRetry = setTimeout(heartbeat, 5000);
  loadMyLimit();
  loadProfile();
  const hb = setInterval(heartbeat, 60000);
  return () => { clearInterval(hb); clearTimeout(hbRetry); };
}, [session]);async function loadProfile() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (data) {
    setProfileName(data.full_name || '');
    setProfilePhone(data.phone || '');
    setProfileDob(data.date_of_birth || '');
    setProfileAvatar(data.avatar_url || '');
    setProfileVerified(data.is_verified === true);
  }
loadNotifs();}

async function saveProfile() {
  setProfileSaving(true);
  setProfileMsg('সেভ হচ্ছে...');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { setProfileMsg('লগইন করো'); setProfileSaving(false); return; }
  let avatarUrl = profileAvatar;
  if (profileFile) {
    const pf = await compressImage(profileFile, 800, 0.85);
    const path = `${user.id}/${Date.now()}_${pf.name}`;
    const { error: upErr } = await supabase.storage.from('avatars').upload(path, pf, { contentType: pf.type });
    if (upErr) { setProfileMsg(upErr.message); setProfileSaving(false); return; }
    avatarUrl = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  }
  const { error } = await supabase.from('profiles').upsert({ id: user.id, full_name: profileName.trim(), phone: profilePhone.trim(), date_of_birth: profileDob || null, avatar_url: avatarUrl, updated_at: new Date().toISOString() });
  if (error) { setProfileMsg(error.message); }
  else { setProfileAvatar(avatarUrl); setProfileFile(null); setProfileMsg('প্রোফাইল সেভ হয়েছে! ✅'); setIsEditing(false); }
  setProfileSaving(false);
}

async function loadOrderTasks() {
  const { data } = await supabase.rpc('get_available_order_tasks');
  if (data?.success) {
    const adminPlatforms = ['Free Fire', 'PUBG Mobile', 'Mobile Legends', 'Roblox', 'eFootball', 'Muse AI'];
    setOrderTasks((data.tasks || []).filter((t) => !adminPlatforms.includes(t.platform)));
  }
}

async function submitOrderWork(id) {
  if (!workProof.trim()) { setWorkMsg('প্রমাণ লিখো'); return; }
  let proofUrl = '';
  if (workFile) {
    setWorkMsg('স্ক্রিনশট আপলোড হচ্ছে...');
    const { data: { user: authUser } } = await supabase.auth.getUser();
    const wf = await compressImage(workFile);
    const path = `${authUser.id}/${Date.now()}_${wf.name}`;
    const { error: upErr } = await supabase.storage.from('proofs').upload(path, wf, { contentType: wf.type });
    if (upErr) { setWorkMsg(upErr.message); return; }
    proofUrl = supabase.storage.from('proofs').getPublicUrl(path).data.publicUrl;
  }
  const { data, error } = await supabase.rpc('submit_order_work', { p_order_id: id, p_proof: workProof.trim(), p_proof_url: proofUrl });
  if (error) { setWorkMsg(error.message); return; }
  if (data?.success) {
    setWorkMsg('কাজ জমা হয়েছে! ✅');
    setWorkProof('');
    setWorkFile(null);
    setWorkTaskId(null);
    await loadOrderTasks();
  } else {
    setWorkMsg(data?.message || 'জমা হয়নি');
  }
}

useEffect(() => {
  if (page === 'Tasks') loadOrderTasks();
}, [page]);
useEffect(() => {
  async function loadRole() {
    if (!session?.user?.id) { setUserRole(''); return; }
    const { data } = await supabase.rpc('get_my_role');
    setUserRole(data || '');
  }
  loadRole();
}, [session?.user?.id]);useEffect(() => {
  const ref = new URLSearchParams(window.location.search).get('ref');
  if (ref) localStorage.setItem('sotto_pending_referral', ref.trim().toUpperCase());
}, []);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setChecking(false);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);
useEffect(() => {
  async function loadWallet() {
    if (!session?.user?.id) {
      setWalletCoins(0);
      return;
    }

    const { data, error } = await supabase
      .from('wallets')
      .select('coin_balance')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (error) {
      console.error('Wallet loading error:', error);
      return;
    }

    setWalletCoins(Number(data?.coin_balance || 0));
  const { data: txns } = await supabase
  .from('transactions')
  .select('coins_delta, created_at')
  .eq('user_id', session.user.id);

if (txns) {
  let total = 0;
  let today = 0;
  const todayStr = new Date().toDateString();
  txns.forEach(t => {
    const c = Number(t.coins_delta || 0);
    if (c > 0) {
      total += c;
      if (new Date(t.created_at).toDateString() === todayStr) today += c;
    }
  });
  setTotalCoins(total);
  setTodayCoins(today);
}
  }
  loadWallet();
}, [session?.user?.id]);
useEffect(() => {
  if (!session?.user?.id) return;

  async function trackReferralLogin() {
    try {
      const fingerprint = await getDeviceFingerprintHash();

      const pendingCode = localStorage.getItem(
        'sotto_pending_referral'
      );

      if (pendingCode) {
        const { data, error } = await supabase.rpc(
          'apply_referral_code',
          {
            p_code: pendingCode,
            p_fingerprint_hash: fingerprint
          }
        );

        if (!error && data?.success !== false) {
          localStorage.removeItem('sotto_pending_referral');
        } else if (error) {
          console.error('Referral apply error:', error);
        }
      }

      const { error } = await supabase.rpc(
        'record_referral_login',
        {
          p_fingerprint_hash: fingerprint
        }
      );

      if (error) {
        console.error('Referral login error:', error);
      }
    } catch (error) {
      console.error('Referral tracking error:', error);
    }
  }

  trackReferralLogin();
}, [session?.user?.id]);
async function refreshWallet() {
  if (!session?.user?.id) return;

  const { data, error } = await supabase
    .from('wallets')
    .select('coin_balance')
    .eq('user_id', session.user.id)
    .maybeSingle();

  if (!error) {
    setWalletCoins(Number(data?.coin_balance || 0));

}if (!error) {
  setWalletCoins(Number(data?.coin_balance || 0));
}
}
async function loadNotifs() {
  const { data } = await supabase.rpc('get_my_notifications');
  if (data?.success) {
    setNotifs(data.notifications || []);
    setUnreadCount(data.unread || 0);
  }
}

async function toggleNotifs() {
  if (!showNotifs) {
    await loadNotifs();
    await supabase.rpc('mark_notifications_read');
    setUnreadCount(0);
  }
  setShowNotifs(!showNotifs);
}
useEffect(() => { setShowNotifs(false); }, [page]);
function notifTargetPage(n) {
  const type = String(n?.type || '').toLowerCase();
  const text = `${n?.title || ''} ${n?.message || ''}`.toLowerCase();
  const byType = { post_like: 'Feed', post_comment: 'Feed', post_repost: 'Feed', story_reply: 'Feed', poke: 'Feed', new_follower: 'Profile', task_approved: 'Tasks', task_rejected: 'Tasks', withdrawal_approved: 'Wallet', withdrawal_rejected: 'Wallet', deposit_approved: 'Wallet', deposit_rejected: 'Wallet', payout: 'Wallet', order_approved: 'Services', order_rejected: 'Services', work_rejected: 'Services', welcome: 'Home', message: 'Messages', new_message: 'Messages', chat: 'Messages', user_report: 'Admin' };
  if (byType[type]) return byType[type];
  if (/lucky spin|spin|স্পিন/.test(text)) return 'Spin';
  if (/check.?in|daily bonus|বোনাস/.test(text)) return 'Bonus';
  if (/refer|রেফার/.test(text)) return 'Referral';
  if (/live|লাইভ/.test(text)) return 'Live';
  if (/voice room|ভয়েস রুম/.test(text)) return 'VoiceRoom';
  if (/music|song|গান|মিউজিক/.test(text)) return 'Music';
  if (/game|গেম/.test(text)) return 'Games';
  if (/telegram|tiktok|task|টাস্ক/.test(text)) return 'Tasks';
  if (/withdraw|deposit|wallet|payment|উত্তোলন|ডিপোজিট|ওয়ালেট|পেমেন্ট/.test(text)) return 'Wallet';
  if (/message|মেসেজ/.test(text)) return 'Messages';
  if (/follower|follow|ফলো/.test(text)) return 'Profile';
  if (/story|post|like|comment|পোস্ট|লাইক|কমেন্ট/.test(text)) return 'Feed';
  if (/monetiz|মোনেটাইজ/.test(text)) return 'Monetization';
  if (/shop|shopping|শপিং/.test(text)) return 'Shopping';
  return null;
}
function openNotification(n) {
  const target = notifTargetPage(n);
  setShowNotifs(false);
  setMenuOpen(false);
  if (target) { setPage(target); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  else { setOpenNotif(n); setPage('NotifDetail'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
}
async function loadMyWds() {
  const { data } = await supabase.rpc('get_my_withdrawals');
  if (data?.success) setMyWds(data.withdrawals || []);
}

async function loadLivePays() {
  try {
    const { data, error } = await supabase.rpc('get_recent_payments');
    if (!error && data?.success && Array.isArray(data.payments)) setLivePays(data.payments);
  } catch (e) { /* ticker generic text dekhabe */ }
}
useEffect(() => { loadLivePays(); const t = setInterval(loadLivePays, 60000); return () => clearInterval(t); }, []);
async function loadLiveActs() {
  try {
    const { data, error } = await supabase.rpc('get_recent_activity');
    if (!error && data?.success && Array.isArray(data.activity)) setLiveActs(data.activity);
  } catch (e) { /* ticker how-to text dekhabe */ }
}
useEffect(() => { loadLiveActs(); const t = setInterval(loadLiveActs, 60000); return () => clearInterval(t); }, []);
async function loadRecentEarners() {
  try {
    const { data, error } = await supabase.rpc('get_recent_earners');
    if (!error && data?.success && Array.isArray(data.earners)) setRecentEarners(data.earners);
  } catch (e) {}
}
useEffect(() => { loadRecentEarners(); const t = setInterval(loadRecentEarners, 60000); return () => clearInterval(t); }, []);
async function loadOnlineUsers() {
  try {
    const { data, error } = await supabase.rpc('get_online_users');
    if (!error && data?.success && Array.isArray(data.users)) setOnlineUsers(data);
    else setOnlineUsers(null);
  } catch (e) { setOnlineUsers(null); }
}
useEffect(() => { loadOnlineUsers(); const t = setInterval(loadOnlineUsers, 30000); return () => clearInterval(t); }, []);
async function loadTopEarners() {
  try {
    const { data, error } = await supabase.rpc('get_top_earners');
    if (!error && data?.success && Array.isArray(data.earners)) { setTopEarners(data.earners); setTopUpdatedAt(new Date()); }
  } catch (e) { /* ranking section loading dekhabe */ }
}
useEffect(() => { loadTopEarners(); const t = setInterval(loadTopEarners, 60000); return () => clearInterval(t); }, []);
useEffect(() => { if (page === 'Top') loadTopEarners(); }, [page]);
async function loadTopDetail(rank) {
  if (topDetail && topDetail.rank === rank && !topDetail.loading) { setTopDetail(null); return; }
  setTopDetail({ rank, loading: true, data: null, error: false });
  try {
    const { data, error } = await supabase.rpc('get_top_earner_detail', { p_rank: rank });
    if (!error && data?.success) setTopDetail({ rank, loading: false, data, error: false });
    else setTopDetail({ rank, loading: false, data: null, error: true });
  } catch (e) { setTopDetail({ rank, loading: false, data: null, error: true }); }
}

async function loadMsgUnread() {
  try {
    const { data, error } = await supabase.rpc('get_my_conversations');
    if (!error && data?.success && Array.isArray(data.conversations)) {
      setMsgUnread(data.conversations.reduce((sum, c) => sum + Number(c.unread_count || 0), 0));
    }
  } catch (e) { /* SQL na chalale badge dekhabe na */ }
}
useEffect(() => {
  if (!session?.user?.id) return;
  loadMsgUnread();
  const t = setInterval(loadMsgUnread, 30000);
  return () => clearInterval(t);
}, [session?.user?.id]);

async function submitWithdraw() {
  const amt = parseInt(wdAmount, 10);
  const minAmt = wdMethod === 'Binance' ? binanceMin : 20;
  if (!amt || amt < minAmt) { setWdMsg(wdMethod === 'Binance' ? 'Binance এ কমপক্ষে ৳' + toBnNum(binanceMin) + ' ($1) তুলতে পারবে' : 'Minimum ৳২০ তুলতে পারবে'); return; }if (amt > 10000) { setWdMsg('Sorboccho ৳১০,০০০ তুলতে পারবে'); return; }
  if (!wdNumber || wdNumber.trim().length < (wdMethod === 'Binance' ? 5 : 11)) { setWdMsg(wdMethod === 'Binance' ? 'Sothik Binance UID / Email dao' : 'Sothik number dao'); return; }
  setWdLoading(true);
  setWdMsg('');
  const { data, error } = await supabase.rpc('request_withdrawal', { p_amount_taka: amt, p_method: wdMethod, p_number: wdNumber.trim() });
  setWdLoading(false);
  if (error) { setWdMsg(error.message); return; }
  if (data?.success) {
    setWdMsg(`✅ Request pathano hoise! ${data.coins_spent} কয়েন কাটা হয়েছে।`);
    setWdAmount('');
    setWdNumber('');
    await refreshWallet();
    await loadMyWds();
  } else {
    setWdMsg(data?.message || 'Request hoy nai');
  }
}
  async function loadGiftStatus() { const { data } = await supabase.rpc('get_new_year_gift_status'); if (data?.success) setGiftStatus(data); }
  useEffect(() => { if (page === 'Home') loadGiftStatus(); }, [page]);
  async function claimNewYearGift() {
    if (giftClaiming) return;
    setGiftClaiming(true);
    const adLoaded = await showAdCountdownOverlay(10);
    if (!adLoaded) { alert('⚠️ অ্যাড আসেনি, তাই গিফট দেওয়া হয়নি। একটু পরে আবার চেষ্টা করো।'); setGiftClaiming(false); return; }
    const { data } = await supabase.rpc('claim_new_year_gift');
    setGiftClaiming(false);
    if (data?.success) { setGiftStatus({ success: true, claimed: true }); await refreshWallet(); alert('অভিনন্দন! ২০ কয়েন পেয়েছো 🎉'); }
    else { alert(data?.message || 'আবার চেষ্টা করো'); loadGiftStatus(); }
  }
  async function handleVideoAd() { if (videoAd.status !== 'idle') return;
  // Full-screen ad + 10s countdown + Skip Ad (style 1, 2026-12-21).
  // Ads load na hole coin dewa hobe na.
  setVideoAd({ status: 'waiting', secs: 10 });
  const adLoaded = await showAdCountdownOverlay(10, (left) => setVideoAd({ status: 'waiting', secs: left }));
  if (!adLoaded) {
    alert('⚠️ অ্যাড আসেনি, তাই কয়েন দেওয়া হয়নি। একটু পরে আবার চেষ্টা করো।');
    setVideoAd({ status: 'idle', secs: 0 });
    return;
  }
  setVideoAd({ status: 'claiming', secs: 0 });
  const { data } = await supabase.rpc('claim_video_ad_reward');
  if (data && data.success) {
    await refreshWallet();
    setVideoAd({ status: 'done', secs: 0 });
    setTimeout(() => setVideoAd({ status: 'idle', secs: 0 }), 4000);
  } else {
    alert(data?.message || 'আবার চেষ্টা করো');
    setVideoAd({ status: 'idle', secs: 0 });
  }
}async function submitTelegramJoin() {
  if (!tgFile) { setTgMsg('স্ক্রিনশট দাও'); return; }
  setTgLoading(true);
  setTgMsg('স্ক্রিনশট আপলোড হচ্ছে...');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { setTgMsg('লগইন করো'); setTgLoading(false); return; }
  const { data: existing } = await supabase.from('task_submissions').select('id,status').eq('user_id', user.id).eq('task_id', '930d9c52-60a6-4597-9c94-d3ee4c6dbd19').in('status', ['pending','approved']).limit(1);
  if (existing && existing.length > 0) { setTgMsg('তুমি আগেই এই টাস্ক জমা দিয়েছো ✅ একবারই করা যাবে।'); setTgDone(true); setTgLoading(false); return; }
  const tf = await compressImage(tgFile);
  const path = `${user.id}/${Date.now()}_${tf.name}`;
  const { error: upErr } = await supabase.storage.from('proofs').upload(path, tf, { contentType: tf.type });
  if (upErr) { setTgMsg(upErr.message); setTgLoading(false); return; }
  const proofUrl = supabase.storage.from('proofs').getPublicUrl(path).data.publicUrl;
  const { error } = await supabase.from('task_submissions').insert({ user_id: user.id, task_id: '930d9c52-60a6-4597-9c94-d3ee4c6dbd19', proof: proofUrl, status: 'pending' });
  setTgLoading(false);
  if (error) { setTgMsg(error.message.includes('duplicate') || error.message.includes('unique') ? 'তুমি আগেই এই টাস্ক জমা দিয়েছো ✅ একবারই করা যাবে।' : error.message); if (error.message.includes('duplicate') || error.message.includes('unique')) setTgDone(true); return; }
  setTgMsg('জমা হয়েছে! ✅ অ্যাডমিন অ্যাপ্রুভ করলে ১ কয়েন পাবে।');
  setTgFile(null);
  setTgDone(true);
  }
  async function submitTikTokFollow() {
  if (!ttFile) { setTtMsg('স্ক্রিনশট দাও'); return; }
  setTtLoading(true);
  setTtMsg('স্ক্রিনশট আপলোড হচ্ছে...');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { setTtMsg('লগইন করো'); setTtLoading(false); return; }
  const { data: existing } = await supabase.from('task_submissions').select('id,status').eq('user_id', user.id).eq('task_id', 'f561e7f1-c943-40fd-9463-92bd8ae4fbda').in('status', ['pending','approved']).limit(1);
  if (existing && existing.length > 0) { setTtMsg('তুমি আগেই এই টাস্ক জমা দিয়েছো ✅ একবারই করা যাবে।'); setTtDone(true); setTtLoading(false); return; }
  const tf2 = await compressImage(ttFile);
  const path = `${user.id}/${Date.now()}_${tf2.name}`;
  const { error: upErr } = await supabase.storage.from('proofs').upload(path, tf2, { contentType: tf2.type });
  if (upErr) { setTtMsg(upErr.message); setTtLoading(false); return; }
  const proofUrl = supabase.storage.from('proofs').getPublicUrl(path).data.publicUrl;
  const { error } = await supabase.from('task_submissions').insert({ user_id: user.id, task_id: 'f561e7f1-c943-40fd-9463-92bd8ae4fbda', proof: proofUrl, status: 'pending' });
  setTtLoading(false);
  if (error) { setTtMsg(error.message.includes('duplicate') || error.message.includes('unique') ? 'তুমি আগেই এই টাস্ক জমা দিয়েছো ✅ একবারই করা যাবে।' : error.message); if (error.message.includes('duplicate') || error.message.includes('unique')) setTtDone(true); return; }
  setTtMsg('জমা হয়েছে! ✅ অ্যাডমিন অ্যাপ্রুভ করলে ২ কয়েন পাবে।');
  setTtFile(null);
  setTtDone(true);
  }
  async function submitTikTokLike() {
  if (!tlFile) { setTlMsg('স্ক্রিনশট দাও'); return; }
  setTlLoading(true);
  setTlMsg('স্ক্রিনশট আপলোড হচ্ছে...');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { setTlMsg('লগইন করো'); setTlLoading(false); return; }
  const { data: existing } = await supabase.from('task_submissions').select('id,status').eq('user_id', user.id).eq('task_id', '9025b400-d394-4396-92e0-1574c94b1bdc').in('status', ['pending','approved']).limit(1);
  if (existing && existing.length > 0) { setTlMsg('তুমি আগেই এই টাস্ক জমা দিয়েছো ✅ একবারই করা যাবে।'); setTlDone(true); setTlLoading(false); return; }
  const tf3 = await compressImage(tlFile);
  const path = `${user.id}/${Date.now()}_${tf3.name}`;
  const { error: upErr } = await supabase.storage.from('proofs').upload(path, tf3, { contentType: tf3.type });
  if (upErr) { setTlMsg(upErr.message); setTlLoading(false); return; }
  const proofUrl = supabase.storage.from('proofs').getPublicUrl(path).data.publicUrl;
  const { error } = await supabase.from('task_submissions').insert({ user_id: user.id, task_id: '9025b400-d394-4396-92e0-1574c94b1bdc', proof: proofUrl, status: 'pending' });
  setTlLoading(false);
  if (error) { setTlMsg(error.message.includes('duplicate') || error.message.includes('unique') ? 'তুমি আগেই এই টাস্ক জমা দিয়েছো ✅ একবারই করা যাবে।' : error.message); if (error.message.includes('duplicate') || error.message.includes('unique')) setTlDone(true); return; }
  setTlMsg('জমা হয়েছে! ✅ অ্যাডমিন অ্যাপ্রুভ করলে ১ কয়েন পাবে।');
  setTlFile(null);
  setTlDone(true);
  }
  async function logout() {
    await supabase.auth.signOut();
    setPage('Home');
    setMenuOpen(false);
  }

  if (checking) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, background: 'radial-gradient(ellipse at 50% 30%, #065f46 0%, #022c22 55%, #011a13 100%)', color: '#fff', padding: 24, boxSizing: 'border-box' }}>
        <style>{`@keyframes sottoSplash { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-10px) scale(1.05); } } @keyframes sottoBar { 0% { width: 8%; } 60% { width: 72%; } 100% { width: 96%; } }`}</style>
        <div style={{ width: 104, height: 104, borderRadius: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 54, background: 'linear-gradient(145deg,#f59e0b,#fde68a 55%,#facc15)', border: '2px solid rgba(255,255,255,.5)', boxShadow: '0 24px 60px rgba(245,158,11,.55), inset 0 2px 0 rgba(255,255,255,.8)', animation: 'sottoSplash 1.6s ease-in-out infinite' }}>🪙</div>
        <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: '.01em', background: 'linear-gradient(90deg,#fff7d6,#facc15 55%,#f59e0b)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>SottoEarn</div>
        <small style={{ color: '#a7f3d0', fontSize: 14, fontWeight: 700 }}>কাজ করো, কয়েন আয় করো, টাকা তোলো</small>
        <div style={{ width: 190, height: 7, borderRadius: 999, background: 'rgba(255,255,255,.16)', overflow: 'hidden', marginTop: 8 }}>
          <div style={{ height: '100%', borderRadius: 999, background: 'linear-gradient(90deg,#f59e0b,#fde68a)', animation: 'sottoBar 1.8s ease-out forwards' }} />
        </div>
        <small style={{ color: 'rgba(209,250,229,.75)', fontSize: 12.5 }}>লোড হচ্ছে...</small>
      </div>
    );
  }

  if (!session) return <Login />;

  const currentItem = menuItems.find(item => item.page === page);

  return (
    <div className="earn-app">
      <LiveBanner onOpen={() => setPage('Live')} />
      <header className="earn-header">
        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="মেনু খুলুন"
       >
          ☰
        </button>

        <div style={{ flex: '1 1 auto', minWidth: 0 }}>
          <div className="brand" style={{ whiteSpace: 'nowrap', fontSize: 'clamp(17px, 5vw, 24px)' }}>🪙 SottoEarn</div>
          <small>আবার স্বাগতম!</small>
        </div>
<button data-no-i18n onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')} style={{ background: 'linear-gradient(90deg,#3a2c07,#b8860b)', color: '#fff', border: '1px solid #fbbf24', borderRadius: '999px', padding: '5px 12px', fontWeight: 800, fontSize: 13, cursor: 'pointer', marginRight: 8, flexShrink: 0 }}>{lang === 'bn' ? 'EN' : 'বাংলা'}</button>
<button className="notif-bell" style={{ flexShrink: 0 }} onClick={toggleNotifs} aria-label="নোটিফিকেশন">🔔{unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}</button>
<button className="notif-bell" style={{ flexShrink: 0 }} onClick={() => { setShowNotifs(false); setMenuOpen(false); setChatTarget(null); loadMsgUnread(); setPage('Messages'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label="মেসেজ">📩{msgUnread > 0 && <span className="notif-badge">{msgUnread}</span>}</button>
{profileAvatar ? <img src={profileAvatar} alt="Profile" onClick={() => setPage('Profile')} style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '2.5px solid #f59e0b', cursor: 'pointer', flexShrink: 0, marginLeft: 4, boxSizing: 'border-box' }} /> : <button className="profile-btn" onClick={() => setPage('Profile')} style={{ flexShrink: 0 }}>👤</button>}
      </header>
      {installPrompt && !installDismissed && page !== 'ForYou' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '10px 12px 0', padding: '12px 14px', borderRadius: 16, background: 'linear-gradient(90deg,#022c22,#065f46)', border: '1.5px solid #facc15', color: '#fff', boxShadow: '0 10px 26px rgba(2,44,34,.35)' }}>
          <span style={{ fontSize: 26 }}>📱</span>
          <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: 'block', color: '#fde68a' }}>SottoEarn অ্যাপ ইনস্টল করো</strong><small style={{ color: '#d1fae5' }}>হোম স্ক্রিন থেকে সরাসরি খুলো</small></span>
          <button onClick={async () => { try { installPrompt.prompt(); await installPrompt.userChoice; } catch (e) {} setInstallPrompt(null); }} style={{ padding: '10px 16px', borderRadius: 999, border: 'none', background: 'linear-gradient(90deg,#f59e0b,#facc15)', color: '#451a03', fontWeight: 900, cursor: 'pointer' }}>ইনস্টল</button>
          <button onClick={() => { setInstallDismissed(true); try { localStorage.setItem('sottoearn-install-dismissed', new Date().toDateString()); } catch (e) {} }} style={{ padding: '8px 10px', borderRadius: 999, border: 'none', background: 'rgba(255,255,255,.15)', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>✕</button>
        </div>
      )}

      <style>{DARK_CSS}</style>
      <style>{FRAME_CSS + `@keyframes sottoTicker { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
      <div style={{ marginTop: 14, background: 'linear-gradient(90deg,#7c2d12,#b45309,#7c2d12)', color: '#fff', overflow: 'hidden', whiteSpace: 'nowrap', padding: '9px 0', fontWeight: 800, fontSize: 14 }}>
        <div style={{ display: 'inline-block', animation: 'sottoTicker 22s linear infinite' }}>
          <span>🎉 Happy New Year 2027! SottoEarn-এর পক্ষ থেকে সবাইকে নতুন বছরের শুভেচ্ছা ও স্বাগতম 🎊&nbsp;&nbsp;•&nbsp;&nbsp;🎉 Happy New Year 2027! SottoEarn-এর পক্ষ থেকে সবাইকে নতুন বছরের শুভেচ্ছা ও স্বাগতম 🎊&nbsp;&nbsp;•&nbsp;&nbsp;</span>
        </div>
      </div>
      <div onClick={() => { setPage('Games'); setActiveGame(null); }} style={{ marginTop: 0, background: 'linear-gradient(90deg,#065f3a,#0aa15f,#065f3a)', color: '#fff', overflow: 'hidden', whiteSpace: 'nowrap', cursor: 'pointer', padding: '9px 0', fontWeight: 700, fontSize: 14 }}>
        <div style={{ display: 'inline-block', animation: 'sottoTicker 28s linear infinite' }}>
          <span>🛡️ বেশি টাকার লোভ দেখানো সাইটগুলো ভুয়া — ওরা পে করে না!&nbsp;&nbsp;•&nbsp;&nbsp;✅ SottoEarn বিশ্বাসের সাইট — আয় কম, কিন্তু সত্যি আয়, প্রতিটা পেমেন্ট আসল&nbsp;&nbsp;•&nbsp;&nbsp;🎮 ১০০০ গেম খেলুন — ১ মিনিটে ১ কয়েন&nbsp;&nbsp;•&nbsp;&nbsp;🛡️ বেশি টাকার লোভ দেখানো সাইটগুলো ভুয়া — ওরা পে করে না!&nbsp;&nbsp;•&nbsp;&nbsp;✅ SottoEarn বিশ্বাসের সাইট — আয় কম, কিন্তু সত্যি আয়, প্রতিটা পেমেন্ট আসল&nbsp;&nbsp;•&nbsp;&nbsp;🎮 ১০০০ গেম খেলুন — ১ মিনিটে ১ কয়েন&nbsp;&nbsp;•&nbsp;&nbsp;</span>
        </div>
      </div>
{showLevelPopup && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'linear-gradient(160deg,#064e3b,#065f46)', border: '2px solid #facc15', borderRadius: 24, padding: '32px 24px', textAlign: 'center', maxWidth: 340, width: '100%', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
            <div style={{ fontSize: 56 }}>{showLevelPopup === 'Gold' ? '👑' : '🥈'}</div>
            <h2 style={{ color: '#facc15', margin: '8px 0', fontSize: 26 }}>🎉 Level Unlock!</h2>
            <p style={{ color: '#fff', fontSize: 16, margin: '0 0 20px' }}>{showLevelPopup === 'Gold' ? 'অভিনন্দন! তুমি এখন 👑 Gold Level' : 'অভিনন্দন! তুমি এখন 🥈 Silver Level'}</p>
            <button onClick={() => setShowLevelPopup(false)} style={{ background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', border: 'none', borderRadius: 999, padding: '12px 36px', fontSize: 16, fontWeight: 900, cursor: 'pointer' }}>ধন্যবাদ 🎉</button>
          </div>
        </div>
      )}
      {showNotifs && (
  <div className="notif-drop">
    <h3 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>🔔 নোটিফিকেশন <button onClick={() => setShowNotifs(false)} aria-label="বন্ধ করো" style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '50%', width: 30, height: 30, fontWeight: 900, cursor: 'pointer' }}>✕</button></h3>
    {notifs.length === 0 ? <EmptyState icon="🔔" title="কোনো নোটিফিকেশন নাই।" sub="নতুন কিছু হলেই এখানে জানানো হবে।" /> : notifs.map((n) => (
      <div key={n.id} className="notif-item" onClick={() => openNotification(n)}>
        <strong>{n.title}</strong>
        <p>{n.message}</p>
        <small>{new Date(n.created_at).toLocaleString('bn-BD')}</small>
      </div>
    ))}
  </div>
)}
      {menuOpen && (
        <div className="menu-overlay" onClick={() => setMenuOpen(false)}>
          <aside className="side-menu" onClick={e => e.stopPropagation()}>
            <div className="menu-heading">
              <strong>🪙 SottoEarn</strong>
              <button onClick={() => setMenuOpen(false)}>✕</button>
            </div>

            <div className="menu-user">
              <AvatarFrame src={profileAvatar} name={profileName} size={52} level={myLevel || 'Free'} verified={profileVerified} fallback="👤" />
              <div>
                <strong style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>{profileName || 'আমার অ্যাকাউন্ট'}{profileVerified && <BlueTick size={16} label />}</strong>
                <small>{session.user.email}</small>
              </div>
            </div>

            <nav className="menu-list">
              {menuItems.filter(item => item.page !== 'Admin' || userRole === 'admin' || userRole === 'moderator').map(item => (
                <button
                  key={item.page}
                  className={page === item.page ? 'selected' : ''}
                  onClick={() => {
                    setPage(item.page);
                    setMenuOpen(false);
                    if (item.page === 'Top') { loadTopEarners(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
                    if (item.page === 'Messages') { setChatTarget(null); loadMsgUnread(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
                  }}
                >
                  <span>{item.icon}</span>
                  {item.title}
                  {item.page === 'Messages' && msgUnread > 0 && <span style={{ background: '#dc2626', color: '#fff', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '1px 8px', marginLeft: 6 }}>{msgUnread}</span>}
                  <span className="menu-arrow">›</span>
                </button>
              ))}
            </nav>

            <button className="menu-logout" onClick={logout}>
              🚪 লগআউট
            </button>
          </aside>
        </div>
      )}

      <main className="earn-content">
        {page === 'Home' ? (
          <>
            {myLimit && (
              <section style={{ background: '#fef2f2', border: '2px solid #dc2626', borderRadius: 14, padding: 14, marginBottom: 12 }}>
                <h3 style={{ color: '#dc2626', margin: '0 0 6px' }}>🚫 তোমার অ্যাকাউন্ট Limited</h3>
                <p style={{ margin: '4px 0' }}>📌 কারণ: {myLimit.limited_reason || 'Admin decision'}</p>
                <p style={{ margin: '4px 0' }}>⏳ {myLimit.limited_until ? ('ঠিক হবে: ' + new Date(myLimit.limited_until).toLocaleString('bn-BD') + ' — মেয়াদ শেষ হলে নিজে থেকে ঠিক হয়ে যাবে') : 'স্থায়ী লিমিট — অ্যাডমিন না খুললে ঠিক হবে না'}</p>
                <p style={{ margin: '4px 0' }}>💸 লিমিট থাকা অবস্থায় Withdraw করা যাবে না।</p>
              </section>
            )}
            <section className="welcome">
              <h2>হ্যালো, {profileName ? profileName.trim().split(' ')[0] : 'আর্নার'}! 👋</h2>
              <p>আজই পুরস্কার আয় শুরু করুন।</p>
            </section>

            <section className="wallet-card">
              <span>মোট ব্যালেন্স</span>
              <h1>
  ৳ {(walletCoins / 10).toFixed(2)}
</h1>
              <p>{walletCoins} কয়েন</p>
              <small>১০ কয়েন = ৳১</small>
              <button onClick={() => setPage('Withdraw')}>
                এখন উত্তোলন করুন →
              </button>
            </section>

            {giftStatus && !giftStatus.claimed && !giftStatus.expired && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, padding: '16px', borderRadius: 18, background: 'linear-gradient(135deg,#7c2d12,#b45309 55%,#d97706)', border: '2px solid #facc15', boxShadow: '0 12px 28px rgba(217,119,6,.45)', color: '#fff' }}>
                <span style={{ fontSize: 36 }}>🎁</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: 17 }}>নতুন বছরের গিফট!</strong>
                  <small style={{ color: '#fef3c7', fontWeight: 700, fontSize: 13.5 }}>একটা বিজ্ঞাপন দেখলেই ২০ কয়েন ফ্রি — শুধু একবারই নেওয়া যাবে।</small>
                </span>
                <button onClick={claimNewYearGift} disabled={giftClaiming} style={{ padding: '12px 16px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#f59e0b,#fde68a,#facc15)', color: '#451a03', fontWeight: 900, fontSize: 15, cursor: 'pointer', whiteSpace: 'nowrap' }}>{giftClaiming ? '⏳...' : 'গিফট নাও'}</button>
              </div>
            )}
            {onlineUsers && (
              <button onClick={() => { setOpenOnline(null); setPage('Online'); window.scrollTo({ top: 0, behavior: 'smooth' }); loadOnlineUsers(); }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', background: 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid #0aa15f', borderRadius: 14, padding: '14px 16px', marginBottom: 12, cursor: 'pointer', textAlign: 'left', boxSizing: 'border-box' }}>
                <span style={{ color: '#a7f3d0', fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#22c55e', flexShrink: 0, display: 'inline-block' }}></span>{`এখন অনলাইন: ${onlineUsers.count} জন`}</span>
                <span style={{ color: '#a7f3d0', fontSize: 22, fontWeight: 800, lineHeight: 1 }}>›</span>
              </button>
            )}

            <div className="earning-stats">
              <div>
                <span>আজকের আয়</span>
                <h3>{todayCoins} কয়েন</h3>
              </div>
              <div>
                <span>মোট আয়</span>
                <h3>{totalCoins} কয়েন</h3>
              </div>
            </div>

            {reminderOn && checkin && !checkin.claimed_today && !reminderDismissed && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14, padding: '14px 16px', borderRadius: 18, background: 'linear-gradient(135deg,#451a03,#92400e 55%,#b45309)', border: '1.5px solid #facc15', boxShadow: '0 12px 28px rgba(146,64,14,.45)', color: '#fff' }}>
                <span style={{ fontSize: 30 }}>🎁</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: 15.5 }}>আজকের চেক-ইন বাকি!</strong>
                  <small style={{ color: '#fde68a', fontWeight: 700 }}>এখনই চেক-ইন করে ফ্রি কয়েন নাও।</small>
                </span>
                <button onClick={claimCheckin} disabled={checkinClaiming} style={{ padding: '10px 14px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#f59e0b,#fde68a,#facc15)', color: '#451a03', fontWeight: 900, cursor: 'pointer', whiteSpace: 'nowrap' }}>চেক-ইন করো</button>
                <button aria-label="পরে" onClick={() => { try { localStorage.setItem('sottoearn-reminder-dismissed', new Date().toDateString()); } catch (e) {} setReminderDismissed(true); }} style={{ padding: '10px 10px', borderRadius: 12, border: '1px solid rgba(255,255,255,.4)', background: 'transparent', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>পরে</button>
              </div>
            )}
            <CheckinCalendar status={checkin} claiming={checkinClaiming} onClaim={claimCheckin} msg={checkinMsg} />
            <div className="section-heading">
              <h3>আরও কয়েন আয় করুন</h3>
              <span>দেখুন</span>
            </div>

            <div className="feature-grid">
              {menuItems.filter(item => item.page !== 'Admin' || userRole === 'admin' || userRole === 'moderator').slice(1, 7).map(item => (
                <button
                  className="feature-card"
                  key={item.page}
                  onClick={() => setPage(item.page)}
                >
                  <span className="feature-icon">{item.icon}</span>
                  <strong style={{color:'#1a1a1a'}}>{item.title}</strong>
                  <small style={{color:'#333333'}}>এখন দেখুন</small>
                </button>))}
</div>
 
                      <section className="notice-card">
              <h3>📢 ঘোষণা</h3>
              <p>SottoEarn-এ স্বাগতম! আরও আয়ের সুযোগ শীঘ্রই আসছে।</p>
            </section>
            <WebNativeAd />
          </>
        ) : page === 'Feed' ? (
          <FeedPage session={session} userRole={userRole} profileAvatar={profileAvatar} profileName={profileName} profileVerified={profileVerified} myLevel={myLevel} />
        ) : (
          <section className="page-card">
            <button className="back-btn" onClick={() => setPage('Home')}>
              ← হোমে ফিরুন
            </button>
            {page !== 'Online' && page !== 'Feed' && (page === 'Profile' ? <div style={{ display: 'flex', justifyContent: 'center', margin: '16px auto 14px' }}><AvatarFrame src={profileAvatar} name={profileName} size={76} level={myLevel || 'Free'} verified={profileVerified} fallback="👤" /></div> : <div className="page-icon">{page === 'NotifDetail' ? '🔔' : (page === 'Messages' ? '📩' : (currentItem?.icon || '👤'))}</div>)}
            {page !== 'Feed' && <h2>{page === 'NotifDetail' ? '🔔 নোটিফিকেশন' : (page === 'Online' ? 'এখন অনলাইন' : (page === 'Messages' ? 'মেসেজ' : (currentItem?.title || page)))}</h2>}
            <p>
              {page === 'Tasks' && 'টাস্ক সম্পূর্ণ করুন এবং কয়েন আয় করুন।'}
              {page === 'Services' && 'কয়েন দিয়ে সার্ভিস অর্ডার করো।'}
              {page === 'Shopping' && 'টাকা দিয়ে পণ্য কিনুন।'}
              {page === 'Games' && 'গেম খেলুন এবং পুরস্কার সংগ্রহ করুন।'}
              {page === 'Spin' && 'চাকা ঘুরিয়ে কয়েন জেতার সুযোগ নিন।'}
              {page === 'Bonus' && 'দৈনিক বোনাস পুরস্কার এখানে দেখা যাবে।'}
              {page === 'Referral' && 'বন্ধুদের আমন্ত্রণ জানান এবং রেফারেল পুরস্কার আয় করুন।'}
              {page === 'Withdraw' && 'আপনার উপলব্ধ ব্যালেন্স উত্তোলন করুন।'}
             {page === 'Wallet' && 'ব্যালেন্স দেখো, টাকা জমা করো বা উত্তোলন করো।'}
{page === 'Deposit' && 'বিকাশ / নগদ Transaction ID দিয়ে টাকা জমা করো।'} {page === 'Support' && 'সাহায্যের জন্য আমাদের সাপোর্ট টিমের সাথে যোগাযোগ করুন।'}
              {page === 'Profile' && session.user.email}
              {page === 'NotifDetail' && 'নোটিফিকেশনের পুরো বিবরণ।'}
              {page === 'Online' && (onlineUsers ? `এখন ${onlineUsers.count} জন অনলাইন আছেন। কারো কার্ডে ক্লিক করলে তার প্রোফাইল দেখা যাবে।` : 'অনলাইন তালিকা লোড হচ্ছে...')}
              {page === 'Top' && 'সবচেয়ে বেশি আয় করা ইউজারদের ranking। ১০০০ টাকার বেশি আয় করলেই 🏆 Top badge!'}
              {page === 'TopGifters' && 'সবচেয়ে বেশি গিফট দেওয়া ইউজারদের ranking। পোস্টে গিফট দিয়ে টপে ওঠো!'}
              {page === 'Messages' && 'অন্য ইউজারদের সাথে মেসেজ করো।'}
              {page === 'Settings' && 'তোমার সেটিংস বদলাও।'}
              {page === 'Faq' && 'সাধারণ প্রশ্নের উত্তর এখানে পাবে।'}
              {page === 'Terms' && 'SottoEarn ব্যবহারের নিয়ম ও গোপনীয়তা নীতি।'}
              {page === 'Contact' && 'স্পন্সরশিপ, বিজ্ঞাপন বা ব্যবসায়িক কাজের জন্য আমাদের ইমেইল করুন।'}
              {page === 'Leaderboard' && 'সেশ ৭ দিনে সবচেয়ে বেশি আয় করা ইউজাররা।'}
              {page === 'Monetization' && 'পোস্ট মনিটাইজেশন স্ট্যাটাস ও অ্যানালিটিক্স।'}
              
            </p>

            {page === 'Online' && (
              <div style={{ marginTop: 16 }}>
                {(!onlineUsers || onlineUsers.users.length === 0) ? (
                  <div style={{ background: 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid #0aa15f', borderRadius: 16, padding: '28px 16px', textAlign: 'center' }}>
                    <p style={{ color: '#a7f3d0', fontWeight: 800, fontSize: 16, margin: 0 }}>এখন কেউ অনলাইন নেই</p>
                    <p style={{ color: '#6ee7b7', fontSize: 13, margin: '6px 0 0' }}>কেউ অ্যাপে এলেই এখানে দেখা যাবে।</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {onlineUsers.users.map((u, i) => {
                      const actLabel = { game_reward: '🎮 গেম খেলছে', task_reward: '📋 টাস্ক করছে', task_approve: '📋 টাস্ক করছে', video_ad: '🎬 ভিডিও অ্যাড দেখছে', spin: '🎡 লাকি স্পিন', lucky_spin: '🎡 লাকি স্পিন', daily_bonus: '🎁 ডেইলি বোনাস', referral: '👥 রেফারেল', referral_bonus: '👥 রেফারেল', active: 'অ্যাপে আছে' }[u.activity] || 'অ্যাপে আছে';
                      const isOpen = openOnline && openOnline.idx === i;
                      return (
                        <div key={i}>
                          <button onClick={() => setOpenOnline(isOpen ? null : { idx: i, user: u, actLabel })} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', background: isOpen ? 'linear-gradient(135deg,#065f46,#0aa15f)' : 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid #0aa15f', borderRadius: 16, padding: '12px 14px', cursor: 'pointer', textAlign: 'left', boxSizing: 'border-box', boxShadow: '0 4px 14px rgba(4,35,26,0.25)' }}>
                            <span style={{ position: 'relative', width: 52, height: 52, flexShrink: 0 }}>
                              <AvatarFrame src={u.avatar} name={u.name} size={52} level={u.level} verified={u.is_verified} />
                              <span style={{ position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, borderRadius: '50%', background: '#22c55e', border: '3px solid #065f46' }}></span>
                            </span>
                            <span style={{ flex: 1, minWidth: 0 }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: '#fff', fontSize: 16, fontWeight: 800 }}>{u.name}</span>{u.is_verified && <BlueTick />}{u.level === 'Crown'
                                ? <span style={{ background: 'linear-gradient(135deg,#7c3aed,#facc15)', color: '#fff', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>👑 Crown</span>
                                : u.level === 'Gold'
                                ? <span style={{ background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>👑 Gold</span>
                                : u.level === 'Silver'
                                ? <span style={{ background: 'linear-gradient(135deg,#9ca3af,#e5e7eb)', color: '#1f2937', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>🥈 Silver</span>
                                : null}{u.top_badge && <span style={{ background: 'linear-gradient(135deg,#7c3aed,#db2777)', color: '#fff', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>🏆 Top</span>}</span>
                              <span style={{ display: 'block', color: '#a7f3d0', fontSize: 13, fontWeight: 700, marginTop: 2 }}>{actLabel} · 👥 {toBnNum(u.follower_count || 0)} ফলোয়ার</span>
                              <span style={{ display: 'block', color: '#6ee7b7', fontSize: 12, marginTop: 2 }}>{u.minutes_ago > 0 ? `${u.minutes_ago} মিনিট আগে active` : 'এইমাত্র active'}</span>
                            </span>
                            <span style={{ color: '#a7f3d0', fontSize: 20, fontWeight: 800 }}>{isOpen ? '⌄' : '›'}</span>
                          </button>
                          {isOpen && (
                            <div style={{ marginTop: 10, background: '#1e1f22', borderRadius: 16, overflow: 'hidden', border: '1px solid #3f4147', boxShadow: '0 8px 24px rgba(0,0,0,0.35)' }}>
                              <div style={{ height: 64, background: 'linear-gradient(135deg,#0aa15f,#f59e0b)', position: 'relative' }}>
                                <button onClick={() => setOpenOnline(null)} aria-label="Close" style={{ position: 'absolute', top: 8, right: 10, background: 'rgba(0,0,0,0.45)', color: '#fff', border: 'none', borderRadius: '50%', width: 28, height: 28, fontSize: 14, cursor: 'pointer', lineHeight: 1 }}>✕</button>
                              </div>
                              <div style={{ padding: '0 18px 18px' }}>
                                <span style={{ position: 'relative', display: 'block', width: 84, height: 84, marginTop: -42 }}>
                                  <AvatarFrame src={u.avatar} name={u.name} size={84} level={u.level} verified={u.is_verified} />
                                  <span style={{ position: 'absolute', right: 4, bottom: 4, width: 18, height: 18, borderRadius: '50%', background: '#22c55e', border: '3px solid #1e1f22' }}></span>
                                </span>
                                <h4 style={{ color: '#fff', margin: '10px 0 2px', fontSize: 22, display: 'flex', alignItems: 'center', gap: 6 }}>{u.name}{u.is_verified && <BlueTick size={19} label />}</h4>
                                <p style={{ color: '#23a55a', margin: '0 0 8px', fontSize: 13, fontWeight: 700 }}><span style={{ width: 9, height: 9, borderRadius: '50%', background: '#22c55e', display: 'inline-block', marginRight: 6 }}></span>Online {u.level === 'Crown'
                                  ? <span style={{ background: 'linear-gradient(135deg,#7c3aed,#facc15)', color: '#fff', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px', marginLeft: 6 }}>👑 Crown</span>
                                  : u.level === 'Gold'
                                  ? <span style={{ background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px', marginLeft: 6 }}>👑 Gold</span>
                                  : u.level === 'Silver'
                                  ? <span style={{ background: 'linear-gradient(135deg,#9ca3af,#e5e7eb)', color: '#1f2937', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px', marginLeft: 6 }}>🥈 Silver</span>
                                  : null}{u.top_badge && <span style={{ background: 'linear-gradient(135deg,#7c3aed,#db2777)', color: '#fff', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px', marginLeft: 6 }}>🏆 Top</span>}</p>
                                <div style={{ background: '#2b2d31', borderRadius: 12, padding: '12px 14px' }}>
                                  <p style={{ color: '#dbdee1', margin: 0, fontSize: 14 }}>{`এখন: ${actLabel}`}</p>
                                  <p style={{ color: '#949ba4', margin: '4px 0 0', fontSize: 12 }}>{u.minutes_ago > 0 ? `${u.minutes_ago} মিনিট আগে active` : 'এইমাত্র active'}</p>
                                  <p style={{ color: '#949ba4', margin: '4px 0 0', fontSize: 12 }}>{(u.joined_days ?? 0) > 0 ? `📅 ${u.joined_days} দিন আগে join করেছে` : '📅 আজই join করেছে'} · 👥 {toBnNum(u.follower_count || 0)} ফলোয়ার</p>
                                </div>
                                {u.user_id && u.user_id !== session.user.id && (
                                  <div style={{ display: 'flex', gap: 10, marginTop: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                                    <FollowButton userId={u.user_id} following={u.is_following} count={u.follower_count || 0} />
                                    {u.messages_enabled === false ? (
                                      <button disabled style={{ flex: 1, minWidth: 140, padding: '11px 16px', borderRadius: 999, border: '1px solid #4b5563', background: '#374151', color: '#d1d5db', fontSize: 14.5, fontWeight: 900, cursor: 'not-allowed', opacity: 0.85 }}>🔕 মেসেজ বন্ধ</button>
                                    ) : (
                                      <button onClick={() => { setChatTarget({ user_id: u.user_id, name: u.name, avatar: u.avatar, level: u.level, messages_enabled: u.messages_enabled, is_verified: u.is_verified }); setPage('Messages'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} style={{ flex: 1, minWidth: 140, padding: '11px 16px', borderRadius: 999, border: 'none', background: 'linear-gradient(135deg,#059669,#0aa15f)', color: '#fff', fontSize: 14.5, fontWeight: 900, cursor: 'pointer', boxShadow: '0 4px 14px rgba(10,161,95,0.4)' }}>💬 মেসেজ পাঠাও</button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {page === 'Top' && (
              <div style={{ marginTop: 16 }}>
                <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 800, fontSize: 13, margin: '0 0 10px' }}>🔄 প্রতি ১ মিনিটে update হয়{topUpdatedAt ? ' · শেষ update: ' + topUpdatedAt.toLocaleTimeString('bn-BD') : ''}</p>
                {(!topEarners || topEarners.length === 0) ? (
                  <div style={{ background: 'linear-gradient(135deg,#2e1065,#7c3aed)', border: '1px solid #a78bfa', borderRadius: 16, padding: '22px 16px', textAlign: 'center' }}>
                    <div style={{ fontSize: 34, marginBottom: 6 }}>🏆</div>
                    <p style={{ color: '#ede9fe', fontWeight: 800, fontSize: 15, margin: 0 }}>Ranking লোড হচ্ছে...</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {topEarners.map((e, i) => (
                      <div key={i}>
                      <div onClick={() => loadTopDetail(e.rank || (i + 1))} style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', background: i === 0 ? 'linear-gradient(135deg,#451a03,#b45309)' : i === 1 ? 'linear-gradient(135deg,#1f2937,#4b5563)' : i === 2 ? 'linear-gradient(135deg,#431407,#9a3412)' : 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid ' + (i < 3 ? '#f59e0b' : '#0aa15f'), borderRadius: 16, padding: '10px 14px', boxSizing: 'border-box', boxShadow: '0 4px 14px rgba(4,35,26,0.25)' }}>
                        <span style={{ width: 38, textAlign: 'center', fontSize: i < 3 ? 26 : 16, fontWeight: 900, color: '#fde68a', flexShrink: 0 }}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '#' + (i + 1)}</span>
                        <AvatarFrame src={e.avatar} name={e.name} size={44} level={e.level} verified={e.is_verified} blur />
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}><span style={{ color: '#fff', fontSize: 15, fontWeight: 800 }}>{(e.name || 'ই').charAt(0) + '***'}</span>{e.is_verified && <BlueTick />}{e.level === 'Gold'
                            ? <span style={{ background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>👑 Gold</span>
                            : e.level === 'Silver'
                            ? <span style={{ background: 'linear-gradient(135deg,#9ca3af,#e5e7eb)', color: '#1f2937', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>🥈 Silver</span>
                            : <span style={{ background: 'rgba(255,255,255,0.16)', color: '#d1d5db', fontSize: 11, fontWeight: 800, borderRadius: 999, padding: '2px 9px' }}>Free</span>}{e.top_badge && <span style={{ background: 'linear-gradient(135deg,#7c3aed,#db2777)', color: '#fff', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>🏆 Top</span>}</span>
                          <span style={{ display: 'block', color: '#a7f3d0', fontSize: 12, fontWeight: 700, marginTop: 2 }}>👥 {toBnNum(e.follower_count || 0)} ফলোয়ার · মোট আয় · বিস্তারিত দেখতে ক্লিক করো</span>
                        </span>
                        <span style={{ color: '#fde68a', fontSize: 17, fontWeight: 900, flexShrink: 0 }}>{'৳' + (e.total_income_coin / 10).toLocaleString('en-US', { maximumFractionDigits: 1 })}</span>
                        <span style={{ color: '#a7f3d0', fontSize: 20, fontWeight: 800, flexShrink: 0 }}>{topDetail && topDetail.rank === (e.rank || (i + 1)) ? '⌄' : '›'}</span>
                      </div>
                      {topDetail && topDetail.rank === (e.rank || (i + 1)) && (
                        <div style={{ marginTop: 8, background: 'linear-gradient(135deg,#04231a,#064e3b)', border: '1px solid #f59e0b', borderRadius: 16, padding: '14px 16px', boxSizing: 'border-box', boxShadow: '0 8px 24px rgba(4,35,26,0.35)' }}>
                          {topDetail.loading ? (
                            <p style={{ color: '#a7f3d0', fontWeight: 800, fontSize: 14, margin: 0, textAlign: 'center' }}>বিস্তারিত লোড হচ্ছে...</p>
                          ) : topDetail.error || !topDetail.data ? (
                            <p style={{ color: '#fca5a5', fontWeight: 800, fontSize: 14, margin: 0, textAlign: 'center' }}>বিস্তারিত লোড হয়নি, আবার ক্লিক করো</p>
                          ) : (
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <AvatarFrame src={topDetail.data.avatar} name={topDetail.data.name} size={52} level={topDetail.data.level} verified={topDetail.data.is_verified} blur />
                                <span style={{ flex: 1, minWidth: 0 }}>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}><span style={{ color: '#fff', fontSize: 17, fontWeight: 900 }}>{(topDetail.data.name || 'ই').charAt(0) + '***'}</span>{topDetail.data.is_verified && <BlueTick size={18} label />}{topDetail.data.level === 'Gold'
                                    ? <span style={{ background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>👑 Gold</span>
                                    : topDetail.data.level === 'Silver'
                                    ? <span style={{ background: 'linear-gradient(135deg,#9ca3af,#e5e7eb)', color: '#1f2937', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>🥈 Silver</span>
                                    : <span style={{ background: 'rgba(255,255,255,0.16)', color: '#d1d5db', fontSize: 11, fontWeight: 800, borderRadius: 999, padding: '2px 9px' }}>Free</span>}{topDetail.data.top_badge && <span style={{ background: 'linear-gradient(135deg,#7c3aed,#db2777)', color: '#fff', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>🏆 Top</span>}</span>
                                  <span style={{ display: 'block', color: '#a7f3d0', fontSize: 13, fontWeight: 700, marginTop: 2 }}>মোট আয়: <span style={{ color: '#fde68a', fontWeight: 900 }}>{'৳' + (topDetail.data.total_income_coin / 10).toLocaleString('en-US', { maximumFractionDigits: 1 })}</span></span>
                                </span>
                                <button onClick={() => setTopDetail(null)} aria-label="Close" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', border: 'none', borderRadius: '50%', width: 30, height: 30, fontSize: 14, cursor: 'pointer', lineHeight: 1, flexShrink: 0 }}>✕</button>
                              </div>
                              {topDetail.data.user_id && topDetail.data.user_id !== session.user.id && (<div style={{ marginTop: 12 }}><FollowButton userId={topDetail.data.user_id} following={topDetail.data.is_following} count={topDetail.data.follower_count || 0} /></div>)}
                              <h4 style={{ color: '#fde68a', margin: '16px 0 8px', fontSize: 15 }}>কিভাবে আয় করেছে</h4>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {(() => {
                                  const bd = {};
                                  (topDetail.data.breakdown || []).forEach((x) => { bd[x.source] = (bd[x.source] || 0) + Number(x.coins || 0); });
                                  const rows = ['game', 'task', 'video_ad', 'referral', 'daily_bonus', 'spin'].map((s) => ({ source: s, coins: bd[s] || 0 }));
                                  if ((bd.other || 0) > 0) rows.push({ source: 'other', coins: bd.other });
                                  rows.sort((a, b) => b.coins - a.coins);
                                  return rows;
                                })().map((b, bi) => {
                                  const srcLabel = { game: '🎮 গেম খেলে আয়', task: '📋 টাস্ক করে আয়', video_ad: '🎬 ভিডিও অ্যাড দেখে আয়', referral: '👥 রেফার করে আয়', daily_bonus: '🎁 ডেইলি বোনাস থেকে আয়', spin: '🎡 লাকি স্পিন থেকে আয়', other: '✨ অন্যান্য আয়' }[b.source] || '✨ অন্যান্য আয়';
                                  const pct = b.coins > 0 && topDetail.data.total_income_coin > 0 ? Math.max(3, Math.round((b.coins / topDetail.data.total_income_coin) * 100)) : 0;
                                  return (
                                    <div key={b.source} style={{ opacity: b.coins > 0 ? 1 : 0.55 }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                        <span style={{ color: '#ecfdf5', fontSize: 13, fontWeight: 700 }}>{srcLabel}</span>
                                        <span style={{ color: '#fde68a', fontSize: 13, fontWeight: 900, flexShrink: 0 }}>{b.coins.toLocaleString('en-US')} কয়েন · {'৳' + (b.coins / 10).toLocaleString('en-US', { maximumFractionDigits: 1 })}</span>
                                      </div>
                                      <div style={{ height: 8, background: 'rgba(255,255,255,0.14)', borderRadius: 999, marginTop: 4, overflow: 'hidden' }}>
                                        <div style={{ height: '100%', width: pct + '%', background: 'linear-gradient(90deg,#0aa15f,#f59e0b)', borderRadius: 999 }}></div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                              <h4 style={{ color: '#fde68a', margin: '16px 0 8px', fontSize: 15 }}>💸 পেমেন্ট ইতিহাস</h4>
                              {(!topDetail.data.payments || topDetail.data.payments.length === 0) ? (
                                <p style={{ color: '#a7f3d0', fontSize: 13, fontWeight: 700, margin: 0 }}>এখনো পেমেন্ট নেয়নি</p>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  {topDetail.data.payments.map((pay, pi) => (
                                    <div key={pi} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: '8px 12px' }}>
                                      <span style={{ color: '#ecfdf5', fontSize: 13, fontWeight: 800 }}>{pay.method}</span>
                                      <span style={{ color: '#a7f3d0', fontSize: 12 }}>{pay.created_at ? new Date(pay.created_at).toLocaleDateString('en-GB') : ''}</span>
                                      <span style={{ color: '#fde68a', fontSize: 14, fontWeight: 900 }}>{'৳' + Number(pay.amount_taka).toLocaleString('en-US')}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {page === 'Tasks' && (
            <div>
  <h2>টাকা আয় করুন - টাস্ক</h2>
  <p>টাস্ক সম্পূর্ণ করুন এবং কয়েন আয় করুন!</p>

  {!(tasksChecked && tgDone && ttDone && tlDone && orderTasks.length === 0) && (<div className="task-list">

    <div className="task-item">
      <div>
        <h3>📺 ভিডিও বিজ্ঞাপন দেখুন</h3>
        <p>বিজ্ঞাপন দেখুন এবং পুরস্কার আয় করুন।</p>
        <strong>+১ কয়েন</strong>
      </div>
      <button onClick={handleVideoAd} disabled={videoAd.status !== 'idle'}>
  {videoAd.status === 'idle' ? '▶ ভিডিও দেখুন' : videoAd.status === 'waiting' ? `⏳ ${videoAd.secs} সেকেন্ড...` : videoAd.status === 'claiming' ? '⏳...' : '✅ ১ কয়েন পেলে!'}
</button>
</div>{tasksChecked && !tgDone && (<div className="task-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
  <div>
    <h3><span style={{ display: 'inline-flex', width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(180deg,#37aee2,#1e96c8)', alignItems: 'center', justifyContent: 'center', verticalAlign: '-7px', marginRight: 6 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="#fff"><path d="M21.9 4.6 18.8 19.3c-.2 1-.8 1.3-1.7.8l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.8L18 6.9c.4-.3-.1-.5-.6-.2L6.6 13.5 2 12.1c-1-.3-1-1 .2-1.5L20.4 3.6c.8-.3 1.6.2 1.5 1z"/></svg></span>টেলিগ্রাম জয়েন</h3>
    <p>আমাদের টেলিগ্রাম চ্যানেলে জয়েন করো, জয়েনের স্ক্রিনশট দাও — অ্যাডমিন অ্যাপ্রুভ করলে ১ কয়েন পাবে।</p>
    <strong>+১ কয়েন</strong>
  </div>
<div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
    <button onClick={() => window.open('https://t.me/sottoearn', '_blank')}>
      <span style={{ display: 'inline-flex', width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(180deg,#37aee2,#1e96c8)', alignItems: 'center', justifyContent: 'center', verticalAlign: '-7px', marginRight: 6 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="#fff"><path d="M21.9 4.6 18.8 19.3c-.2 1-.8 1.3-1.7.8l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.8L18 6.9c.4-.3-.1-.5-.6-.2L6.6 13.5 2 12.1c-1-.3-1-1 .2-1.5L20.4 3.6c.8-.3 1.6.2 1.5 1z"/></svg></span>টেলিগ্রাম জয়েন করো
    </button>
    <label style={{ display: 'block', textAlign: 'center', padding: '10px', borderRadius: '12px', background: '#fff', color: '#111', fontWeight: '700', cursor: 'pointer' }}>
      {tgFile ? '✅ স্ক্রিনশট বাছাই হয়েছে' : '📷 স্ক্রিনশট বাছাই করো'}
      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setTgFile(e.target.files?.[0] || null)} />
    </label>
    <button onClick={submitTelegramJoin} disabled={tgLoading || tgDone}>
      {tgDone ? '✅ জমা হয়েছে' : tgLoading ? '⏳...' : '📤 প্রমাণ জমা দাও'}
    </button>
    {tgMsg && <p>{tgMsg}</p>}
  </div>
</div>)}

{tasksChecked && !ttDone && (<div className="task-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
  <div>
    <h3><span style={{ display: 'inline-flex', width: 26, height: 26, borderRadius: 7, background: '#000', alignItems: 'center', justifyContent: 'center', verticalAlign: '-7px', marginRight: 6 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg></span>টিকটক ফলো</h3>
    <p>আমাদের টিকটক @sottoearn ফলো করো, ফলো করার স্ক্রিনশট দাও — অ্যাডমিন অ্যাপ্রুভ করলে ২ কয়েন পাবে।</p>
    <strong>+২ কয়েন</strong>
  </div>
<div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
    <button onClick={() => window.open('https://www.tiktok.com/@sottoearn', '_blank')}>
      <span style={{ display: 'inline-flex', width: 26, height: 26, borderRadius: 7, background: '#000', alignItems: 'center', justifyContent: 'center', verticalAlign: '-7px', marginRight: 6 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg></span>টিকটক ফলো করো
    </button>
    <label style={{ display: 'block', textAlign: 'center', padding: '10px', borderRadius: '12px', background: '#fff', color: '#111', fontWeight: '700', cursor: 'pointer' }}>
      {ttFile ? '✅ স্ক্রিনশট বাছাই হয়েছে' : '📷 স্ক্রিনশট বাছাই করো'}
      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setTtFile(e.target.files?.[0] || null)} />
    </label>
    <button onClick={submitTikTokFollow} disabled={ttLoading || ttDone}>
      {ttDone ? '✅ জমা হয়েছে' : ttLoading ? '⏳...' : '📤 প্রমাণ জমা দাও'}
    </button>
    {ttMsg && <p>{ttMsg}</p>}
  </div>
</div>)}

{tasksChecked && !tlDone && (
<div className="task-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
  <div>
    <h3><span style={{ display: 'inline-flex', width: 26, height: 26, borderRadius: 7, background: '#000', alignItems: 'center', justifyContent: 'center', verticalAlign: '-7px', marginRight: 6 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg></span>টিকটক ভিডিও লাইক</h3>
    <p>এই টিকটক ভিডিওটা লাইক করো, লাইক করার স্ক্রিনশট দাও — অ্যাডমিন অ্যাপ্রুভ করলে ১ কয়েন পাবে।</p>
    <strong>+১ কয়েন</strong>
  </div>
<div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
    <button onClick={() => window.open('https://vm.tiktok.com/ZSGT7Hw8j/', '_blank')}>
      <span style={{ display: 'inline-flex', width: 26, height: 26, borderRadius: 7, background: '#000', alignItems: 'center', justifyContent: 'center', verticalAlign: '-7px', marginRight: 6 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg></span>টিকটক ভিডিও লাইক করো
    </button>
    <label style={{ display: 'block', textAlign: 'center', padding: '10px', borderRadius: '12px', background: '#fff', color: '#111', fontWeight: '700', cursor: 'pointer' }}>
      {tlFile ? '✅ স্ক্রিনশট বাছাই হয়েছে' : '📷 স্ক্রিনশট বাছাই করো'}
      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setTlFile(e.target.files?.[0] || null)} />
    </label>
    <button onClick={submitTikTokLike} disabled={tlLoading || tlDone}>
      {tlDone ? '✅ জমা হয়েছে' : tlLoading ? '⏳...' : '📤 প্রমাণ জমা দাও'}
    </button>
    {tlMsg && <p>{tlMsg}</p>}
  </div>
</div>)}

    {!(tgDone && ttDone && tlDone) && (<>
<div className="task-item">
      <div>
        <h3>📱 অ্যাপ ইনস্টল</h3>
        <p>অ্যাপ ইনস্টল করুন এবং প্রয়োজনীয় টাস্ক সম্পূর্ণ করুন।</p>
        <strong>+৫০ কয়েন</strong>
      </div>
      <button disabled>শীঘ্রই আসছে</button>
    </div>

    <div className="task-item">
      <div>
        <h3>📝 সার্ভে সম্পূর্ণ করুন</h3>
        <p>সার্ভের উত্তর দিন এবং কয়েন আয় করুন।</p>
        <strong>+৩০ কয়েন</strong>
      </div>
      <button disabled>শীঘ্রই আসছে</button>
    </div>

    <div className="task-item" style={{ background: 'linear-gradient(135deg,#7c3aed,#db2777)', color: '#fff' }}>
      <div>
        <h3>🎯 দৈনিক চ্যালেঞ্জ</h3>
        <p>দৈনিক চ্যালেঞ্জ সম্পূর্ণ করুন।</p>
        <strong>+২০ কয়েন</strong>
      </div>
      <button disabled>শীঘ্রই আসছে</button>
    </div>

  </>)}
  </div>)}
{tasksChecked && tgDone && ttDone && tlDone && orderTasks.length === 0 && (<div className="task-item" style={{ flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '28px 16px' }}><h3>🎉 এখন আর কোনো টাস্ক নেই</h3><p>সব টাস্ক শেষ! নতুন টাস্ক এলে এখানে দেখাবে।</p></div>)}
{!(tasksChecked && tgDone && ttDone && tlDone && orderTasks.length === 0) && (<div className="order-tasks">
  <h3 className="order-tasks-title">🛍️ অর্ডার টাস্ক — কাজ করে কয়েন আয় করুন</h3>
  {workMsg && <p>{workMsg}</p>}
  {orderTasks.length === 0 && <p>এখন কোনো অর্ডার টাস্ক নাই।</p>}
  {orderTasks.map((t) => (
    <div className="order-task-item" key={t.id}>
      <strong>{t.platform} {t.service} — {t.worker_reward} কয়েন</strong>
      <p>🔗 <a href={t.link} target="_blank" rel="noreferrer">{t.link}</a></p>
      {t.social_name && <p>📛 {t.social_name}</p>}
      <p>বাকি: {t.remaining} টি</p><p>✅ হয়েছে: {t.units_done}/{t.quantity} টি</p>
<div style={{ background: 'rgba(255,255,255,.3)', borderRadius: '999px', height: '8px', overflow: 'hidden', margin: '6px 0' }}>
  <div style={{ width: `${t.quantity > 0 ? Math.round((t.units_done / t.quantity) * 100) : 0}%`, background: '#fbbf24', height: '100%', borderRadius: '999px' }}></div>
</div>
      <a href={t.link} target="_blank" rel="noreferrer">🔗 লিংক খুলুন</a>
      {workTaskId === t.id ? (
        <div>
          <input value={workProof} onChange={(e) => setWorkProof(e.target.value)} placeholder="প্রমাণ লিখো (যেমন: Done)" /><input type="file" accept="image/*" onChange={(e) => setWorkFile(e.target.files[0] || null)} />
          <button onClick={() => submitOrderWork(t.id)}>✅ জমা দিন</button>
        </div>
      ) : (
      <button onClick={() => { setWorkTaskId(t.id); setWorkProof(''); setWorkFile(null); }}>✅ কাজ করবো</button>
      )}
    </div>
  ))}
</div>)}
   </div>
            )} {page === 'Games' && (
<MoreGames onExit={() => setPage('Home')} />
)}{page === 'Spin' && (
  <LuckySpin onWalletUpdated={refreshWallet} />
)}{page === 'Bonus' && (
  <CheckinCalendar status={checkin} claiming={checkinClaiming} onClaim={claimCheckin} msg={checkinMsg} />
)}{page === 'Referral' && (
  <Referral />
)}{page === 'Admin' && (
  <AdminPanel userRole={userRole} />
)}{page === 'Wallet' && (<>
  <div className="wallet-card">
  <span style={{ color: '#ecfdf5', fontWeight: 800 }}>মোট ব্যালেন্স</span>
  <h1>৳ {(walletCoins / 10).toFixed(2)}</h1>
  <p style={{ color: '#fef9c3', fontWeight: 900, fontSize: 19 }}>🪙 {walletCoins} কয়েন</p>
  <small style={{ color: '#d1fae5', fontWeight: 800 }}>১০ কয়েন = ৳১</small>
</div><div className="wallet-options">
    <button className="wallet-option wallet-option-deposit" onClick={() => setPage('Deposit')}>
      💰 ডিপোজিট
      <span>বিকাশ / নগদে টাকা জমা করো</span>
    </button>
    <button className="wallet-option wallet-option-withdraw" onClick={() => setPage('Withdraw')}>
      💸 উত্তোলন
      <span>ব্যালেন্স উত্তোলন করো</span>
    </button>
  </div>
  <div style={{ background: 'linear-gradient(135deg,#022c22,#065f46)', border: '2px solid #f5b301', borderRadius: 18, padding: 16, color: '#fff', textAlign: 'center', boxShadow: '0 10px 24px rgba(6,95,58,.35)', marginTop: 14 }}>
    <div style={{ fontSize: 26 }}>🛡️</div>
    <div style={{ fontWeight: 900, fontSize: 17, color: '#fef9c3', lineHeight: 1.5 }}>বেশি টাকার লোভ দেখানো সাইটগুলো ভুয়া — ওরা পে করে না!</div>
    <div style={{ marginTop: 8, color: '#a7f3d0', fontWeight: 800, lineHeight: 1.6 }}>SottoEarn বিশ্বাসের সাইট ✅ আয় কম, কিন্তু সত্যি আয় — প্রতিটা পেমেন্ট আসল।</div>
  </div>
  <CoinGraph />
  <div style={{ background: '#0f172a', borderRadius: 20, padding: 16, marginTop: 18 }}>
    <div style={{ fontWeight: 900, fontSize: 18, color: '#fde68a', marginBottom: 12 }}>✦ উত্তোলনের ইতিহাস</div>
    {myWds.length === 0 ? <EmptyState icon="💸" title="এখনো কোনো উত্তোলন নাই।" sub="কয়েন জমলেই প্রথম উত্তোলন এখানে দেখা যাবে।" /> : myWds.map((w, wi) => (
      <div key={w.id} onClick={() => setOpenWd(openWd === w.id ? null : w.id)} style={{ background: 'linear-gradient(135deg,#1e293b,#334155)', border: wi === 0 ? '1px solid #f5b301' : '1px solid #334155', borderRadius: 20, padding: 16, color: '#fff', marginBottom: 10, boxShadow: '0 12px 28px rgba(0,0,0,.35)', cursor: 'pointer' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0, overflow: 'hidden', padding: 6, boxSizing: 'border-box' }}>{w.method === 'Binance' ? <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Binance_logo.svg/250px-Binance_logo.svg.png" alt="Binance" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : w.method === 'bKash' ? <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/BKash_Logo_%28bangla%29.svg/250px-BKash_Logo_%28bangla%29.svg.png" alt="bKash" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : w.method === 'Nagad' ? <img src="https://images.seeklogo.com/logo-png/35/1/nagad-logo-png_seeklogo-355240.png" alt="Nagad" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : '📲'}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 900 }}>{w.method}</div>
            <div style={{ color: '#94a3b8', fontSize: 13 }}>{new Date(w.created_at).toLocaleString('bn-BD')}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: wi === 0 ? '#fde68a' : '#fff' }}>৳{Number(w.amount_taka).toLocaleString('en-US')}</div>
            <div style={{ color: w.status === 'approved' ? '#4ade80' : w.status === 'rejected' ? '#f87171' : '#fbbf24', fontWeight: 900, fontSize: 12 }}>{w.status === 'approved' ? '✅ পেইড / অনুমোদিত' : w.status === 'rejected' ? '❌ বাতিল' : '⏳ রিভিউ চলছে'}</div>
          </div>
        </div>
        {openWd === w.id && (
          <div style={{ marginTop: 14, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.14)', borderRadius: 14, padding: 14, display: 'grid', gap: 8, fontSize: 14 }}>
            <div>💸 <b>পরিমাণ:</b> ৳{Number(w.amount_taka).toLocaleString('en-US')}</div>
            <div>🏦 <b>মাধ্যম:</b> {w.method}</div>
            <div>{w.method === 'Binance' ? '🆔' : '📱'} <b>{w.method === 'Binance' ? 'Binance UID / Email' : 'নম্বর'}:</b> {w.number || '—'}</div>
            <div>📅 <b>Request দিয়েছো:</b> {new Date(w.created_at).toLocaleString('bn-BD')}</div>
            <div>📌 <b>Status:</b> {w.status === 'approved' ? '✅ পেইড / অনুমোদিত' : w.status === 'rejected' ? '❌ বাতিল' : '⏳ রিভিউ চলছে'}</div>
            <div>🧾 <b>Request ID:</b> {String(w.id).slice(0, 8)}</div>
          </div>
        )}
      </div>
    ))}
  </div>
</>)}{page === 'Deposit' && (
  <Deposit onWalletUpdated={refreshWallet} />)}{page === 'Withdraw' && (
  <div className="withdraw-form">
    <div className="wd-balance">
      <span>তোমার ব্যালেন্স</span>
      <h2>৳ {(walletCoins / 10).toFixed(2)}</h2>
      <p>{walletCoins} কয়েন</p>
      <small>১০ কয়েন = ৳১ • ফি ২%</small>
    </div>
    <h3>মাধ্যম বাছো</h3>
    <div className="wd-methods">
      <button className={wdMethod === 'bKash' ? 'wd-method selected' : 'wd-method'} onClick={() => setWdMethod('bKash')}>
        <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/BKash_Logo_%28bangla%29.svg/250px-BKash_Logo_%28bangla%29.svg.png" alt="bKash" />
        <span>bKash</span>
      </button>
      <button className={wdMethod === 'Nagad' ? 'wd-method selected' : 'wd-method'} onClick={() => setWdMethod('Nagad')}>
        <img src="https://images.seeklogo.com/logo-png/35/1/nagad-logo-png_seeklogo-355240.png" alt="Nagad" />
        <span>Nagad</span>
      </button>
      <button className={wdMethod === 'Mobile Recharge' ? 'wd-method selected' : 'wd-method'} onClick={() => setWdMethod('Mobile Recharge')}>
        <span className="wd-mobile-icon">📱</span>
        <span>Mobile Recharge</span>
      </button>
      <button className={wdMethod === 'Binance' ? 'wd-method selected' : 'wd-method'} onClick={() => setWdMethod('Binance')}>
        <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Binance_logo.svg/250px-Binance_logo.svg.png" alt="Binance" onError={(e) => { e.currentTarget.style.display = 'none'; if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = ''; }} />
        <span className="wd-mobile-icon" style={{ display: 'none' }}>🟡</span>
        <span>Binance</span>
      </button>
    </div>
    <label>{wdMethod === 'Binance' ? 'টাকার পরিমাণ (কমপক্ষে ৳' + toBnNum(binanceMin) + ' = $1)' : 'টাকার পরিমাণ (কমপক্ষে ৳২০)'}</label>
    <input type="number" min={wdMethod === 'Binance' ? binanceMin : 20} placeholder={wdMethod === 'Binance' ? String(binanceMin) : '২০'} value={wdAmount} onChange={(e) => setWdAmount(e.target.value)} />
    {wdMethod === 'Mobile Recharge' && (
      <div className="wd-quick">
        <button onClick={() => setWdAmount('20')}>৳২০</button>
        <button onClick={() => setWdAmount('50')}>৳৫০</button>
        <button onClick={() => setWdAmount('100')}>৳১০০</button>
      </div>
    )}
    <label>{wdMethod === 'Binance' ? 'Binance UID / Email' : wdMethod === 'Mobile Recharge' ? 'মোবাইল নম্বর' : wdMethod + ' নম্বর'}</label>
    <input type={wdMethod === 'Binance' ? 'text' : 'tel'} placeholder={wdMethod === 'Binance' ? 'Binance UID ba email dao' : '01XXXXXXXXX'} value={wdNumber} onChange={(e) => setWdNumber(e.target.value)} />
    {wdAmount && parseInt(wdAmount, 10) >= (wdMethod === 'Binance' ? binanceMin : 20) && (
      <p className="wd-fee">মোট কাটবে: {parseInt(wdAmount, 10) * 10 + Math.round(parseInt(wdAmount, 10) * 0.2)} কয়েন (ফি ২% — {Math.round(parseInt(wdAmount, 10) * 0.2)} কয়েন) • পাবে ৳{wdAmount}</p>
    )}
    <button className="wd-submit" onClick={submitWithdraw} disabled={wdLoading}>{wdLoading ? 'পাঠানো হচ্ছে...' : '💸 উত্তোলন করো'}</button>
    {wdMsg && <p>{wdMsg}</p>}
    <h3>আমার উত্তোলন</h3>
    {myWds.length === 0 ? <EmptyState icon="💸" title="এখনো কোনো উত্তোলন নাই।" sub="কয়েন জমলেই প্রথম উত্তোলন এখানে দেখা যাবে।" /> : myWds.map((w) => (
      <div key={w.id} className="wd-item">
        <strong>৳{w.amount_taka} — {w.method}</strong>
        <p>📱 {w.number}</p>
        {w.status === 'rejected' ? (<p>❌ Rejected</p>) : (
  <div className="wd-steps">
    <div className="wd-step-wrap"><div className="wd-step-dot done">✓</div><span>রিভিউ</span></div>
    <div className={w.status === 'approved' ? 'wd-step-line done' : 'wd-step-line'} />
    <div className="wd-step-wrap"><div className={w.status === 'approved' ? 'wd-step-dot done' : 'wd-step-dot'}>{w.status === 'approved' ? '✓' : '2'}</div><span>চলছে</span></div>
    <div className={w.status === 'approved' ? 'wd-step-line done' : 'wd-step-line'} />
    <div className="wd-step-wrap"><div className={w.status === 'approved' ? 'wd-step-dot done' : 'wd-step-dot'}>{w.status === 'approved' ? '✓' : '3'}</div><span>পেইড</span></div>
  </div>
)}
        <small>{new Date(w.created_at).toLocaleString('bn-BD')}</small>
      </div>
    ))}
  </div>
)}{page === 'Services' && (
  <Services onWalletUpdated={refreshWallet} />
)}{page === 'Shopping' && (
  <Shopping userRole={userRole} />
)}{page === 'TopGifters' && (<TopGiftersPage />)}{page === 'Music' && (<MusicPage />)}{page === 'VoiceRoom' && (<VoiceRoomPage />)}{page === 'Live' && (<LivePage userRole={userRole} />)}<GlobalMusicPlayer />{page === 'Support' && (
  <SupportChat session={session} />
)}{page === 'Messages' && (
  <UserMessages session={session} chatTarget={chatTarget} setChatTarget={setChatTarget} onUnreadChange={loadMsgUnread} />
)}{page === 'Settings' && (
  <SettingsPage session={session} darkMode={darkMode} setDarkMode={setDarkMode} reminderOn={reminderOn} setReminderOn={setReminderOn} />
 )}{page === 'Monetization' && (
  <MonetizationPage />
)}{page === 'Leaderboard' && (
  <WeeklyLeaderboard />
)}{page === 'Faq' && (
  <FaqPage />
)}{page === 'Terms' && (
  <TermsPage />
)}{page === 'Contact' && (
  <ContactPage />
)}{!['Home', 'Tasks', 'NotifDetail', 'Spin', 'Bonus', 'Referral', 'Admin', 'Wallet', 'Deposit', 'Withdraw', 'Services', 'Shopping', 'Profile', 'Games', 'Support', 'Online', 'Top', 'Messages', 'Settings', 'Faq', 'Terms', 'Contact', 'Leaderboard', 'Feed', 'Monetization', 'Music', 'TopGifters', 'VoiceRoom', 'Live'].includes(page) && (<div className="coming-soon">

              <span>🚀</span>
              <strong>শীঘ্রই আসছে</strong>
              <small>এই ফিচারটি প্রস্তুত করা হচ্ছে।</small>
            </div>)}
{page === 'Profile' && (
  <div className="profile-form">
  {isEditing ? (
    <>
    <div style={{ display: 'flex', justifyContent: 'center', margin: '22px auto 18px' }}><AvatarFrame src={profileAvatar} name={profileName} size={112} level={myLevel || 'Free'} verified={profileVerified} fallback="👤" /></div>
    <label>ছবি</label>
    <input type="file" accept="image/*" onChange={(e) => setProfileFile(e.target.files[0] || null)} />
    <label>নাম</label>
    <input type="text" placeholder="তোমার নাম" value={profileName} onChange={(e) => setProfileName(e.target.value)} />
    <label>ফোন নম্বর</label>
    <input type="tel" placeholder="01XXXXXXXXX" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} />
    <label>জন্ম তারিখ (Date of Birth)</label>
    <input type="date" value={profileDob} onChange={(e) => setProfileDob(e.target.value)} />
    <button onClick={saveProfile} disabled={profileSaving}>{profileSaving ? 'সেভ হচ্ছে...' : '💾 সেভ করো'}</button><button className="cancel-btn" onClick={() => setIsEditing(false)}>বাতিল</button>
    {profileMsg && <p>{profileMsg}</p>}
</>
) : (
<>
<div style={{ position: 'relative', overflow: 'hidden', borderRadius: 28, padding: '34px 20px 24px', textAlign: 'center', background: 'linear-gradient(160deg,#022c22,#064e3b 45%,#065f46 70%,#78350f)', border: '2px solid rgba(250,204,21,.65)', boxShadow: '0 20px 44px rgba(2,44,34,.55), 0 0 36px rgba(250,204,21,.25), inset 0 1px 0 rgba(255,255,255,.25)' }}>
<div style={{ position: 'absolute', top: -80, left: '50%', transform: 'translateX(-50%)', width: 320, height: 220, borderRadius: '50%', background: 'radial-gradient(circle, rgba(250,204,21,.45), transparent 70%)', pointerEvents: 'none' }} />
<div style={{ display: 'flex', justifyContent: 'center', margin: '6px auto 22px', position: 'relative' }}><AvatarFrame src={profileAvatar} name={profileName} size={132} level={myLevel || 'Free'} verified={profileVerified} fallback="👤" /></div>
<h3 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#fff', fontSize: 30, fontWeight: 1000, margin: '0 0 12px', lineHeight: 1.2, textShadow: '0 3px 10px rgba(0,0,0,.45)' }}>{profileName || 'নাম দেওয়া হয়নি'}{profileVerified && <BlueTick size={22} label />}</h3>
<p style={{ display: 'inline-block', margin: '0 0 18px', padding: '8px 20px', borderRadius: 999, background: 'rgba(255,255,255,.14)', border: '1px solid rgba(253,230,138,.55)', color: '#fef3c7', fontWeight: 900, fontSize: 16 }}>📞 {profilePhone || 'ফোন নম্বর দেওয়া হয়নি'}</p>
<button onClick={() => setIsEditing(true)} style={{ display: 'block', width: '100%', padding: '16px', borderRadius: 999, border: 'none', background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 18, fontWeight: 1000, cursor: 'pointer', boxShadow: '0 10px 26px rgba(245,158,11,.5)' }}>✏️ এডিট করুন</button>
<button onClick={async () => { const uid = session?.user?.id; if (!uid) return; setMyProfileCard({ user_id: uid, name: profileName, avatar_url: profileAvatar, is_verified: profileVerified, level: myLevel, is_me: true, loading: true }); try { const { data } = await supabase.rpc('get_public_profile', { p_user_id: uid }); if (data?.success) setMyProfileCard({ ...data.profile, user_id: uid }); } catch (e) {} }} style={{ display: 'block', width: '100%', marginTop: 12, padding: '16px', borderRadius: 999, border: '2px solid rgba(250,204,21,.8)', background: 'rgba(255,255,255,.1)', color: '#fff', fontSize: 18, fontWeight: 1000, cursor: 'pointer' }}>👤 আমার প্রোফাইল</button>
</div>
{profileMsg && <p>{profileMsg}</p>}
</>
)}
  </div>
)}
{page === 'Profile' && <FollowStats />}
<ProfileCardModal profile={myProfileCard} onClose={() => setMyProfileCard(null)} />
{page === 'Profile' && <MyPostsGrid session={session} userRole={userRole} />}
{page === 'Profile' && (
  <div style={{ position: 'relative', overflow: 'hidden', marginTop: 16, padding: 20, borderRadius: 24, background: 'linear-gradient(155deg,#011a13 0%,#022c22 34%,#064e3b 68%,#0a3d2e 100%)', border: '2px solid transparent', backgroundImage: 'linear-gradient(155deg,#011a13 0%,#022c22 34%,#064e3b 68%,#0a3d2e 100%), linear-gradient(135deg,#b45309,#facc15 30%,#fef08a 50%,#f59e0b 72%,#92400e)', backgroundOrigin: 'border-box', backgroundClip: 'padding-box, border-box', boxShadow: '0 18px 44px rgba(1,26,19,.55), 0 0 32px rgba(250,204,21,.28), inset 0 1px 0 rgba(254,240,138,.35)', color: '#fff', textAlign: 'left' }}>
    <div style={{ position: 'absolute', top: -70, right: -50, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(250,204,21,.30) 0%, rgba(250,204,21,0) 68%)', pointerEvents: 'none' }} />
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 90, background: 'linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,0))', pointerEvents: 'none' }} />
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
      <div>
        <small style={{ color: '#fde68a', fontWeight: 900, letterSpacing: '.14em', textTransform: 'uppercase', fontSize: 11 }}>✦ আমার লেভেল ✦</small>
        <h3 style={{ margin: '5px 0 4px', fontSize: 25, lineHeight: 1.15, fontWeight: 900, background: 'linear-gradient(90deg,#fff7d6,#facc15 55%,#f59e0b)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>লেভেল সুবিধা</h3>
        <p style={{ margin: 0, color: '#d1fae5', fontSize: 14, lineHeight: 1.45 }}>Level বাড়লেই নতুন সুবিধা পাবে</p>
      </div>
      <div style={{ padding: '12px 20px', borderRadius: 999, fontSize: 19, fontWeight: 900, letterSpacing: '.02em', color: myLevel === 'Silver' ? '#111827' : '#451a03', background: myLevel === 'Crown' ? 'linear-gradient(135deg,#7c3aed,#facc15)' : myLevel === 'Gold' ? 'linear-gradient(135deg,#92400e,#f59e0b 30%,#fde68a 52%,#facc15 74%,#b45309)' : myLevel === 'Silver' ? 'linear-gradient(135deg,#6b7280,#d1d5db 32%,#ffffff 52%,#e5e7eb 74%,#9ca3af)' : 'linear-gradient(135deg,#065f46,#34d399 38%,#d1fae5 58%,#a7f3d0 80%,#059669)', border: '1px solid rgba(255,255,255,.55)', boxShadow: myLevel === 'Gold' ? '0 8px 26px rgba(250,204,21,.55), inset 0 1px 0 rgba(255,255,255,.8)' : '0 8px 22px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.8)', whiteSpace: 'nowrap' }}>
        {myLevel === 'Crown' ? '👑 Crown' : myLevel === 'Gold' ? '👑 Gold' : myLevel === 'Silver' ? '🥈 Silver' : myLevel === 'Free' ? '✦ Free' : 'লোড হচ্ছে...'}
      </div>
    </div>
    <div style={{ position: 'relative', marginTop: 20, padding: '4px 6px 0' }}>
      <div style={{ position: 'absolute', top: 15, left: '12%', right: '12%', height: 5, borderRadius: 999, background: 'rgba(255,255,255,.16)' }} />
      <div style={{ position: 'absolute', top: 15, left: '12%', width: myLevel === 'Crown' ? '75%' : myLevel === 'Gold' ? '50%' : myLevel === 'Silver' ? '25%' : '0%', height: 5, borderRadius: 999, background: 'linear-gradient(90deg,#f59e0b,#fde68a,#facc15)', boxShadow: '0 0 12px rgba(250,204,21,.75)', transition: 'width .6s ease' }} />
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between' }}>
        {[{ key: 'Free', label: 'Free', icon: '✦' }, { key: 'Silver', label: 'Silver', icon: '🥈' }, { key: 'Gold', label: 'Gold', icon: '🏅' }, { key: 'Crown', label: 'Crown', icon: '👑' }].map((st, i) => {
          const rank = { Free: 0, Silver: 1, Gold: 2, Crown: 3 };
          const cur = rank[myLevel] ?? 0;
          const done = i <= cur;
          const isCur = i === cur;
          return (
            <div key={st.key} style={{ width: '25%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={{ width: isCur ? 34 : 28, height: isCur ? 34 : 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isCur ? 16 : 13, background: done ? 'linear-gradient(135deg,#f59e0b,#fde68a 55%,#facc15)' : 'rgba(255,255,255,.10)', border: isCur ? '2px solid #fef08a' : '1px solid rgba(255,255,255,.30)', boxShadow: isCur ? '0 0 18px rgba(250,204,21,.85)' : 'none', color: done ? '#451a03' : '#a7f3d0' }}>{st.icon}</div>
              <small style={{ fontWeight: isCur ? 900 : 700, fontSize: 13, color: isCur ? '#fde68a' : done ? '#ecfdf5' : 'rgba(209,250,229,.55)' }}>{st.label}</small>
            </div>
          );
        })}
      </div>
    </div>
    <div style={{ position: 'relative', marginTop: 14, padding: '12px 14px', borderRadius: 16, background: 'linear-gradient(135deg,rgba(250,204,21,.20),rgba(255,255,255,.06))', border: '1px solid rgba(253,230,138,.50)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18)', color: '#fef3c7', fontSize: 15, fontWeight: 800, lineHeight: 1.5, textAlign: 'center' }}>
      {myLevel === 'Crown' ? 'তুমি সর্বোচ্চ লেভেলে আছো! 👑 Crown' : myLevel === 'Gold' ? 'পরের লেভেল পেতে: ১০,০০০ টাকা deposit অথবা withdraw করলেই Crown পাবে' : myLevel === 'Silver' ? 'পরের লেভেল পেতে: ২০ টাকা জমা করলেই Gold পাবে' : 'পরের লেভেল পেতে: উত্তোলন অনুমোদিত হলেই Silver পাবে'}
    </div>
    {(() => {
      const dep = Number(levelDetail?.best_deposit_coins || 0);
      const wd = Number(levelDetail?.best_withdraw_taka || 0);
      const pct = myLevel === 'Crown' ? 100 : myLevel === 'Gold' ? Math.min(100, Math.round((Math.max(dep/10, wd) / 10000) * 100)) : myLevel === 'Silver' ? Math.min(100, Math.round((dep / 200) * 100)) : Math.min(100, Math.round((wd / 20) * 100));
      const label = myLevel === 'Crown' ? 'সর্বোচ্চ লেভেলে আছো 👑 Crown' : myLevel === 'Gold' ? 'Crown হতে বাকি: ১০,০০০ টাকা deposit অথবা withdraw' : myLevel === 'Silver' ? `Gold হতে বাকি: ${toBnNum(Math.max(0, 200 - dep))} কয়েন জমা (২০ টাকা)` : `Silver হতে বাকি: ২০ টাকার উত্তোলন অনুমোদন`;
      return (
        <div style={{ position: 'relative', marginTop: 14, padding: '13px 14px', borderRadius: 16, background: 'rgba(255,255,255,.07)', border: '1px solid rgba(253,230,138,.4)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', fontSize: 13.5, fontWeight: 800, color: '#fef3c7' }}>
            <span>পরের লেভেলের অগ্রগতি</span><span>{toBnNum(pct)}%</span>
          </div>
          <div style={{ height: 11, borderRadius: 999, background: 'rgba(255,255,255,.16)', overflow: 'hidden', marginTop: 9, boxShadow: 'inset 0 1px 3px rgba(0,0,0,.4)' }}>
            <div style={{ height: '100%', width: pct + '%', minWidth: pct > 0 ? 12 : 0, borderRadius: 999, background: 'linear-gradient(90deg,#f59e0b,#fde68a,#facc15)', boxShadow: '0 0 14px rgba(250,204,21,.8)', transition: 'width .7s ease' }} />
          </div>
          <small style={{ display: 'block', marginTop: 8, color: '#d1fae5', fontSize: 13, fontWeight: 700 }}>{label}</small>
        </div>
      );
    })()}
    <div style={{ position: 'relative', display: 'grid', gap: 12, marginTop: 16 }}>
      {[
        { key: 'Free', title: 'Free', icon: '✦', tint: 'linear-gradient(135deg,rgba(52,211,153,.20),rgba(255,255,255,.05))', edge: 'rgba(110,231,183,.45)', benefits: ['কাজ করে কয়েন আয় করো', '২০ টাকা হলেই উত্তোলন করতে পারবে'] },
        { key: 'Silver', title: 'Silver', icon: '🥈', tint: 'linear-gradient(135deg,rgba(209,213,219,.28),rgba(255,255,255,.05))', edge: 'rgba(229,231,235,.55)', benefits: ['প্রথম উত্তোলন অনুমোদিত হলেই Silver', 'বিশ্বাসের ব্যাজ', 'প্রোফাইলে Silver ব্যাজ দেখাবে'] },
        { key: 'Gold', title: 'Gold', icon: '👑', tint: 'linear-gradient(135deg,rgba(250,204,21,.30),rgba(245,158,11,.10))', edge: 'rgba(250,204,21,.65)', benefits: ['২০ টাকা জমা করলেই Gold', 'প্রোফাইলে Gold ব্যাজ দেখাবে', 'Top ranking-এ Gold ব্যাজ', 'Priority support — সাপোর্ট চ্যাটে আগে রিপ্লাই'] },
        { key: 'Crown', title: 'Crown', icon: '👑', tint: 'linear-gradient(135deg,rgba(168,85,247,.35),rgba(250,204,21,.15))', edge: 'rgba(192,132,252,.8)', benefits: ['১০,০০০ টাকা deposit অথবা withdraw করলেই Crown', 'সবচেয়ে বড় লেভেল', 'প্রোফাইলে Crown ব্যাজ', 'Priority support — সবার আগে রিপ্লাই'] },
      ].map((lv) => {
        const active = myLevel === lv.key;
        return (
          <div key={lv.key} style={{ padding: '15px 16px', borderRadius: 18, background: lv.tint, border: active ? '2px solid #facc15' : `1px solid ${lv.edge}`, boxShadow: active ? '0 0 24px rgba(250,204,21,.45), inset 0 1px 0 rgba(255,255,255,.25)' : 'inset 0 1px 0 rgba(255,255,255,.12)', opacity: active ? 1 : .92 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 9, color: lv.key === 'Gold' ? '#fde68a' : lv.key === 'Silver' ? '#f3f4f6' : '#a7f3d0' }}>
                <span style={{ fontSize: 26, lineHeight: 1, filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.45))' }}>{lv.icon}</span>{lv.title}
              </strong>
              {active && <span style={{ padding: '5px 12px', borderRadius: 999, background: 'linear-gradient(135deg,#f59e0b,#fde68a,#facc15)', color: '#451a03', fontSize: 12.5, fontWeight: 900, boxShadow: '0 4px 14px rgba(250,204,21,.55)' }}>এখন তুমি এখানে</span>}
            </div>
            <ul style={{ margin: '10px 0 0', paddingLeft: 20, color: '#f0fdf4', fontSize: 15, lineHeight: 1.65 }}>
              {lv.benefits.map((b) => <li key={b}>{b}</li>)}
            </ul>
          </div>
        );
      })}
    </div>
  </div>
)}
{page === 'Profile' && <Achievements />}
{page === 'Profile' && <CoinGraph />}
{page === 'NotifDetail' && openNotif && (
              <div className="notif-item" style={{marginTop: '12px'}}>
                <span className="notif-type">{({withdrawal_approved: 'উত্তোলন', withdrawal_rejected: 'উত্তোলন', deposit_approved: 'ডিপোজিট', deposit_rejected: 'ডিপোজিট', order_approved: 'অর্ডার', order_rejected: 'অর্ডার', task_approved: 'টাস্ক', task_rejected: 'টাস্ক', payout: 'পেমেন্ট', work_rejected: 'পেমেন্ট', welcome: 'স্বাগতম', new_follower: 'নতুন ফলোয়ার', post_like: 'লাইক', post_comment: 'কমেন্ট', post_repost: 'রিপোস্ট', story_reply: 'Story রিপ্লাই', poke: 'Poke', user_report: 'ইউজার রিপোর্ট'})[openNotif.type] || 'নোটিফিকেশন'}</span>
                <strong style={{display: 'block', marginTop: '8px'}}>{openNotif.title}</strong>
                <p>{openNotif.message}</p>
                <small>{new Date(openNotif.created_at).toLocaleString('bn-BD')}</small>
                {notifTargetPage(openNotif) && <button onClick={() => openNotification(openNotif)} style={{ display: 'block', marginTop: '12px', width: '100%' }}>সেখানে যাও →</button>}
              </div>
            )}
            {page === 'Profile' && (
              <button className="logout-btn" onClick={logout}>
                লগআউট
              </button>
            )}
          </section>
        )}
      </main>

      <style>{`.earn-nav{display:flex}.earn-nav button{flex:1 1 0;min-width:0;padding-left:2px;padding-right:2px}.earn-nav small{white-space:nowrap}`}</style>
      <nav className="earn-nav">
        <button onClick={() => setPage('Home')}>🏠<small>হোম</small></button>
        <button onClick={() => { setPage('Feed'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>📸<small>For You</small></button>
        <button onClick={() => setPage('Tasks')}>📋<small>টাস্ক</small></button>
        <button onClick={() => setPage('Games')}>🎮<small>গেমস</small></button>
        <button onClick={() => setPage('Wallet')}>💳<small>ওয়ালেট</small></button>
        <button onClick={() => setPage('Profile')}>👤<small>প্রোফাইল</small></button>
      </nav>
    </div>
  );
}const SERVICES = [
  { platform: 'Muse AI', service: 'Account Setup Help', unit: '১টি সেটআপ (৳১৫০)', price: 1500, logo: 'https://cdn.simpleicons.org/meta', adminOnly: true },
  { platform: 'Free Fire', service: 'Diamond Top Up', unit: '১১৫ ডায়মন্ড (৳৮৫)', price: 850, logo: 'https://upload.wikimedia.org/wikipedia/en/3/38/Free_Fire_New_Logo.svg', adminOnly: true },
  { platform: 'PUBG Mobile', service: 'UC Top Up', unit: '৬০ UC (৳১৩০)', price: 1300, logo: 'https://cdn.simpleicons.org/pubg', adminOnly: true },
  { platform: 'Mobile Legends', service: 'Diamond Top Up', unit: '৮৬ ডায়মন্ড (৳১৭৫)', price: 1750, logo: 'https://thumb.wikimedia.org/wikipedia/en/thumb/a/a0/Mobile_Legends_Bang_Bang_2025_logo.png/250px-Mobile_Legends_Bang_Bang_2025_logo.png', adminOnly: true },
  { platform: 'Roblox', service: 'Robux Top Up', unit: '৮০ Robux (৳১৫০)', price: 1500, logo: 'https://cdn.simpleicons.org/roblox', adminOnly: true },
  { platform: 'eFootball', service: 'Coins Top Up', unit: '৫৫০ কয়েন (৳৫৮০)', price: 5800, logo: 'https://cdn.simpleicons.org/konami', adminOnly: true },
  { platform: 'TikTok', service: 'View', unit: '১০০০ ভিউ', price: 15, logo: 'https://cdn.simpleicons.org/tiktok' },
  { platform: 'TikTok', service: 'Like', unit: '১ লাইক', price: 12, logo: 'https://cdn.simpleicons.org/tiktok' },
  { platform: 'TikTok', service: 'Comment', unit: '১ কমেন্ট', price: 10, logo: 'https://cdn.simpleicons.org/tiktok' },
  { platform: 'TikTok', service: 'Share', unit: '১ শেয়ার', price: 8, logo: 'https://cdn.simpleicons.org/tiktok' },
  { platform: 'TikTok', service: 'Follow', unit: '১ ফলো', price: 20, logo: 'https://cdn.simpleicons.org/tiktok' },
  { platform: 'YouTube', service: 'Subscribe', unit: '১ সাবস্ক্রাইব', price: 15, logo: 'https://cdn.simpleicons.org/youtube' },
{ platform: 'YouTube', service: 'View', unit: '১০০০ ভিউ', price: 2000, logo: 'https://cdn.simpleicons.org/youtube' },
{ platform: 'YouTube', service: 'Watch Time', unit: '১ মিনিট', price: 10, logo: 'https://cdn.simpleicons.org/youtube' },
  { platform: 'YouTube', service: 'Like', unit: '১ লাইক', price: 10, logo: 'https://cdn.simpleicons.org/youtube' },
  { platform: 'YouTube', service: 'Comment', unit: '১ কমেন্ট', price: 10, logo: 'https://cdn.simpleicons.org/youtube' },
  { platform: 'Facebook', service: 'Follow', unit: '১ ফলো', price: 10, logo: 'https://cdn.simpleicons.org/facebook' },
  { platform: 'Facebook', service: 'Like', unit: '১ লাইক', price: 5, logo: 'https://cdn.simpleicons.org/facebook' },
  { platform: 'Facebook', service: 'Comment', unit: '১ কমেন্ট', price: 5, logo: 'https://cdn.simpleicons.org/facebook' },
  { platform: 'Facebook', service: 'Share', unit: '১ শেয়ার', price: 5, logo: 'https://cdn.simpleicons.org/facebook' },
];
function Services({ onWalletUpdated }) {
  const [selected, setSelected] = useState(null);
  const [link, setLink] = useState('');const [socialName, setSocialName] = useState('');
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
const [myOrders, setMyOrders] = useState([]);
const [orderMsg, setOrderMsg] = useState('');
const [myOrderMsgs, setMyOrderMsgs] = useState([]);

async function loadMyOrders() {
  const { data } = await supabase.rpc('get_my_service_orders');
  if (data?.success) setMyOrders(data.orders || []);
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: oms, error: omErr } = await supabase.from('order_messages')
        .select('*').eq('user_id', user.id)
        .order('created_at', { ascending: false }).limit(50);
      if (!omErr && oms) setMyOrderMsgs(oms);
    }
  } catch (e) {}
}

useEffect(() => {
  loadMyOrders();
}, []);

  async function handleOrder() {
    if (!selected) return;
    if (!link.trim()) { setMessage('লিংক দাও'); return; }
    if (qty < 1) { setMessage('পরিমাণ ঠিক করো'); return; }
    setLoading(true);
    setMessage('');
    const total = selected.price * qty;
    const { data } = await supabase.rpc('place_service_order', {
      p_platform: selected.platform,
      p_service: selected.service,
      p_link: link.trim(),
      p_quantity: qty,
      p_coins: total,
p_social_name: socialName.trim()
    });
    setLoading(false);
    if (data && data.success) {
      if (orderMsg.trim()) {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) await supabase.from('order_messages').insert({
            user_id: user.id, platform: selected.platform, service: selected.service,
            message: orderMsg.trim().slice(0, 1000)
          });
        } catch (e) {}
      }
      setMessage('✅ অর্ডার হয়েছে!');
      setLink('');setSocialName('');setOrderMsg('');
      setQty(1);
      setSelected(null);
      if (onWalletUpdated) await onWalletUpdated();await loadMyOrders();
    } else {
      setMessage(data?.message || 'আবার চেষ্টা করো');
    }
  }

  return (
    <div>
      <h2 className="services-title">🛍️ সার্ভিস কিনুন</h2>
<p className="services-sub">কয়েন দিয়ে সার্ভিস অর্ডার করো!</p>
      <div className="service-list">
        {SERVICES.map((s) => (
          <button key={s.platform + s.service} className={selected === s ? 'service-card selected' : 'service-card'} onClick={() => { setSelected(s); setQty(1); setTimeout(() => { document.getElementById('service-order-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 100); }}>
            <span className="service-name">{s.logo ? <img className="service-logo" style={{ width: '30px', height: '30px', objectFit: 'contain', verticalAlign: 'middle', marginRight: '6px' }} src={s.logo} alt={s.platform} /> : <span className="service-logo">🎮</span>}{s.platform} {s.service}</span>
            <span>{s.unit} — {s.price} কয়েন</span>
          </button>
        ))}
      </div>
      {selected && (
        <div className="service-order-form" id="service-order-form">
          <p>{selected.logo ? <img className="service-logo" style={{ width: '30px', height: '30px', objectFit: 'contain', verticalAlign: 'middle', marginRight: '6px' }} src={selected.logo} alt={selected.platform} /> : <span className="service-logo">🎮</span>}{selected.platform} {selected.service} — {selected.unit} = {selected.price} কয়েন</p>
          <input type="text" placeholder={selected.platform === 'Muse AI' ? 'তোমার নাম / যোগাযোগের নম্বর দাও' : selected.adminOnly ? 'Game UID / Player ID দাও' : 'ভিডিও / প্রোফাইল লিংক দাও'} value={link} onChange={(e) => setLink(e.target.value)} />
{!selected.adminOnly && <input type="text" placeholder="তোমার সোশ্যাল মিডিয়া নাম / ইউজারনেম" value={socialName} onChange={(e) => setSocialName(e.target.value)} />}
          <label style={{ display: 'block', textAlign: 'left', fontSize: 13, fontWeight: 800, color: '#065f46', margin: '8px 0 4px' }}>💬 মেসেজ (ঐচ্ছিক)</label>
          <textarea placeholder="অ্যাডমিনকে কিছু বলতে চাইলে এখানে লিখো..." value={orderMsg} maxLength={1000} rows={3} onChange={(e) => setOrderMsg(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', borderRadius: 12, border: '1px solid #a7f3d0', padding: 10, fontFamily: 'inherit', resize: 'vertical' }} />
          <input type="number" min="1" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
          <p>মোট: {selected.price * qty} কয়েন</p>
          <button onClick={handleOrder} disabled={loading}>{loading ? 'অর্ডার হচ্ছে...' : 'অর্ডার করো'}</button>
        </div>
      )}
      {message && <p>{message}</p>}
{myOrders.length > 0 && (
  <div className="my-orders">
    <h3 className="my-orders-title">📋 আমার অর্ডার</h3>
    {myOrders.map((o) => (
      <div className={`my-order-item status-border-${o.status}`} key={o.id}>
        <strong>{o.platform} {o.service} — {o.quantity} টি — {o.coins_spent} কয়েন</strong>
        <p>🔗 {o.link}</p>
        {o.social_name && <p>📛 {o.social_name}</p>}
        <p>🕒 {new Date(o.created_at).toLocaleString('bn-BD')}</p>
        <span className={`order-status status-${o.status}`}>
          {o.status === 'pending' ? '⏳ Pending' : o.status === 'completed' ? '✅ Complete' : '❌ Rejected — কয়েন ফেরত দেওয়া হয়েছে'}
        </span>
      </div>
    ))}
  </div>
)}
{myOrderMsgs.length > 0 && (
  <div className="my-orders">
    <h3 className="my-orders-title">💬 তোমার মেসেজ</h3>
    {myOrderMsgs.map((m) => (
      <div className="my-order-item" key={m.id}>
        <strong>{m.platform} {m.service}</strong>
        <p>💬 {m.message}</p>
        <p>🕒 {new Date(m.created_at).toLocaleString('bn-BD')}</p>
      </div>
    ))}
  </div>
)}
    </div>
  );
}
// Spin sesh e ad: web e kono Monetag nai (Hasan order 2027-01-01,
// purono sob web ad remove, sudhu Adsterra). Telegram Mini App e Monetag
// rewarded SDK dynamically load hoye show hobe; web e kichu hobe na.
function showSpinEndAd() {
  try {
    if (!isTelegramMiniApp()) return;
    loadTelegramMonetagSdk().then((ready) => {
      if (!ready || typeof window.show_12615508 !== 'function') return;
      const p = window.show_12615508();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }).catch(() => {});
  } catch (e) { /* safe fallback, error hobe na */ }
}

function LuckySpin({ onWalletUpdated })  {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('');

  async function loadStatus() {
    setLoading(true);

    const { data, error } = await supabase.rpc(
      'get_lucky_spin_status'
    );

    if (error) {
      setMessage(error.message);
    } else {
      setStatus(data);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadStatus();
  }, []);

  async function handleSpin() {
    if (spinning || !status?.can_spin) return;

    // Spin click e age full-screen ad + 10s countdown + Skip Ad,
    // tarpor wheel ghurbe (style 1, 2026-12-21).
    setMessage('বিজ্ঞাপন লোড হচ্ছে...');
    const adLoaded = await showAdCountdownOverlay(10);
    if (!adLoaded) {
      // Ad render na hole spin hobe na, coin o na (Hasan rule 2026-12-30).
      // Spin button active thakbe, user abar try korte parbe.
      setMessage('বিজ্ঞাপন লোড হয়নি, তাই স্পিন হয়নি। আবার চেষ্টা করুন।');
      return;
    }
    setMessage('');

    setSpinning(true);
    setResult(null);
    setMessage('');

    const { data, error } = await supabase.rpc(
      'spin_lucky_wheel'
    );

    if (error) {
      setMessage(error.message);
      setSpinning(false);
      return;
    }

    if (!data.success) {
      setStatus(data);
      setMessage(data.message);
      setSpinning(false);
      return;
    }

    const segIdx = [0, 1, 2, 3, 5, 10].indexOf(data.reward_coins);
const target = segIdx < 0 ? Math.floor(Math.random() * 360) : (330 - segIdx * 60 + 360) % 360;
setRotation(prev => prev + 1800 + ((target - (prev % 360) + 360) % 360));
await onWalletUpdated?.();
    setTimeout(() => {
      setResult(data.reward_coins);
      setStatus(data);
      setSpinning(false);
      // Result dekhanor 1.5s por ad — coin agei server e jog hoye geche,
      // ad asuk ba na asuk coin/result block hobe na
      // ad spin click ei dekhano hoise
    }, 1800);
  }

  return (
    <div className="lucky-spin">
      <div className="spin-intro">
        <h2>🎡 লাকি স্পিন</h2>
        <p>স্পিন করো আর সর্বোচ্চ ১০ কয়েন জিতে নাও!</p>
      </div>

      <div className="spin-rules">
        <div>
          <strong>{status?.spins_remaining ?? '—'}</strong>
          <span>বাকি স্পিন</span>
        </div>
        <div>
          <strong>৩</strong>
          <span>প্রতি ২৪ ঘণ্টায়</span>
        </div>
        <div>
          <strong>১০</strong>
          <span>সর্বোচ্চ কয়েন</span>
        </div>
      </div>

      <div className="spin-wheel-area">
        <div className="spin-pointer">▼</div>

        <div
          className="spin-wheel"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning
              ? 'transform 1.8s cubic-bezier(.15,.75,.2,1)'
              : 'none'
          }}
        >
          <div className="spin-wheel-label">0</div>
          <div className="spin-wheel-label">1</div>
          <div className="spin-wheel-label">2</div>
          <div className="spin-wheel-label">3</div>
          <div className="spin-wheel-label">5</div>
          <div className="spin-wheel-label">10</div>
        </div>

        <div className="spin-center">স্পিন</div>
      </div>

      <button
        className="spin-action"
        onClick={handleSpin}
        disabled={loading || spinning || !status?.can_spin}
      >
        {loading
          ? 'লোড হচ্ছে...'
          : spinning
          ? 'ঘুরছে...'
          : status?.can_spin
          ? '🎡 স্পিন করো'
          : '২৪ ঘণ্টার স্পিন শেষ'}
      </button>

      {result !== null && (
        <div className="spin-result">
          🎉 তুমি পেয়েছো {result} কয়েন!
        </div>
      )}

      {message && (
        <div className="spin-result">
          {message}
        </div>
      )}

      {status?.next_spin_at && (
        <p className="spin-rules">
          আবার স্পিন করতে পারবে: {' '}
          {new Date(status.next_spin_at).toLocaleString()}
        </p>
      )}

      <button
        className="spin-action"
        onClick={loadStatus}
        disabled={loading || spinning}
      >
        স্ট্যাটাস আপডেট করো
      </button>
    </div>
  );
          }
function Bonus({ onWalletUpdated }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [message, setMessage] = useState('');

  const now = new Date();
  const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

  async function loadStatus() {
    setLoading(true);
    setMessage('');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    const { data, error } = await supabase
      .from('daily_checkins')
      .select('id, checkin_date, reward_coins, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) {
      setMessage(error.message);
    } else if (data) {
      const nextTime = new Date(data.created_at).getTime() + 24 * 60 * 60 * 1000;
      const canClaim = Date.now() >= nextTime;
      setStatus({ claimed: !canClaim, reward: data.reward_coins, next_claim_at: new Date(nextTime).toISOString() });
    } else {
      setStatus({ claimed: false });
    }
    setLoading(false);
  }

  useEffect(() => { loadStatus(); }, []);

  async function claimBonus() {
    if (claiming || status?.claimed) return;
    setClaiming(true);
    setMessage('');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setClaiming(false); return; }

    const { error: insertError } = await supabase
      .from('daily_checkins')
      .insert({ user_id: user.id, checkin_date: todayStr, reward_coins: 10 });
    if (insertError) {
      setMessage(insertError.message);
      setClaiming(false);
      return;
    }

    const { data: wallet } = await supabase
      .from('wallets')
      .select('coin_balance')
      .eq('user_id', user.id)
      .maybeSingle();
    const newBalance = Number(wallet?.coin_balance || 0) + 10;
    await supabase
      .from('wallets')
      .upsert({ user_id: user.id, coin_balance: newBalance }, { onConflict: 'user_id' });

    await supabase.from('transactions').insert({
      user_id: user.id,
      coins_delta: 10,
      source_type: 'daily_bonus',
      description: 'দৈনিক বোনাস',
      status: 'completed'
    });

    await onWalletUpdated?.();
    setStatus({ claimed: true, reward: 10, next_claim_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() });
    setMessage('🎉 তুমি পেয়েছো ১০ কয়েন!');
    setClaiming(false);
  }

  return (
    <div className="daily-bonus">
      <div className="bonus-intro">
        <h2>🎁 দৈনিক বোনাস</h2>
        <p>প্রতি ২৪ ঘণ্টায় ১০ কয়েন ক্লেইম করো!</p>
      </div>

      <button
        className="bonus-claim"
        onClick={claimBonus}
        disabled={loading || claiming || status?.claimed}
      >
        {loading
          ? 'লোড হচ্ছে...'
          : claiming
          ? 'ক্লেইম হচ্ছে...'
          : status?.claimed
          ? '২৪ ঘণ্টার বোনাস নেওয়া হয়েছে'
          : '🎁 ১০ কয়েন ক্লেইম করো'}
      </button>

      {message && (
        <div className="spin-result">
          {message}
        </div>
      )}

      {status?.next_claim_at && (
        <p className="spin-rules">
          আবার ক্লেইম করতে পারবে: {' '}
          {new Date(status.next_claim_at).toLocaleString()}
        </p>
      )}

      <button
        className="bonus-refresh"
        onClick={loadStatus}
        disabled={loading || claiming}
      >
        স্ট্যাটাস আপডেট
      </button>
    </div>
  );
}
function Referral() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');const [myRefs, setMyRefs] = useState([]);
const [refsLoading, setRefsLoading] = useState(true);const [refStats, setRefStats] = useState(null); const [contest, setContest] = useState(null);

  const referralLink = code
    ? `${window.location.origin}/?ref=${encodeURIComponent(code)}`
    : '';

  useEffect(() => {
    async function loadCode() {
      const { data, error } = await supabase.rpc(
        'get_my_referral_code'
      );

      if (error) {
        setMessage(error.message);
      } else {
        const myCode =
          typeof data === 'string'
            ? data
            : data?.code ||
              data?.referral_code ||
              data?.[0]?.code ||
              '';

        setCode(myCode);supabase.rpc('get_my_referrals').then(({ data }) => {
  if (data && data.success) setMyRefs(data.referrals || []);
  setRefsLoading(false);
}).catch(() => setRefsLoading(false));
supabase.rpc('get_referral_contest').then(({ data }) => { if (data && data.success) setContest(data); }).catch(() => {});
supabase.rpc('get_my_referral_stats').then(({ data }) => {
  if (data && data.success) setRefStats(data);
}).catch(() => {});
      }

      setLoading(false);
    }

    loadCode();
  }, []);

  async function copyLink() {
    if (!referralLink) return;

    try {
      await navigator.clipboard.writeText(referralLink);
      setMessage('রেফারেল লিংক কপি হয়েছে!');
    } catch {
      setMessage('লিংক কপি করা যায়নি।');
    }
  }

  return (
    <div className="referral-box">
      <h2>👥 বন্ধুদের রেফার করো</h2>

      <p>
        রেফার করলে ৫০ কয়েন পাবে — রেফার Verified হতে হবে।
      </p>

      <div className="referral-reward">
        <strong>৫০ কয়েন</strong>
        <span>প্রতি Verified Referral</span>
      </div>

      <h3>তোমার Referral Code</h3>

      <div className="referral-code">
        {loading ? 'লোড হচ্ছে...' : code || 'কোড পাওয়া যায়নি'}
      </div>

      <button
        className="referral-copy"
        onClick={copyLink}
        disabled={!code}
      >
        🔗 Referral Link কপি করো
      </button>

      {message && <p>{message}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 9, margin: '16px 0 4px' }}>
        {[
          ['👥', refStats?.total ?? myRefs.length, 'মোট বন্ধু যোগ দিয়েছে'],
          ['✅', refStats?.verified ?? myRefs.filter((r) => r.display_status === 'verified').length, 'Verified হয়েছে'],
          ['🪙', refStats?.coins_earned ?? 0, 'রেফার করে পেয়েছো'],
        ].map(([icon, val, label]) => (
          <div key={label} style={{ textAlign: 'center', padding: '14px 6px', borderRadius: 18, background: 'linear-gradient(160deg,#022c22,#065f46)', border: '1px solid rgba(250,204,21,.5)', boxShadow: '0 10px 24px rgba(2,44,34,.28)', color: '#fff' }}>
            <div style={{ fontSize: 20 }}>{icon}</div>
            <strong style={{ display: 'block', fontSize: 21, color: '#fde68a', marginTop: 3 }}>{toBnNum(val)}</strong>
            <small style={{ color: '#a7f3d0', fontSize: 11.5, lineHeight: 1.35, display: 'block', marginTop: 2 }}>{label}</small>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 22, textAlign: 'left', background: 'linear-gradient(160deg,#022c22,#065f46)', border: '1.5px solid rgba(250,204,21,.65)', borderRadius: 20, padding: 18, color: '#fff', boxShadow: '0 14px 34px rgba(2,44,34,.35)' }}>
        <strong style={{ fontSize: 20, color: '#fde68a', display: 'block', textAlign: 'center' }}>🏆 Weekly Referral Contest</strong>
        <p style={{ textAlign: 'center', color: '#d1fae5', fontWeight: 700, fontSize: 13.5, margin: '6px 0 14px' }}>এই সপ্তাহে সবচেয়ে বেশি বন্ধু এনে টপে থাকো!</p>
        {!contest || !contest.leaderboard || contest.leaderboard.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#a7f3d0', fontWeight: 800, margin: '10px 0' }}>এই সপ্তাহে এখনো কেউ referral করেনি, প্রথম হও!</p>
        ) : contest.leaderboard.map((u, i) => (
          <div key={u.user_id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 14, marginBottom: 8, background: u.is_me ? 'linear-gradient(90deg,#fef3c7,#fde68a)' : 'rgba(255,255,255,.1)', color: u.is_me ? '#78350f' : '#fff' }}>
            <strong style={{ fontSize: 17, width: 30, textAlign: 'center' }}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : toBnNum(i + 1)}</strong>
            <AvatarFrame src={u.avatar_url} name={u.name} size={36} level="Free" verified={!!u.is_verified} />
            <span style={{ flex: 1, minWidth: 0, fontWeight: 900, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}{u.is_me ? ' (তুমি)' : ''}</span>
            <strong>{toBnNum(u.referrals)} referral</strong>
          </div>
        ))}
      </div>

      <h3>আমার রেফারেল ({myRefs.length})</h3>
{refsLoading ? (
  <p>লোড হচ্ছে...</p>
) : myRefs.length === 0 ? (
  <EmptyState icon="👥" title="এখনো কোনো রেফারেল নাই।" sub="বন্ধুকে লিংক পাঠাও, সে যোগ দিলেই এখানে দেখা যাবে।" />
) : (
  <div>
    {myRefs.map((r) => (
      <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', padding: '10px 4px', borderBottom: '1px solid #e5e7eb' }}>
        <span>{r.referred_name}</span>
        <span>{new Date(r.created_at).toLocaleDateString('bn-BD')}</span>
        <span style={{ padding: '2px 10px', borderRadius: '999px', color: '#fff', fontSize: '13px', background: r.display_status === 'verified' ? '#16a34a' : r.display_status === 'checking' ? '#3b82f6' : '#f59e0b' }}>
          {r.display_status === 'verified' ? 'Verified' : r.display_status === 'checking' ? 'Checking' : 'Pending'}
        </span>
      </div>
    ))}
  </div>
)}
    </div>
  );
}

// ===== Live Support chat (user + admin) =====
// Table: public.support_messages (SQL: support-chat.sql, Supabase e chalate hobe)
const supportBubbleStyle = (mine) => ({
  alignSelf: mine ? 'flex-end' : 'flex-start',
  maxWidth: '82%',
  background: mine ? 'linear-gradient(135deg,#059669,#0f766e)' : '#ffffff',
  color: mine ? '#ffffff' : '#1a1a1a',
  border: mine ? 'none' : '1px solid #d1fae5',
  borderRadius: mine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
  padding: '9px 13px',
  fontSize: 14,
  lineHeight: 1.45,
  boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
  wordBreak: 'break-word',
  whiteSpace: 'pre-wrap'
});
const supportTimeStyle = { display: 'block', fontSize: 10, opacity: 0.75, marginTop: 3 };






function VoiceRoomPage() {
  const [joined, setJoined] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [members, setMembers] = useState([]);
  const [status, setStatus] = useState('');
  const [speaking, setSpeaking] = useState({});
  const chanRef = useRef(null);
  const streamRef = useRef(null);
  const peersRef = useRef({});
  const meRef = useRef(null);
  const audioBoxRef = useRef(null);

  const cleanup = () => {
    try { chanRef.current && supabase.removeChannel(chanRef.current); } catch (e) {}
    Object.values(peersRef.current).forEach(pc => { try { pc.close(); } catch (e) {} });
    peersRef.current = {};
    if (streamRef.current) { streamRef.current.getTracks().forEach(tr => tr.stop()); streamRef.current = null; }
    if (audioBoxRef.current) audioBoxRef.current.innerHTML = '';
  };

  const makePeer = (otherId, initiator) => {
    if (peersRef.current[otherId]) return peersRef.current[otherId];
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] });
    peersRef.current[otherId] = pc;
    if (streamRef.current) streamRef.current.getTracks().forEach(tr => pc.addTrack(tr, streamRef.current));
    pc.onicecandidate = (e) => {
      if (e.candidate && chanRef.current) chanRef.current.send({ type: 'broadcast', event: 'signal', payload: { to: otherId, from: meRef.current.id, kind: 'ice', data: e.candidate } });
    };
    pc.ontrack = (e) => {
      if (!audioBoxRef.current) return;
      let el = document.getElementById('vr-audio-' + otherId);
      if (!el) { el = document.createElement('audio'); el.id = 'vr-audio-' + otherId; el.autoplay = true; el.playsInline = true; audioBoxRef.current.appendChild(el); }
      el.srcObject = e.streams[0];
      el.play && el.play().catch(() => {});
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const src = ctx.createMediaStreamSource(e.streams[0]);
        const an = ctx.createAnalyser(); an.fftSize = 256; src.connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        const tick = () => { if (!peersRef.current[otherId]) return; an.getByteFrequencyData(buf); const avg = buf.reduce((a, b) => a + b, 0) / buf.length; setSpeaking(s => ({ ...s, [otherId]: avg > 18 })); setTimeout(tick, 350); };
        tick();
      } catch (err) {}
    };
    if (initiator) {
      pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => {
        chanRef.current && chanRef.current.send({ type: 'broadcast', event: 'signal', payload: { to: otherId, from: meRef.current.id, kind: 'offer', data: pc.localDescription } });
      }).catch(() => {});
    }
    return pc;
  };

  const join = async () => {
    try {
      setStatus('যোগ দিচ্ছি...');
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setStatus('আগে লগইন করো'); return; }
      let name = (user.email || 'User').split('@')[0];
      let avatar = '';
      try {
        const { data: prof } = await supabase.from('profiles').select('full_name, avatar_url').eq('id', user.id).maybeSingle();
        if (prof && prof.full_name) name = prof.full_name;
        if (prof && prof.avatar_url) avatar = prof.avatar_url;
      } catch (e) {}
      meRef.current = { id: user.id, name, avatar };
      try {
        streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        setStatus('Mic permission দাও, না হলে শুধু শুনতে পারবে');
        streamRef.current = null;
      }
      const chan = supabase.channel('sotto-voice-room', { config: { presence: { key: user.id }, broadcast: { self: false } } });
      chanRef.current = chan;
      chan.on('presence', { event: 'sync' }, () => {
        const state = chan.presenceState();
        const list = Object.values(state).flat().map(m => ({ id: m.id, name: m.name, avatar: m.avatar }));
        setMembers(list);
        list.forEach(m => { if (m.id !== user.id && user.id < m.id) makePeer(m.id, true); });
      });
      chan.on('broadcast', { event: 'signal' }, async ({ payload }) => {
        if (!payload || payload.to !== user.id) return;
        const pc = makePeer(payload.from, false);
        try {
          if (payload.kind === 'offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.data));
            const ans = await pc.createAnswer();
            await pc.setLocalDescription(ans);
            chan.send({ type: 'broadcast', event: 'signal', payload: { to: payload.from, from: user.id, kind: 'answer', data: pc.localDescription } });
          } else if (payload.kind === 'answer') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.data));
          } else if (payload.kind === 'ice') {
            await pc.addIceCandidate(new RTCIceCandidate(payload.data));
          }
        } catch (e) {}
      });
      chan.subscribe(async (st) => {
        if (st === 'SUBSCRIBED') {
          await chan.track({ id: user.id, name, avatar });
          setJoined(true); setStatus('');
        }
      });
    } catch (e) { setStatus('সমস্যা হয়েছে, আবার চেষ্টা করো'); }
  };

  const leave = () => { cleanup(); setJoined(false); setMembers([]); setSpeaking({}); };
  useEffect(() => () => cleanup(), []);

  const toggleMic = () => {
    if (streamRef.current) streamRef.current.getAudioTracks().forEach(tr => { tr.enabled = !micOn; });
    setMicOn(!micOn);
  };

  return (
    <div style={{ background: 'linear-gradient(180deg,#1e1b4b,#312e81)', borderRadius: 20, padding: 18, color: '#fff', margin: '12px 0' }}>
      <div style={{ fontWeight: 900, fontSize: 20 }}>🎙️ Voice Room</div>
      <div style={{ color: '#c7d2fe', fontSize: 13, margin: '4px 0 14px' }}>বন্ধুদের সাথে live voice আড্ডা {joined ? '· ' + members.length + ' জন আছে' : ''}</div>
      {status && <div style={{ color: '#fde68a', fontWeight: 800, marginBottom: 10 }}>{status}</div>}
      {!joined ? (
        <button onClick={join} style={{ width: '100%', padding: 15, border: 'none', borderRadius: 999, background: 'linear-gradient(135deg,#22c55e,#16a34a)', color: '#fff', fontWeight: 900, fontSize: 16, cursor: 'pointer' }}>🎙️ Room-এ Join করো</button>
      ) : (<>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, textAlign: 'center' }}>
          {members.map(m => (
            <div key={m.id}>
              {m.avatar
                ? <img src={m.avatar} alt="" style={{ width: 58, height: 58, borderRadius: '50%', objectFit: 'cover', border: speaking[m.id] ? '3px solid #4ade80' : '3px solid transparent' }} />
                : <div style={{ width: 58, height: 58, borderRadius: '50%', background: 'linear-gradient(135deg,#f59e0b,#facc15)', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 900, color: '#451a03', border: speaking[m.id] ? '3px solid #4ade80' : '3px solid transparent' }}>{(m.name || 'U').trim().charAt(0).toUpperCase()}</div>}
              <div style={{ fontWeight: 800, fontSize: 12, marginTop: 5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}{meRef.current && m.id === meRef.current.id ? ' (তুমি)' : ''}</div>
              <div style={{ color: speaking[m.id] ? '#4ade80' : '#a5b4fc', fontSize: 11 }}>{speaking[m.id] ? '🎤 বলছে' : 'শুনছে'}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button onClick={toggleMic} style={{ flex: 1, padding: 13, border: 'none', borderRadius: 999, background: micOn ? '#22c55e' : '#64748b', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>{micOn ? '🎤 Mic ON' : '🔇 Mic OFF'}</button>
          <button onClick={leave} style={{ flex: 1, padding: 13, border: 'none', borderRadius: 999, background: '#ef4444', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>🚪 Leave</button>
        </div>
      </>)}
      <div ref={audioBoxRef} />
    </div>
  );
}



function LiveBanner({ onOpen }) {
  const [host, setHost] = useState(null);
  const [viewers, setViewers] = useState(0);
  useEffect(() => {
    const chan = supabase.channel('sotto-live-watch', { config: { presence: { key: 'watcher-' + Math.random().toString(36).slice(2) } } });
    chan.on('presence', { event: 'sync' }, () => {
      const list = Object.values(chan.presenceState()).flat();
      const h = list.find(m => m.host);
      setHost(h ? h.name : null);
      setViewers(list.length);
    });
    chan.subscribe();
    return () => { try { supabase.removeChannel(chan); } catch (e) {} };
  }, []);
  if (!host) return null;
  return (
    <div onClick={onOpen} style={{ cursor: 'pointer', position: 'fixed', top: 8, left: 10, right: 10, zIndex: 9999, background: '#0f172a', color: '#fff', border: '2px solid #ef4444', borderRadius: 16, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, boxShadow: '0 12px 28px rgba(0,0,0,.45)' }}>
      <span style={{ background: '#ef4444', borderRadius: 6, padding: '2px 9px', fontWeight: 900, fontSize: 12 }}>LIVE NOW</span>
      <b style={{ flex: 1 }}>{host} live-এ আছে</b>
      <span style={{ fontWeight: 800 }}>👁 {viewers}</span>
    </div>
  );
}

function LivePage({ userRole }) {
  const [canLive, setCanLive] = useState(false);
  const [host, setHost] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const [viewers, setViewers] = useState(0);
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const chanRef = useRef(null);
  const streamRef = useRef(null);
  const peersRef = useRef({});
  const meRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  useEffect(() => {
    supabase.rpc('can_go_live').then(({ data }) => setCanLive(!!data)).catch(() => {});
    return () => cleanup();
  }, []);

  const cleanup = () => {
    try { chanRef.current && supabase.removeChannel(chanRef.current); } catch (e) {}
    Object.values(peersRef.current).forEach(pc => { try { pc.close(); } catch (e) {} });
    peersRef.current = {};
    if (streamRef.current) { streamRef.current.getTracks().forEach(tr => tr.stop()); streamRef.current = null; }
  };

  const setupChannel = async (me) => {
    const chan = supabase.channel('sotto-live', { config: { presence: { key: me.id }, broadcast: { self: false } } });
    chanRef.current = chan;
    chan.on('presence', { event: 'sync' }, () => {
      const list = Object.values(chan.presenceState()).flat();
      const h = list.find(m => m.host);
      setHost(h ? { id: h.id, name: h.name } : null);
      setViewers(list.length);
      if (h && h.id !== me.id && !peersRef.current[h.id]) {
        chan.send({ type: 'broadcast', event: 'signal', payload: { to: h.id, from: me.id, kind: 'join' } });
      }
    });
    chan.on('broadcast', { event: 'comment' }, ({ payload }) => {
      if (payload) setComments(c => [...c.slice(-40), payload]);
    });
    chan.on('broadcast', { event: 'signal' }, async ({ payload }) => {
      if (!payload || payload.to !== me.id) return;
      try {
        if (payload.kind === 'join') {
          const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
          peersRef.current[payload.from] = pc;
          if (streamRef.current) streamRef.current.getTracks().forEach(tr => pc.addTrack(tr, streamRef.current));
          pc.onicecandidate = (e) => { if (e.candidate) chan.send({ type: 'broadcast', event: 'signal', payload: { to: payload.from, from: me.id, kind: 'ice', data: e.candidate } }); };
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          chan.send({ type: 'broadcast', event: 'signal', payload: { to: payload.from, from: me.id, kind: 'offer', data: pc.localDescription } });
        } else if (payload.kind === 'offer') {
          const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
          peersRef.current[payload.from] = pc;
          pc.ontrack = (e) => { if (remoteVideoRef.current) { remoteVideoRef.current.srcObject = e.streams[0]; remoteVideoRef.current.play && remoteVideoRef.current.play().catch(() => {}); } };
          pc.onicecandidate = (e) => { if (e.candidate) chan.send({ type: 'broadcast', event: 'signal', payload: { to: payload.from, from: me.id, kind: 'ice', data: e.candidate } }); };
          await pc.setRemoteDescription(new RTCSessionDescription(payload.data));
          const ans = await pc.createAnswer();
          await pc.setLocalDescription(ans);
          chan.send({ type: 'broadcast', event: 'signal', payload: { to: payload.from, from: me.id, kind: 'answer', data: pc.localDescription } });
        } else if (payload.kind === 'answer') {
          const pc = peersRef.current[payload.from];
          if (pc) await pc.setRemoteDescription(new RTCSessionDescription(payload.data));
        } else if (payload.kind === 'ice') {
          const pc = peersRef.current[payload.from];
          if (pc) await pc.addIceCandidate(new RTCIceCandidate(payload.data));
        }
      } catch (e) {}
    });
    await new Promise(res => chan.subscribe(st => { if (st === 'SUBSCRIBED') res(); }));
    return chan;
  };

  const getMe = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    let name = (user.email || 'User').split('@')[0];
    try {
      const { data: prof } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle();
      if (prof && prof.full_name) name = prof.full_name;
    } catch (e) {}
    meRef.current = { id: user.id, name };
    return meRef.current;
  };

  const startLive = async () => {
    try {
      setStatus('Camera চালু হচ্ছে...');
      const me = await getMe(); if (!me) return;
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (localVideoRef.current) { localVideoRef.current.srcObject = streamRef.current; localVideoRef.current.play && localVideoRef.current.play().catch(() => {}); }
      const chan = await setupChannel(me);
      await chan.track({ id: me.id, name: me.name, host: true });
      setIsHost(true); setHost({ id: me.id, name: me.name }); setStatus(''); supabase.rpc('notify_live_started', { p_name: me.name }).then(() => {}).catch(() => {});
    } catch (e) { setStatus('Camera/Mic permission দাও'); }
  };

  const watch = async () => {
    try {
      setStatus('যোগ দিচ্ছি...');
      const me = await getMe(); if (!me) return;
      const chan = await setupChannel(me);
      await chan.track({ id: me.id, name: me.name, host: false });
      setStatus('');
    } catch (e) { setStatus('সমস্যা হয়েছে'); }
  };

  const stop = () => { cleanup(); setIsHost(false); setHost(null); setComments([]); setViewers(0); };

  const sendComment = () => {
    if (!draft.trim() || !chanRef.current || !meRef.current) return;
    const c = { name: meRef.current.name, text: draft.trim() };
    chanRef.current.send({ type: 'broadcast', event: 'comment', payload: c });
    setComments(x => [...x.slice(-40), c]);
    setDraft('');
  };

  const invite = async (remove) => {
    if (!inviteEmail.trim()) return;
    const { data } = await supabase.rpc(remove ? 'admin_remove_live' : 'admin_invite_live', { p_email: inviteEmail.trim() });
    alert(data && data.success ? (remove ? 'Live access সরানো হয়েছে' : 'Invite পাঠানো হয়েছে ✅') : 'User পাওয়া যায়নি');
    if (data && data.success) setInviteEmail('');
  };

  return (
    <div style={{ background: '#0f172a', borderRadius: 20, overflow: 'hidden', color: '#fff', margin: '12px 0' }}>
      <div style={{ position: 'relative', minHeight: 280, background: 'linear-gradient(135deg,#312e81,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <video ref={localVideoRef} autoPlay playsInline muted style={{ width: '100%', maxHeight: 420, display: isHost ? 'block' : 'none', background: '#000' }} />
        <video ref={remoteVideoRef} autoPlay playsInline style={{ width: '100%', maxHeight: 420, display: !isHost && host ? 'block' : 'none', background: '#000' }} />
        {!host && <div style={{ textAlign: 'center', padding: 30 }}><div style={{ fontSize: 60 }}>📺</div><div style={{ fontWeight: 900, marginTop: 8 }}>এখন কেউ Live-এ নাই</div></div>}
        {host && <div style={{ position: 'absolute', top: 12, left: 12, background: '#ef4444', borderRadius: 8, padding: '4px 12px', fontWeight: 900 }}>LIVE</div>}
        {host && <div style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,.5)', borderRadius: 999, padding: '4px 12px', fontWeight: 800 }}>👁 {viewers}</div>}
        {host && <div style={{ position: 'absolute', bottom: 12, left: 12, fontWeight: 900 }}>{host.name}</div>}
      </div>
      <div style={{ padding: 14 }}>
        {status && <div style={{ color: '#fde68a', fontWeight: 800, marginBottom: 10 }}>{status}</div>}
        <div style={{ maxHeight: 160, overflowY: 'auto', color: '#cbd5e1', fontSize: 13, lineHeight: 1.8 }}>
          {comments.map((c, i) => <div key={i}><b style={{ color: '#fde68a' }}>{c.name}:</b> {c.text}</div>)}
        </div>
        {(isHost || host) && (
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') sendComment(); }} placeholder="Comment লেখো..." style={{ flex: 1, borderRadius: 999, border: 'none', padding: '11px 14px' }} />
            <button onClick={sendComment} style={{ border: 'none', borderRadius: 999, padding: '11px 18px', background: 'linear-gradient(135deg,#f59e0b,#facc15)', fontWeight: 900, color: '#451a03', cursor: 'pointer' }}>পাঠাও</button>
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          {!isHost && canLive && <button onClick={startLive} style={{ flex: 1, padding: 14, border: 'none', borderRadius: 999, background: '#ef4444', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>Live যাও</button>}
          {!isHost && !host && <button onClick={watch} style={{ flex: 1, padding: 14, border: 'none', borderRadius: 999, background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>👁 Live দেখো</button>}
          {(isHost || host) && <button onClick={stop} style={{ flex: 1, padding: 14, border: 'none', borderRadius: 999, background: '#334155', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>{isHost ? '⏹ Live বন্ধ করো' : '🚪 বের হও'}</button>}
        </div>
        {!canLive && <div style={{ color: '#94a3b8', fontSize: 13, marginTop: 10, textAlign: 'center' }}>Live যাওয়া শুধু invite পাওয়া user-দের জন্য</div>}
        {userRole === 'admin' && (
          <div style={{ marginTop: 16, background: 'rgba(255,255,255,.06)', borderRadius: 14, padding: 12 }}>
            <div style={{ fontWeight: 900, marginBottom: 8 }}>👑 Live Invite দাও</div>
            <input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="User-এর email" style={{ width: '100%', borderRadius: 10, border: 'none', padding: 11, boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button onClick={() => invite(false)} style={{ flex: 1, padding: 11, border: 'none', borderRadius: 999, background: '#22c55e', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>✅ Invite দাও</button>
              <button onClick={() => invite(true)} style={{ flex: 1, padding: 11, border: 'none', borderRadius: 999, background: '#64748b', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>Access সরাও</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TopGiftersPage() {
  const [gifters, setGifters] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await supabase.rpc('get_top_gifters');
        if (error || !data?.success) throw new Error(error?.message || 'fail');
        setGifters(Array.isArray(data.gifters) ? data.gifters : []);
      } catch (e) { setErr('Ranking লোড হয়নি, আবার চেষ্টা করো'); setGifters([]); }
    })();
  }, []);
  if (gifters === null) return (
    <div style={{ marginTop: 16, background: 'linear-gradient(135deg,#451a03,#b45309)', border: '1px solid #f59e0b', borderRadius: 16, padding: '22px 16px', textAlign: 'center' }}>
      <div style={{ fontSize: 34, marginBottom: 6 }}>🎁</div>
      <p style={{ color: '#fef3c7', fontWeight: 800, fontSize: 15, margin: 0 }}>Ranking লোড হচ্ছে...</p>
    </div>
  );
  if (gifters.length === 0) return (
    <div style={{ marginTop: 16, background: 'linear-gradient(135deg,#451a03,#b45309)', border: '1px solid #f59e0b', borderRadius: 16, padding: '22px 16px', textAlign: 'center' }}>
      <div style={{ fontSize: 34, marginBottom: 6 }}>🎁</div>
      <p style={{ color: '#fef3c7', fontWeight: 800, fontSize: 15, margin: 0 }}>{err || 'এখনো কেউ গিফট দেয়নি। প্রথম গিফটটা তুমিই দাও!'}</p>
    </div>
  );
  return (
    <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {gifters.map((g, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, background: i === 0 ? 'linear-gradient(135deg,#451a03,#b45309)' : i === 1 ? 'linear-gradient(135deg,#1f2937,#4b5563)' : i === 2 ? 'linear-gradient(135deg,#431407,#9a3412)' : 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid ' + (i < 3 ? '#f59e0b' : '#0aa15f'), borderRadius: 16, padding: '10px 14px', boxSizing: 'border-box', boxShadow: '0 4px 14px rgba(4,35,26,0.25)' }}>
          <span style={{ width: 38, textAlign: 'center', fontSize: i < 3 ? 26 : 16, fontWeight: 900, color: '#fde68a', flexShrink: 0 }}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '#' + (i + 1)}</span>
          <AvatarFrame src={g.avatar_url} name={g.name} size={44} verified={!!g.is_verified} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ color: '#fff', fontSize: 15, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name || 'ইউজার'}</span>
              {g.is_verified && <BlueTick />}
              {i === 0 && <span style={{ background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px', flexShrink: 0 }}>👑 Top Gifter</span>}
            </span>
            <span style={{ display: 'block', color: '#a7f3d0', fontSize: 12, fontWeight: 700, marginTop: 2 }}>🎁 {toBnNum(g.gift_count || 0)}টি গিফট দিয়েছে</span>
          </span>
          <span style={{ color: '#fde68a', fontSize: 16, fontWeight: 900, flexShrink: 0 }}>🪙 {toBnNum(g.total_coins || 0)}</span>
        </div>
      ))}
    </div>
  );
}

function GlobalMusicPlayer() {
  const [song, setSong] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [big, setBig] = useState(false);
  const audioRef = useRef(null);
  useEffect(() => {
    async function onPlay(e) {
      const s = e.detail; setSong(s); setAudioUrl(''); setBig(false);
      try {
        if ('mediaSession' in navigator) {
          navigator.mediaSession.metadata = new MediaMetadata({ title: s.trackName, artist: s.artistName || 'SottoEarn Music', album: 'SottoEarn', artwork: [{ src: s.artworkUrl100, sizes: '480x360', type: 'image/jpeg' }] });
        }
      } catch (err) {}
      // Try direct audio stream first (background/screen-off capable), fallback YouTube iframe
      try {
        const r = await fetch('https://api.piped.private.coffee/streams/' + s.trackId);
        const j = await r.json();
        const streams = (j && j.audioStreams) || [];
        const best = streams.filter((a) => a.url).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0];
        if (best) setAudioUrl(best.url);
      } catch (err) {}
    }
    window.addEventListener('sotto-play-song', onPlay);
    return () => window.removeEventListener('sotto-play-song', onPlay);
  }, []);
  useEffect(() => { if (audioUrl && audioRef.current) { audioRef.current.play().catch(() => {}); } }, [audioUrl]);
  if (!song) return null;
  return (
    <div style={{ position: 'fixed', left: 10, right: 10, bottom: 84, zIndex: 90, background: 'linear-gradient(135deg,#1e1b4b,#4c1d95)', color: '#fff', borderRadius: 18, padding: 12, boxShadow: '0 14px 34px rgba(76,29,149,.55)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <img src={song.artworkUrl100} alt="" style={{ width: 44, height: 44, borderRadius: 10 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ display: 'block', fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>🎵 {song.trackName}</strong>
          <small style={{ color: '#c4b5fd', fontWeight: 700 }}>{song.artistName}</small>
        </div>
        <button onClick={() => setBig(!big)} style={{ border: 'none', background: 'rgba(255,255,255,.18)', color: '#fff', borderRadius: 999, padding: '7px 11px', fontWeight: 900, cursor: 'pointer' }}>{big ? '⬇️' : '⬆️'}</button>
        <button onClick={() => setSong(null)} style={{ border: 'none', background: 'rgba(255,255,255,.18)', color: '#fff', borderRadius: 999, padding: '7px 11px', fontWeight: 900, cursor: 'pointer' }}>✕</button>
      </div>
      {audioUrl ? (
        <audio ref={audioRef} src={audioUrl} controls autoPlay style={{ width: '100%', marginTop: 8 }} />
      ) : (
        <iframe key={song.trackId} src={'https://www.youtube.com/embed/' + song.trackId + '?autoplay=1&rel=0&playsinline=1'} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen style={{ width: '100%', height: big ? 220 : 90, border: 'none', borderRadius: 12, marginTop: 8 }} />
      )}
    </div>
  );
}

function MusicPage() {
  const [q, setQ] = useState('');
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [current, setCurrent] = useState(null);
  const fallbackSongs = {
    'Bangla song': [['UghMf59vDJM','Moha Jadu | Coke Studio Bangla','Coke Studio Bangla'],['YxJjFjP0crs','Patar Bashori | Coke Studio Bangla','Coke Studio Bangla'],['5f1O74GwWJM','KOMOLA - Ankita Bhattacharyya','Ankita Bhattacharyya'],['dyt0Nv3xpl8','Jonom Jonom | Imran | Porshi','G Series Music'],['hSKgMrd1eLU','Je Deshe | Zubeen Garg','Eskay Music']],
    'Hindi song': [['_1KqB_17dJE','Kuch Kuch Hota Hai (Title Track)','Sony Music India'],['ujtwJ2z7QrY','Kaho Na Kaho','Sony Music India'],['t0uuQOvOFFA','Sajan Tumse Pyar','T-Series'],['J_eRQ_zkdgI','90s Old Hindi Songs','Bollywood Istaherrs']],
    'English song': [['W6yQ88FpMOs','G-Eazy Halsey - Him & I','Universal Sound'],['-j0dlcfekqw','Otilia - Bilionera','JHaps Records'],['3_vUGuwh4W8','Trending English Songs 2026','Timeless Pop Music']],
    'Islamic song': [['2FXu4uufvlc','Tumi Hridoy Kanone | Atik Tashrif','Panvision TV'],['2VLqZtded_0','Maher Zain & Harris J - Qalbi Fil Madinah','Awakening Music'],['C6sGOiuQ7fk','I Have Allah | RUH','RUH']],
    'Romantic song': [['LWna8JKjfiQ','Aaj Phir | Arijit Singh','T-Series'],['yfghL_fey3A','Pyaar De | Sunny Leone','Romance Rewind'],['Mas5P1zBI4w','Beautiful Love Songs 2026','Quiet Nights']],
  };
  async function search(term) {
    const s = (term ?? q).trim(); if (!s) return;
    setLoading(true);
    let list = [];
    // Piped search (CORS open, checked 2026-12-17)
    for (const base of ['https://api.piped.private.coffee']) {
      try {
        const r = await fetch(base + '/search?q=' + encodeURIComponent(s) + '&filter=videos');
        const j = await r.json();
        list = ((j && j.items) || []).filter((x) => x.type === 'stream' && x.url).slice(0, 30).map((x) => { const id = x.url.split('v=')[1]; return { trackId: id, trackName: x.title, artistName: x.uploaderName || '', artworkUrl100: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' }; }).filter((x) => x.trackId);
        if (list.length) break;
      } catch (e) {}
    }
    if (!list.length) {
      const fb = fallbackSongs[s] || fallbackSongs['Bangla song'];
      list = fb.map(([id, title, artist]) => ({ trackId: id, trackName: title, artistName: artist, artworkUrl100: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' }));
    }
    setSongs(list);
    setLoading(false);
  }
  useEffect(() => { search('Bangla song'); }, []);
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input type="text" placeholder="গানের নাম লিখো..." value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') search(); }} style={{ flex: 1, padding: '12px 14px', borderRadius: 14, border: '1px solid #a7f3d0', fontSize: 14 }} />
        <button onClick={() => search()} style={{ padding: '12px 18px', borderRadius: 14, border: 'none', fontWeight: 900, cursor: 'pointer', background: 'linear-gradient(135deg,#7c3aed,#db2777)', color: '#fff' }}>🔍 খুঁজো</button>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {['Bangla song', 'Hindi song', 'English song', 'Islamic song', 'Romantic song'].map((c) => (
          <button key={c} onClick={() => { setQ(c); search(c); }} style={{ padding: '7px 13px', borderRadius: 999, border: '1px solid #c4b5fd', background: '#f5f3ff', color: '#6d28d9', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}>{c}</button>
        ))}
      </div>
      {loading && <p style={{ fontWeight: 800 }}>🎵 গান খুঁজছি...</p>}
      {!loading && songs.length === 0 && <p style={{ fontWeight: 700, color: '#6b7280' }}>গান পাওয়া যায়নি। অন্য নাম লিখো।</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingBottom: current ? 90 : 0 }}>
        {songs.map((s) => (
          <div key={s.trackId} onClick={() => { setCurrent(s); window.dispatchEvent(new CustomEvent('sotto-play-song', { detail: s })); }} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, background: current && current.trackId === s.trackId ? '#ede9fe' : '#ffffff', border: '1px solid #e5e7eb', cursor: 'pointer' }}>
            <img src={s.artworkUrl100} alt="" style={{ width: 52, height: 52, borderRadius: 10 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.trackName}</strong>
              <small style={{ color: '#6b7280', fontWeight: 700 }}>{s.artistName}</small>
            </div>
            <span style={{ fontSize: 22 }}>{current && current.trackId === s.trackId ? '🎵' : '▶️'}</span>
          </div>
        ))}
      </div>
      <p style={{ fontWeight: 700, color: '#6b7280', fontSize: 12.5 }}>💡 গান চালু করে অন্য পেজে গেলেও নিচের player এ বাজতে থাকবে।</p>
    </div>
  );
}


function SupportChat({ session }) {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [showWait, setShowWait] = useState(false);
  const bottomRef = useRef(null);
  const uid = session?.user?.id;

  async function loadMsgs() {
    if (!uid) return;
    const { data, error } = await supabase
      .from('support_messages')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: true })
      .limit(300);
    if (!error && data) {
      setMsgs(data);
      // Admin reply diye dile auto wait bubble ar dekhabe na
      if (data.length > 0 && data[data.length - 1].sender === 'admin') setShowWait(false);
      // Admin er reply gula read mark koro
      const unread = data.filter((m) => m.sender === 'admin' && !m.is_read);
      if (unread.length > 0) {
        await supabase.from('support_messages').update({ is_read: true })
          .eq('user_id', uid).eq('sender', 'admin').eq('is_read', false);
      }
    }
    setLoaded(true);
  }

  useEffect(() => {
    loadMsgs();
    const t = setInterval(loadMsgs, 10000);
    return () => clearInterval(t);
  }, [uid]);

  useEffect(() => {
    try { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); } catch (e) {}
  }, [msgs.length, showWait]);

  async function sendMsg() {
    const message = text.trim();
    if (!message || sending || !uid) return;
    setSending(true);
    setErr('');
    const { data, error } = await supabase
      .from('support_messages')
      .insert({ user_id: uid, sender: 'user', message })
      .select()
      .single();
    setSending(false);
    if (error) { setErr('মেসেজ পাঠানো যায়নি: ' + error.message); return; }
    setText('');
    if (data) setMsgs((prev) => [...prev, data]);
    try { const { data: ps } = await supabase.rpc('get_push_for_user', { p_user_id: otherId }); await sendChromePush(ps, '💬 নতুন Message', message ? message.slice(0, 80) : 'তোমাকে একটি message পাঠিয়েছে'); } catch (e) {}
    // Auto wait message (local display, database e save hoy na)
    setShowWait(true);
    loadMsgs();
  }

  // Chat close er 90 minute por abar message — blocked/waitMins ekhane hisab
  const closedMsgs = msgs.filter((m) => m.is_closed);
  const openMsgs = msgs.filter((m) => !m.is_closed);
  const lastClosedAt = closedMsgs.length ? new Date(closedMsgs[closedMsgs.length - 1].created_at).getTime() : 0;
  const waitMs = lastClosedAt ? (lastClosedAt + 90 * 60 * 1000 - Date.now()) : 0;
  const blocked = openMsgs.length === 0 && waitMs > 0;
  const waitMins = Math.max(1, Math.ceil(waitMs / 60000));

  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 16, padding: 12, minHeight: 260, maxHeight: 440, overflowY: 'auto' }}>
        {loaded && msgs.length === 0 && (
          <p style={{ textAlign: 'center', color: '#065f46', fontSize: 14, margin: 'auto 0' }}>
            এখনো কোনো মেসেজ নাই। তোমার সমস্যা লিখে পাঠাও, আমরা উত্তর দিবো।
          </p>
        )}
        {msgs.some((m) => m.is_closed) && <p style={{ textAlign: 'center', fontWeight: 900, color: '#065f46', fontSize: 13, margin: '4px 0' }}>📜 আগের Chat History</p>}
        {msgs.filter((m) => m.is_closed).map((m) => (
          <div key={m.id} style={{ ...supportBubbleStyle(m.sender === 'user'), opacity: 0.75 }}>
            <strong style={{ fontSize: 11, display: 'block', opacity: 0.85 }}>{m.sender === 'user' ? 'তুমি' : ('🛟 ' + (m.agent_name ? m.agent_name + ' • সাপোর্ট টিম' : 'সাপোর্ট টিম'))}</strong>
            {m.message}
            <span style={supportTimeStyle}>{new Date(m.created_at).toLocaleString('bn-BD')}</span>
          </div>
        ))}
        {msgs.some((m) => m.is_closed) && msgs.some((m) => !m.is_closed) && <p style={{ textAlign: 'center', fontWeight: 900, color: '#065f46', fontSize: 13, margin: '4px 0' }}>💬 নতুন Chat</p>}
        {msgs.filter((m) => !m.is_closed).map((m) => (
          <div key={m.id} style={supportBubbleStyle(m.sender === 'user')}>
            <strong style={{ fontSize: 11, display: 'block', opacity: 0.85 }}>{m.sender === 'user' ? 'তুমি' : ('🛟 ' + (m.agent_name ? m.agent_name + ' • সাপোর্ট টিম' : 'সাপোর্ট টিম'))}</strong>
            {m.message}
            <span style={supportTimeStyle}>{new Date(m.created_at).toLocaleString('bn-BD')}</span>
          </div>
        ))}
        {showWait && msgs.length > 0 && msgs[msgs.length - 1].sender === 'user' && (
          <div style={{ ...supportBubbleStyle(false), background: '#fef9c3', border: '1px solid #fde68a' }}>
            🤖 ধন্যবাদ! অনুগ্রহ করে অপেক্ষা করুন, আমাদের এজেন্ট শীঘ্রই রিপ্লাই করবে।
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      {err && <p style={{ color: '#dc2626', fontSize: 13 }}>{err}</p>}
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <input
          type="text"
          placeholder={blocked ? ('⏳ ' + waitMins + ' মিনিট পরে আবার মেসেজ করতে পারবে') : 'তোমার সমস্যা লিখো...'} disabled={blocked}
          value={text}
          maxLength={1000}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') sendMsg(); }}
          style={{ flex: 1, padding: '12px 14px', borderRadius: 14, border: '1px solid #a7f3d0', fontSize: 14 }}
        />
        <button
          onClick={sendMsg}
          disabled={blocked || sending || !text.trim()}
          style={{ padding: '12px 20px', borderRadius: 14, border: 'none', fontWeight: 800, fontSize: 14, cursor: 'pointer', background: 'linear-gradient(135deg,#f59e0b,#d97706)', color: '#1a1a1a', opacity: sending || !text.trim() ? 0.6 : 1 }}
        >
          {sending ? 'পাঠানো হচ্ছে...' : '📤 পাঠাও'}
        </button>
      </div>
    </div>
  );
}



// ===== Settings (message on/off) =====
function SettingsPage({ session, darkMode, setDarkMode, reminderOn, setReminderOn }) {
  const [enabled, setEnabled] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc('get_my_settings');
        if (!alive) return;
        if (!error && data?.success) setEnabled(data.messages_enabled !== false);
        else setErr('সেটিংস লোড হয়নি, আবার চেষ্টা করো');
      } catch (e) { if (alive) setErr('সেটিংস লোড হয়নি, আবার চেষ্টা করো'); }
    })();
    return () => { alive = false; };
  }, [session?.user?.id]);

  async function toggle() {
    if (enabled === null || saving) return;
    const next = !enabled;
    setSaving(true); setMsg(''); setErr('');
    try {
      const { data, error } = await supabase.rpc('set_my_message_setting', { p_enabled: next });
      if (!error && data?.success) { setEnabled(data.messages_enabled !== false); setMsg('সেটিংস সেভ হয়েছে'); }
      else setErr('সেটিংস সেভ হয়নি');
    } catch (e) { setErr('সেটিংস সেভ হয়নি'); }
    setSaving(false);
  }

  return (
    <div style={{ marginTop: 16, background: 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid #0aa15f', borderRadius: 18, padding: 18, boxShadow: '0 6px 20px rgba(4,35,26,0.3)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', color: '#fff', fontSize: 17, fontWeight: 900 }}>💬 মেসেজ গ্রহণ</span>
          <span style={{ display: 'block', color: '#a7f3d0', fontSize: 13, fontWeight: 700, marginTop: 4 }}>{enabled === false ? 'Off থাকলে কেউ তোমাকে মেসেজ দিতে পারবে না' : 'On থাকলে অন্য ইউজাররা তোমাকে মেসেজ দিতে পারবে'}</span>
          <span style={{ display: 'block', color: enabled === false ? '#fca5a5' : '#4ade80', fontSize: 13, fontWeight: 900, marginTop: 6 }}>{enabled === null ? 'সেটিংস লোড হচ্ছে...' : enabled ? '🔔 মেসেজ চালু' : '🔕 মেসেজ বন্ধ'}</span>
        </span>
        <button
          onClick={toggle}
          disabled={enabled === null || saving}
          aria-label="মেসেজ গ্রহণ"
          style={{ width: 64, height: 36, borderRadius: 999, border: 'none', padding: 4, cursor: enabled === null || saving ? 'not-allowed' : 'pointer', background: enabled ? 'linear-gradient(135deg,#059669,#22c55e)' : '#4b5563', opacity: enabled === null || saving ? 0.6 : 1, flexShrink: 0, boxSizing: 'border-box', transition: 'background 0.2s' }}
        >
          <span style={{ display: 'block', width: 28, height: 28, borderRadius: '50%', background: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.35)', transform: enabled ? 'translateX(28px)' : 'translateX(0)', transition: 'transform 0.2s' }}></span>
        </button>
      </div>
      {msg && <p style={{ color: '#4ade80', fontSize: 13, fontWeight: 800, margin: '12px 0 0' }}>✅ {msg}</p>}
      {err && <p style={{ color: '#fca5a5', fontSize: 13, fontWeight: 800, margin: '12px 0 0' }}>{err}</p>}
      {[
        { icon: '🌙', title: 'ডার্ক মোড', sub: 'চোখের জন্য আরামদায়ক গাঢ় থিম।', on: !!darkMode, status: darkMode ? '🌙 ডার্ক মোড চালু' : '☀️ লাইট মোড চালু', flip: () => setDarkMode && setDarkMode(!darkMode) },
        { icon: '🔔', title: 'রিমাইন্ডার', sub: 'চেক-ইন বাকি থাকলে মনে করিয়ে দেব।', on: !!reminderOn, status: reminderOn ? '🔔 রিমাইন্ডার চালু' : '🔕 রিমাইন্ডার বন্ধ', flip: () => { const next = !reminderOn; setReminderOn && setReminderOn(next); if (next) { try { if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} } } },
      ].map((row) => (
        <div key={row.title} style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 18, paddingTop: 18, borderTop: '1px solid rgba(255,255,255,.15)' }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', color: '#fff', fontSize: 17, fontWeight: 900 }}>{row.icon} {row.title}</span>
            <span style={{ display: 'block', color: '#a7f3d0', fontSize: 13, fontWeight: 700, marginTop: 4 }}>{row.sub}</span>
            <span style={{ display: 'block', color: row.on ? '#4ade80' : '#fca5a5', fontSize: 13, fontWeight: 900, marginTop: 6 }}>{row.status}</span>
          </span>
          <button onClick={row.flip} aria-label={row.title} style={{ width: 64, height: 36, borderRadius: 999, border: 'none', padding: 4, cursor: 'pointer', background: row.on ? 'linear-gradient(135deg,#059669,#22c55e)' : '#4b5563', flexShrink: 0, boxSizing: 'border-box', transition: 'background 0.2s' }}>
            <span style={{ display: 'block', width: 28, height: 28, borderRadius: '50%', background: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.35)', transform: row.on ? 'translateX(28px)' : 'translateX(0)', transition: 'transform 0.2s' }}></span>
          </button>
        </div>
      ))}
    </div>
  );
}

// ===== User-to-user message (inbox + chat + photo/video) =====
// Table: public.user_messages, bucket: chat-media (SQL: user-messages.sql)
function UserMessages({ session, chatTarget, setChatTarget, onUnreadChange }) {
  const [convs, setConvs] = useState(null);
  const [allUsers, setAllUsers] = useState(null);
  const [usersErr, setUsersErr] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const [chatLoaded, setChatLoaded] = useState(false);
  const bottomRef = useRef(null);
  const fileRef = useRef(null);
  const uid = session?.user?.id;
  const otherId = chatTarget?.user_id;
  const msgOff = chatTarget?.messages_enabled === false;

  async function loadConvs() {
    try {
      const { data, error } = await supabase.rpc('get_my_conversations');
      if (!error && data?.success && Array.isArray(data.conversations)) setConvs(data.conversations);
      else setConvs([]);
    } catch (e) { setConvs([]); }
    if (onUnreadChange) onUnreadChange();
  }

  async function loadAllUsers() {
    try {
      const { data, error } = await supabase.rpc('get_message_users');
      if (!error && data?.success && Array.isArray(data.users)) {
        setAllUsers(data.users.filter((u) => u.user_id !== uid));
        setUsersErr(false);
      } else { setAllUsers([]); setUsersErr(true); }
    } catch (e) { setAllUsers([]); setUsersErr(true); }
  }

  async function loadMsgs() {
    if (!uid || !otherId) return;
    const { data, error } = await supabase
      .from('user_messages')
      .select('*')
      .or(`and(sender_id.eq.${uid},receiver_id.eq.${otherId}),and(sender_id.eq.${otherId},receiver_id.eq.${uid})`)
      .order('created_at', { ascending: true })
      .limit(300);
    if (!error && data) {
      setMsgs(data);
      const unread = data.filter((m) => m.sender_id === otherId && !m.is_read);
      if (unread.length > 0) {
        await supabase.from('user_messages').update({ is_read: true })
          .eq('sender_id', otherId).eq('receiver_id', uid).eq('is_read', false);
        if (onUnreadChange) onUnreadChange();
      }
    } else if (error) {
      setErr('মেসেজ লোড হয়নি, আবার চেষ্টা করো');
    }
    setChatLoaded(true);
  }

  useEffect(() => {
    if (otherId) {
      setMsgs([]); setChatLoaded(false); setErr('');
      loadMsgs();
      const t = setInterval(loadMsgs, 5000);
      return () => clearInterval(t);
    }
    loadConvs();
    loadAllUsers();
    const t = setInterval(loadConvs, 10000);
    const t2 = setInterval(loadAllUsers, 30000);
    return () => { clearInterval(t); clearInterval(t2); };
  }, [uid, otherId]);

  useEffect(() => {
    try { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); } catch (e) {}
  }, [msgs.length, otherId]);

  async function sendMessage(mediaUrl, mediaType) {
    const message = text.trim();
    if (msgOff || (!message && !mediaUrl) || sending || !uid || !otherId) return false;
    setSending(true);
    setErr('');
    const row = { sender_id: uid, receiver_id: otherId, message };
    if (mediaUrl) { row.media_url = mediaUrl; row.media_type = mediaType; }
    const { data, error } = await supabase
      .from('user_messages')
      .insert(row)
      .select()
      .single();
    setSending(false);
    if (error) { setErr('মেসেজ পাঠানো যায়নি: ' + error.message); return false; }
    setText('');
    if (data) setMsgs((prev) => [...prev, data]);
    loadMsgs();
    return true;
  }

  async function handleAttach(file) {
    if (msgOff || !file || uploading || !uid || !otherId) return;
    const isImage = file.type && file.type.startsWith('image/');
    const isVideo = file.type && file.type.startsWith('video/');
    if (!isImage && !isVideo) { setErr('শুধু ছবি বা ভিডিও দেওয়া যাবে'); return; }
    const maxBytes = isImage ? 20 * 1024 * 1024 : 50 * 1024 * 1024;
    if (file.size > maxBytes) { setErr('ছবি সর্বোচ্চ 20MB, ভিডিও সর্বোচ্চ 50MB'); return; }
    setUploading(true);
    setErr('');
    try {
      const upFile = await compressImage(file);
      const safeName = (upFile.name || 'media').replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${uid}/${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage
        .from('chat-media')
        .upload(path, upFile, { contentType: upFile.type });
      if (upErr) { setErr('আপলোড হয়নি: ' + upErr.message); setUploading(false); return; }
      const publicUrl = supabase.storage.from('chat-media').getPublicUrl(path).data.publicUrl;
      await sendMessage(publicUrl, isImage ? 'image' : 'video');
    } catch (e) {
      setErr('আপলোড হয়নি');
    }
    setUploading(false);
  }

  const avatarEl = (avatar, name, size, level, verified) => (
    <AvatarFrame src={avatar} name={name} size={size} level={level || 'Free'} verified={!!verified} />
  );
  const [profileCard, setProfileCard] = useState(null);
  async function openUserProfile(u) {
    setProfileCard({ user_id: u.user_id, name: u.name, avatar_url: u.avatar, is_verified: u.is_verified, level: u.level, follower_count: u.follower_count || 0, is_following: u.is_following, messages_enabled: u.messages_enabled, loading: true });
    try {
      const { data } = await supabase.rpc('get_public_profile', { p_user_id: u.user_id });
      if (data?.success) setProfileCard((p) => (p && p.user_id === u.user_id ? { ...p, ...data.profile, user_id: u.user_id, level: u.level, loading: false } : p));
      else setProfileCard((p) => (p ? { ...p, loading: false } : p));
    } catch (e) { setProfileCard((p) => (p ? { ...p, loading: false } : p)); }
  }

  const levelBadgeEl = (level) => level === 'Crown'
    ? <span style={{ background: 'linear-gradient(135deg,#7c3aed,#facc15)', color: '#fff', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px', flexShrink: 0 }}>👑 Crown</span>
    : level === 'Gold'
    ? <span style={{ background: 'linear-gradient(135deg,#f59e0b,#facc15)', color: '#451a03', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px', flexShrink: 0 }}>👑 Gold</span>
    : level === 'Silver'
    ? <span style={{ background: 'linear-gradient(135deg,#9ca3af,#e5e7eb)', color: '#1f2937', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px', flexShrink: 0 }}>🥈 Silver</span>
    : null;

  const lastSeenLabel = (u) => {
    if (u.is_online) return 'Online';
    if (!u.last_seen_at) return 'Offline • কখনো active ছিল না';
    const mins = Math.max(0, Math.floor((Date.now() - new Date(u.last_seen_at).getTime()) / 60000));
    if (mins < 1) return 'Offline • এইমাত্র active';
    if (mins < 60) return `Offline • ${mins} মিনিট আগে active`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `Offline • ${hrs} ঘণ্টা আগে active`;
    return `Offline • ${Math.floor(hrs / 24)} দিন আগে active`;
  };

  // ===== Chat view =====
  if (chatTarget) {
    return (
      <div>
        <button onClick={() => setChatTarget(null)} style={{ background: 'none', border: 'none', color: '#065f46', fontWeight: 800, fontSize: 14, cursor: 'pointer', padding: '4px 0 10px' }}>← ইনবক্সে ফিরুন</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid #0aa15f', borderRadius: 16, padding: '10px 14px', marginBottom: 10 }}>
          {avatarEl(chatTarget.avatar, chatTarget.name, 44, chatTarget.level, chatTarget.is_verified)}
          <span style={{ color: '#fff', fontSize: 17, fontWeight: 900 }}>{chatTarget.name || 'ইউজার'}</span>{chatTarget.is_verified && <BlueTick size={18} label />}
          {msgOff && <span style={{ background: '#374151', color: '#d1d5db', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '3px 10px' }}>🔕 মেসেজ বন্ধ</span>}
        </div>
        {msgOff && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 14, padding: '12px 14px', marginBottom: 10, textAlign: 'center' }}>
            <p style={{ color: '#991b1b', fontWeight: 900, fontSize: 14, margin: 0 }}>🔕 এই ইউজার মেসেজ বন্ধ রেখেছে</p>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: '#1e1f22', border: '1px solid #3f4147', borderRadius: 16, padding: 12, minHeight: 280, maxHeight: 460, overflowY: 'auto' }}>
          {chatLoaded && msgs.length === 0 && (
            <p style={{ textAlign: 'center', color: '#a7f3d0', fontSize: 14, margin: 'auto 0' }}>এখনো কোনো মেসেজ নাই। প্রথম মেসেজটা পাঠাও!</p>
          )}
          {msgs.map((m) => {
            const mine = m.sender_id === uid;
            return (
              <div key={m.id} style={{ ...supportBubbleStyle(mine), background: mine ? 'linear-gradient(135deg,#059669,#0aa15f)' : '#ffffff' }}>
                {m.media_url && m.media_type === 'image' && (
                  <img src={m.media_url} alt="ছবি" onClick={() => window.open(m.media_url, '_blank')} style={{ width: 220, maxWidth: '100%', borderRadius: 12, display: 'block', cursor: 'pointer', marginBottom: m.message ? 6 : 0 }} />
                )}
                {m.media_url && m.media_type === 'video' && (
                  <video src={m.media_url} controls style={{ width: 240, maxWidth: '100%', borderRadius: 12, display: 'block', marginBottom: m.message ? 6 : 0 }} />
                )}
                {m.message}
                <span style={supportTimeStyle}>{new Date(m.created_at).toLocaleString('bn-BD')}</span>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
        {err && <p style={{ color: '#dc2626', fontSize: 13 }}>{err}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            style={{ display: 'none' }}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) handleAttach(f); }}
          />
          <button
            onClick={() => fileRef.current && fileRef.current.click()}
            disabled={msgOff || uploading || sending}
            aria-label="ছবি/ভিডিও পাঠাও"
            title="ছবি/ভিডিও পাঠাও"
            style={{ padding: '12px 14px', borderRadius: 14, border: '1px solid #a7f3d0', background: '#ecfdf5', fontSize: 17, cursor: msgOff ? 'not-allowed' : 'pointer', opacity: msgOff || uploading ? 0.5 : 1, flexShrink: 0 }}
          >
            {uploading ? '⏳' : '📎'}
          </button>
          <input
            type="text"
            placeholder={msgOff ? '🔕 মেসেজ বন্ধ' : 'মেসেজ লিখো...'}
            disabled={msgOff}
            value={text}
            maxLength={1000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(null, null); }}
            style={{ flex: 1, padding: '12px 14px', borderRadius: 14, border: '1px solid #a7f3d0', fontSize: 14, minWidth: 0 }}
          />
          <button
            onClick={() => sendMessage(null, null)}
            disabled={msgOff || sending || uploading || !text.trim()}
            style={{ padding: '12px 20px', borderRadius: 14, border: 'none', fontWeight: 800, fontSize: 14, cursor: 'pointer', background: 'linear-gradient(135deg,#f59e0b,#d97706)', color: '#1a1a1a', opacity: msgOff || sending || uploading || !text.trim() ? 0.5 : 1, flexShrink: 0 }}
          >
            {uploading ? 'আপলোড হচ্ছে...' : sending ? 'পাঠানো হচ্ছে...' : '📤 পাঠাও'}
          </button>
        </div>
      </div>
    );
  }

  // ===== Inbox view =====
  const q = userSearch.trim().toLowerCase();
  const shownConvs = (convs || []).filter((c) => !q || (c.name || '').toLowerCase().includes(q));
  const shownUsers = (allUsers || []).filter((u) => !q || (u.name || '').toLowerCase().includes(q));
  const sectionTitle = { color: '#065f46', fontSize: 16, fontWeight: 900, margin: '18px 0 8px' };
  return (
    <div>
      <input
        type="text"
        placeholder="নাম দিয়ে খুঁজো..."
        value={userSearch}
        onChange={(e) => setUserSearch(e.target.value)}
        style={{ width: '100%', padding: '12px 14px', borderRadius: 14, border: '1px solid #a7f3d0', fontSize: 14, boxSizing: 'border-box', background: '#ecfdf5' }}
      />

      <h3 style={sectionTitle}>💬 কথোপকথন</h3>
      {convs === null ? (
        <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 800, fontSize: 14 }}>মেসেজ লোড হচ্ছে...</p>
      ) : shownConvs.length === 0 ? (
        <div style={{ background: 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid #0aa15f', borderRadius: 16, padding: '20px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>📩</div>
          <p style={{ color: '#a7f3d0', fontWeight: 800, fontSize: 15, margin: 0 }}>এখনো কোনো মেসেজ নাই। নিচের সব ইউজার থেকে কাউকে বেছে মেসেজ পাঠাও।</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {shownConvs.map((c) => (
            <button
              key={c.user_id}
              onClick={() => setChatTarget({ user_id: c.user_id, name: c.name, avatar: c.avatar, level: c.level, messages_enabled: c.messages_enabled, is_verified: c.is_verified })}
              style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', background: 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid #0aa15f', borderRadius: 16, padding: '12px 14px', cursor: 'pointer', textAlign: 'left', boxSizing: 'border-box', boxShadow: '0 4px 14px rgba(4,35,26,0.25)' }}
            >
              {avatarEl(c.avatar, c.name, 50, c.level, c.is_verified)}
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><span style={{ color: '#fff', fontSize: 16, fontWeight: 800 }}>{c.name || 'ইউজার'}</span>{c.is_verified && <BlueTick />}{c.messages_enabled === false && <span style={{ background: '#374151', color: '#d1d5db', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px' }}>🔕 মেসেজ বন্ধ</span>}</span>
                <span style={{ display: 'block', color: '#a7f3d0', fontSize: 13, fontWeight: Number(c.unread_count) > 0 ? 900 : 600, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.last_message || ''}</span>
                <span style={{ display: 'block', color: '#6ee7b7', fontSize: 11, marginTop: 2 }}>{c.last_at ? new Date(c.last_at).toLocaleString('bn-BD') : ''}</span>
              </span>
              {Number(c.unread_count) > 0 && (
                <span style={{ background: '#dc2626', color: '#fff', fontSize: 12, fontWeight: 900, borderRadius: 999, padding: '2px 9px', flexShrink: 0 }}>{c.unread_count}</span>
              )}
              <span style={{ color: '#a7f3d0', fontSize: 20, fontWeight: 800, flexShrink: 0 }}>›</span>
            </button>
          ))}
        </div>
      )}

      <h3 style={sectionTitle}>👥 সব ইউজার</h3>
      {allUsers === null ? (
        <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 800, fontSize: 14 }}>ইউজার লোড হচ্ছে...</p>
      ) : usersErr ? (
        <p style={{ textAlign: 'center', color: '#dc2626', fontWeight: 800, fontSize: 14 }}>ইউজার লোড হয়নি, আবার চেষ্টা করো</p>
      ) : shownUsers.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#065f46', fontWeight: 800, fontSize: 14 }}>কোনো ইউজার পাওয়া যায়নি</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {shownUsers.map((u) => (
            <div
              key={u.user_id}
              onClick={() => openUserProfile(u)}
              style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', background: 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid #0aa15f', borderRadius: 16, padding: '12px 14px', cursor: 'pointer', textAlign: 'left', boxSizing: 'border-box', boxShadow: '0 4px 14px rgba(4,35,26,0.25)' }}
            >
              <span style={{ position: 'relative', flexShrink: 0, display: 'block' }}>
                {avatarEl(u.avatar, u.name, 50, u.level, u.is_verified)}
                <span style={{ position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, borderRadius: '50%', background: u.is_online ? '#22c55e' : '#9ca3af', border: '2px solid #04231a', boxSizing: 'border-box' }}></span>
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ color: '#fff', fontSize: 16, fontWeight: 800 }}>{u.name || 'ইউজার'}</span>{u.is_verified && <BlueTick />}
                  {levelBadgeEl(u.level)}
                  {u.messages_enabled === false && <span style={{ background: '#374151', color: '#d1d5db', fontSize: 11, fontWeight: 900, borderRadius: 999, padding: '2px 9px', flexShrink: 0 }}>🔕 মেসেজ বন্ধ</span>}
                </span>
                <span style={{ display: 'block', color: u.is_online ? '#4ade80' : '#a7f3d0', fontSize: 12, fontWeight: 700, marginTop: 3 }}>{lastSeenLabel(u)} · 👥 {toBnNum(u.follower_count || 0)} ফলোয়ার</span>
              </span>
              <FollowButton userId={u.user_id} following={u.is_following} compact />
              <span style={{ color: '#a7f3d0', fontSize: 20, fontWeight: 800, flexShrink: 0 }}>›</span>
            </div>
          ))}
        </div>
      )}
      <ProfileCardModal profile={profileCard} onClose={() => setProfileCard(null)} onMessage={(p) => { setProfileCard(null); setChatTarget({ user_id: p.user_id, name: p.name, avatar: p.avatar_url, level: p.level, messages_enabled: p.messages_enabled, is_verified: p.is_verified }); }} />
    </div>
  );
}

function AdminSupportChat() {
  const [threads, setThreads] = useState([]);
  const [names, setNames] = useState({});
  const [selected, setSelected] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [agentName, setAgentName] = useState(() => {
    try { return localStorage.getItem('sottoearn-agent-name') || 'Hasan'; } catch (e) { return 'Hasan'; }
  });
  const bottomRef = useRef(null);

  function changeAgentName(v) {
    setAgentName(v);
    try { localStorage.setItem('sottoearn-agent-name', v); } catch (e) {}
  }

  async function loadThreads() {
    const { data, error } = await supabase
      .from('support_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) { setErr(error.message); setLoaded(true); return; }
    const byUser = {};
    (data || []).forEach((m) => {
      if (!byUser[m.user_id]) byUser[m.user_id] = { user_id: m.user_id, last: m, unread: 0 };
      if (m.sender === 'user' && !m.is_read) byUser[m.user_id].unread += 1;
    });
    Object.values(byUser).forEach((th) => { th.closed = (data || []).filter((m) => m.user_id === th.user_id).every((m) => m.is_closed); });
    const list = Object.values(byUser).filter((th) => !th.closed).sort((a, b) => new Date(b.last.created_at) - new Date(a.last.created_at));
    setThreads(list);
    setLoaded(true);
    // User der nam anar chesta (profiles RLS allow na korle ID dekhabe)
    const ids = list.map((t) => t.user_id);
    if (ids.length > 0) {
      const { data: profs } = await supabase.from('profiles').select('id, full_name').in('id', ids);
      if (profs) {
        const map = {};
        profs.forEach((p) => { if (p.full_name) map[p.id] = p.full_name; });
        setNames(map);
      }
    }
  }

  async function loadThread(userId) {
    const { data, error } = await supabase
      .from('support_messages')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .limit(300);
    if (!error && data) {
      setMsgs(data);
      const unread = data.filter((m) => m.sender === 'user' && !m.is_read);
      if (unread.length > 0) {
        await supabase.from('support_messages').update({ is_read: true })
          .eq('user_id', userId).eq('sender', 'user').eq('is_read', false);
        loadThreads();
      }
    }
  }

  useEffect(() => {
    loadThreads();
    const t = setInterval(() => { loadThreads(); if (selected) loadThread(selected); }, 10000);
    return () => clearInterval(t);
  }, [selected]);

  useEffect(() => {
    try { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); } catch (e) {}
  }, [msgs.length, selected]);

  async function closeChat() {
    if (!selected) return;
    if (!window.confirm('Problem fix hoise? Chat close kore dibo?')) return;
    await supabase.from('support_messages').insert({ user_id: selected, sender: 'admin', message: '✅ তোমার problem fix হয়েছে। Chat close করা হলো। ধন্যবাদ!', agent_name: agentName.trim() || 'Hasan' });
    const { error } = await supabase.from('support_messages').update({ is_closed: true }).eq('user_id', selected);
    if (error) { setErr('Close হয়নি: ' + error.message); return; }
    setSelected(null); setMsgs([]); loadThreads();
  }
  async function sendReply() {
    const message = text.trim();
    if (!message || sending || !selected) return;
    setSending(true);
    setErr('');
    let { data, error } = await supabase
      .from('support_messages')
      .insert({ user_id: selected, sender: 'admin', message, agent_name: agentName.trim() || 'Hasan' })
      .select()
      .single();
    // agent_name column ekhono SQL diye add na hole name chara pathao (reply atkabe na)
    if (error && /agent_name/.test(error.message || '')) {
      const retry = await supabase
        .from('support_messages')
        .insert({ user_id: selected, sender: 'admin', message })
        .select()
        .single();
      data = retry.data;
      error = retry.error;
    }
    setSending(false);
    if (error) { setErr('মেসেজ পাঠানো যায়নি: ' + error.message); return; }
    setText('');
    if (data) setMsgs((prev) => [...prev, data]);
    loadThreads();
  }

  return (
    <div>
      <h2 style={{ marginTop: '24px' }}>💬 সাপোর্ট চ্যাট</h2>
      {err && <p style={{ color: '#dc2626', fontSize: 13 }}>{err}</p>}
      {!selected && (
        <>
          {loaded && threads.length === 0 && <p className="admin-empty">কোনো ইউজার মেসেজ দেয়নি। 🎉</p>}
          <div className="admin-list">
            {threads.map((t) => (
              <button
                key={t.user_id}
                onClick={() => { setSelected(t.user_id); setMsgs([]); loadThread(t.user_id); }}
                style={{ display: 'block', width: '100%', textAlign: 'left', background: '#ffffff', border: '1px solid #d1fae5', borderRadius: 14, padding: '12px 14px', marginBottom: 8, cursor: 'pointer' }}
              >
                <strong style={{ color: '#1a1a1a' }}>👤 {names[t.user_id] || ('ইউজার ' + String(t.user_id).slice(0, 8))}</strong>
                {t.unread > 0 && (
                  <span style={{ background: '#dc2626', color: '#fff', borderRadius: 999, padding: '2px 9px', fontSize: 11, fontWeight: 800, marginLeft: 8 }}>
                    {t.unread} নতুন মেসেজ
                  </span>
                )}
                <p style={{ margin: '5px 0 2px', color: '#374151', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {t.last.sender === 'admin' ? ('🛟 ' + (t.last.agent_name ? t.last.agent_name + ': ' : '')) : ''}{t.last.message}
                </p>
                <small style={{ color: '#6b7280' }}>🕒 {new Date(t.last.created_at).toLocaleString('bn-BD')}</small>
              </button>
            ))}
          </div>
        </>
      )}
      {selected && (
        <>
          <button className="back-btn" onClick={() => { setSelected(null); setMsgs([]); loadThreads(); }}>
            ← ইউজার বাছো
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <p style={{ fontWeight: 800, color: '#065f46', flex: 1 }}>👤 {names[selected] || ('ইউজার ' + String(selected).slice(0, 8))}</p>
            <button onClick={closeChat} style={{ padding: '9px 16px', borderRadius: 999, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 900, fontSize: 13, cursor: 'pointer' }}>✅ Problem Fix · Chat Close</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 16, padding: 12, minHeight: 240, maxHeight: 420, overflowY: 'auto' }}>
            {msgs.map((m) => (
              <div key={m.id} style={supportBubbleStyle(m.sender === 'admin')}>
                <strong style={{ fontSize: 11, display: 'block', opacity: 0.85 }}>{m.sender === 'admin' ? ('🛟 ' + (m.agent_name ? m.agent_name + ' • সাপোর্ট টিম' : 'সাপোর্ট টিম')) : 'তুমি'}</strong>
                {m.message}
                <span style={supportTimeStyle}>{new Date(m.created_at).toLocaleString('bn-BD')}</span>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
            <label style={{ fontSize: 13, fontWeight: 800, color: '#065f46', whiteSpace: 'nowrap' }}>🛟 এজেন্টের নাম:</label>
            <input
              type="text"
              list="support-agent-names"
              placeholder="এজেন্টের নাম লিখো"
              value={agentName}
              maxLength={30}
              onChange={(e) => changeAgentName(e.target.value)}
              style={{ flex: 1, padding: '9px 12px', borderRadius: 12, border: '1px solid #a7f3d0', fontSize: 14, fontWeight: 700 }}
            />
            <datalist id="support-agent-names">
              <option value="Hasan" />
              <option value="Akash" />
              <option value="Rakib" />
            </datalist>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <input
              type="text"
              placeholder="উত্তর লিখো..."
              value={text}
              maxLength={1000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') sendReply(); }}
              style={{ flex: 1, padding: '12px 14px', borderRadius: 14, border: '1px solid #a7f3d0', fontSize: 14 }}
            />
            <button
              onClick={sendReply}
              disabled={sending || !text.trim()}
              style={{ padding: '12px 20px', borderRadius: 14, border: 'none', fontWeight: 800, fontSize: 14, cursor: 'pointer', background: 'linear-gradient(135deg,#f59e0b,#d97706)', color: '#1a1a1a', opacity: sending || !text.trim() ? 0.6 : 1 }}
            >
              {sending ? 'পাঠানো হচ্ছে...' : '📤 উত্তর পাঠাও'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}


function AdminMonetization() {
  const [rows, setRows] = useState(null);
  const [msg, setMsg] = useState('');
  const [busyId, setBusyId] = useState('');
  function load() {
    supabase.rpc('admin_monetization_requests').then(({ data }) => {
      setRows(data?.success && Array.isArray(data.requests) ? data.requests : []);
    }).catch(() => setRows([]));
  }
  useEffect(() => { load(); }, []);
  async function decide(userId, approve) {
    if (busyId) return;
    setBusyId(userId); setMsg('');
    try {
      const { data, error } = await supabase.rpc('admin_set_monetization', { p_user_id: userId, p_approve: approve });
      if (error || !data?.success) throw new Error(data?.message || error?.message || 'fail');
      setMsg(approve ? '✅ Approve hoise, user notification paise' : '❌ Reject hoise, user notification paise');
      load();
    } catch (e) { setMsg('⚠️ ' + (e.message || 'Hoy nai')); }
    setBusyId('');
  }
  return (
    <div>
      <h2 style={{ marginTop: '24px' }}>💰 Monetization Apply</h2>
      <button className="admin-refresh" onClick={load}>🔄 রিফ্রেশ</button>
      {msg && <p className="admin-message">{msg}</p>}
      {rows === null ? <p>লোড হচ্ছে...</p> : rows.length === 0 ? (
        <p className="admin-empty">কোনো Monetization apply নাই</p>
      ) : (
        <div className="admin-list">
          {rows.map((r) => (
            <div className="admin-item" key={r.user_id}>
              <strong>{r.name} {r.status === 'pending' ? '⏳ Pending' : r.status === 'approved' ? '✅ Approved' : '❌ Rejected'}</strong>
              <p>📧 {r.email || '-'}</p>
              <p>📞 {r.phone || '-'}</p>
              <p>🎂 {r.date_of_birth || '-'} · Account {r.account_days} din</p>
              <p>📸 {r.posts} post · 👁️ {r.total_views} view</p>
              {r.avatar && <img src={r.avatar} alt="" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: '50%' }} />}
              {r.status === 'pending' && (
                <div className="admin-actions">
                  <button className="admin-approve" onClick={() => decide(r.user_id, true)} disabled={busyId === r.user_id}>✅ Approve</button>
                  <button className="admin-reject" onClick={() => decide(r.user_id, false)} disabled={busyId === r.user_id}>❌ Reject</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminPanel({ userRole }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [supportUnread, setSupportUnread] = useState(0);
  const [monetizationPending, setMonetizationPending] = useState(0);

  async function loadBadgeCounts() {
    try {
      const { count } = await supabase
        .from('support_messages')
        .select('id', { count: 'exact', head: true })
        .eq('sender', 'user')
        .eq('is_read', false)
        .eq('is_closed', false);
      setSupportUnread(count || 0);
    } catch (e) { /* badge load na hole menu atkabe na */ }
    if (userRole === 'admin') {
      try {
        const { data } = await supabase.rpc('admin_monetization_requests');
        const reqs = data?.success && Array.isArray(data.requests) ? data.requests : [];
        setMonetizationPending(reqs.filter((r) => r.status === 'pending').length);
      } catch (e) { /* badge load na hole menu atkabe na */ }
    }
  }

  useEffect(() => {
    loadBadgeCounts();
    const t = setInterval(loadBadgeCounts, 30000);
    return () => clearInterval(t);
  }, [userRole]);

  async function loadPending() {
    setLoading(true);
    setMessage('');
    const { data, error } = await supabase.rpc('get_pending_submissions');
    if (error) {
      setMessage(error.message);
      setItems([]);
    } else {
      setItems(data?.submissions || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadPending();
  }, []);

  async function approve(id) {
    setBusyId(id);
    const { data, error } = await supabase.rpc('approve_task_submission', { p_submission_id: id });
    if (error) {
      setMessage(error.message);
    } else if (data?.success) {
      const item = items.find((x) => x.id === id);
await loadPending();
if (item?.user_email) { await supabase.rpc('notify_user_by_email', { p_email: item.user_email, p_title: '✅ টাস্ক Approve হয়েছে!', p_message: `তোমার টাস্ক "${item.task_title}" approve হয়েছে। ${data.reward_coins} কয়েন পেয়েছো।`, p_type: 'task_approved' }); }
try { const { data: ps } = await supabase.rpc('get_push_by_email', { p_email: item.user_email }); await sendChromePush(ps, '✅ টাস্ক Approve হয়েছে!', `তোমার টাস্ক "${item.task_title}" approve হয়েছে। ${data.reward_coins} কয়েন পেয়েছো।`); } catch (e) {}
      setMessage(`Approve hoise! ${data.reward_coins} কয়েন দেওয়া হয়েছে।`);
    } else {
      setMessage(data?.message || 'Approve hoy nai।');
    }
    setBusyId(null);
  }

  async function reject(id) {
    setBusyId(id);
    const { data, error } = await supabase.rpc('reject_task_submission', { p_submission_id: id });
    if (error) {
      setMessage(error.message);
    } else if (data?.success) {
      const item = items.find((x) => x.id === id);
await loadPending();
if (item?.user_email) { await supabase.rpc('notify_user_by_email', { p_email: item.user_email, p_title: '❌ টাস্ক Reject হয়েছে', p_message: `তোমার টাস্ক "${item.task_title}" reject হয়েছে। আবার চেষ্টা করো।`, p_type: 'task_rejected' }); }
      setMessage('Reject kora hoise।');
    } else {
      setMessage(data?.message || 'Reject hoy nai।');
    }
    setBusyId(null);
  }const [workItems, setWorkItems] = useState([]);
const [workLoading, setWorkLoading] = useState(true);

async function loadPendingWork() {
  setWorkLoading(true);
  const { data, error } = await supabase.rpc('get_pending_order_work');
  if (error) {
    setMessage(error.message);
    setWorkItems([]);
  } else {
    setWorkItems(data?.work || []);
  }
  setWorkLoading(false);
}

useEffect(() => {
  if (userRole === 'admin') loadPendingWork();
}, [userRole]);

async function approveWork(id) {
  setBusyId(id);
  const { data, error } = await supabase.rpc('approve_order_work', { p_work_id: id });
  if (error) {
    setMessage(error.message);
  } else if (data?.success) {
    const w = workItems.find((x) => x.id === id);
await loadPendingWork();
if (w?.worker_email) { await supabase.rpc('notify_user_by_email', { p_email: w.worker_email, p_title: '💰 পেমেন্ট পেয়েছো!', p_message: `তোমার ${w.platform} ${w.service} কাজ approve হয়েছে। ${w.worker_reward} কয়েন পেয়েছো।`, p_type: 'payout' }); }
    setMessage('কাজ approve হয়েছে! ✅');
  } else {
    setMessage(data?.message || 'Approve হয়নি।');
  }
  setBusyId(null);
}

async function rejectWork(id) {
  setBusyId(id);
  const { data, error } = await supabase.rpc('reject_order_work', { p_work_id: id });
  if (error) {
    setMessage(error.message);
  } else if (data?.success) {
    const w = workItems.find((x) => x.id === id);
await loadPendingWork();
if (w?.worker_email) { await supabase.rpc('notify_user_by_email', { p_email: w.worker_email, p_title: '❌ কাজ Reject হয়েছে', p_message: `তোমার ${w.platform} ${w.service} কাজ reject হয়েছে। আবার চেষ্টা করো।`, p_type: 'work_rejected' }); }
    setMessage('কাজ reject হয়েছে।');
  } else {
    setMessage(data?.message || 'Reject হয়নি।');
  }
  setBusyId(null);
}
const [deposits, setDeposits] = useState([]);
const [depLoading, setDepLoading] = useState(true);const [pendingWds, setPendingWds] = useState([]);const [wdResult, setWdResult] = useState('');

async function loadDeposits() {
  setDepLoading(true);
  const { data, error } = await supabase.rpc('get_pending_deposits');
  if (error) {
    setMessage(error.message);
    setDeposits([]);
  } else {
    setDeposits(data?.deposits || []);
  }
  setDepLoading(false);
}

useEffect(() => {
  if (userRole === 'admin') loadDeposits();
}, [userRole]);

async function approveDeposit(id) {
  setBusyId(id);
  const { data, error } = await supabase.rpc('admin_approve_deposit', { p_deposit_id: id });
  if (error) {
    setMessage(error.message);
  } else if (data?.success) {
    const dep = deposits.find((x) => x.id === id);
await loadDeposits();
if (dep?.user_email) { await supabase.rpc('notify_user_by_email', { p_email: dep.user_email, p_title: '💰 Deposit Approve হয়েছে!', p_message: `তোমার ৳${dep.amount_taka} deposit approve হয়েছে। ${data.coins} কয়েন পেয়েছো।`, p_type: 'deposit_approved' }); }
    setMessage(`Deposit approve hoise! ${data.coins} কয়েন দেওয়া হয়েছে।`);
  } else {
    setMessage(data?.message || 'Approve hoy nai।');
  }
  setBusyId(null);
}

async function rejectDeposit(id) {
  setBusyId(id);
  const { data, error } = await supabase.rpc('admin_reject_deposit', { p_deposit_id: id });
  if (error) {
    setMessage(error.message);
  } else if (data?.success) {
    const dep = deposits.find((x) => x.id === id);
await loadDeposits();
if (dep?.user_email) { await supabase.rpc('notify_user_by_email', { p_email: dep.user_email, p_title: '❌ Deposit Reject হয়েছে', p_message: `তোমার ৳${dep.amount_taka} deposit reject হয়েছে।`, p_type: 'deposit_rejected' }); }
    setMessage('Deposit reject kora hoise।');
  } else {
    setMessage(data?.message || 'Reject hoy nai।');
  }
  setBusyId(null);
}

async function loadPendingWds() {
  const { data, error } = await supabase.rpc('get_all_withdrawals');
  if (error) {
    setMessage(error.message);
    setPendingWds([]);
  } else {
    setPendingWds(data?.withdrawals || []);
  }
}

useEffect(() => {
  if (userRole === 'admin') loadPendingWds();
}, [userRole]);

async function approveWithdrawal(id) {
  setBusyId(id);
  setWdResult('⏳ Approve hocche…');
  try {
    const { data, error } = await supabase.rpc('admin_approve_withdrawal', { p_id: id });
    if (error) throw new Error(error.message);
    if (!data?.success) throw new Error(data?.message || 'Approve hoy nai।');
    const wd = pendingWds.find((x) => x.id === id);
    try { await loadPendingWds(); } catch (e) {}
    try {
      if (wd?.user_email) { await supabase.rpc('notify_user_by_email', { p_email: wd.user_email, p_title: '💸 Withdrawal Approve হয়েছে!', p_message: `তোমার ৳${wd.amount_taka} (${wd.method}) withdrawal approve হয়েছে। টাকা পাঠানো হয়েছে।`, p_type: 'withdrawal_approved' }); }
try { const { data: ps } = await supabase.rpc('get_push_by_email', { p_email: wd.user_email }); await sendChromePush(ps, '💸 Payment পাঠানো হয়েছে!', `তোমার ৳${wd.amount_taka} (${wd.method}) withdrawal approve হয়েছে। টাকা পাঠানো হয়েছে।`); } catch (e) {}
    } catch (e) {}
    setWdResult('✅ Withdrawal approve hoise!');
    setMessage('Withdrawal approve hoise!');
  } catch (e) {
    setWdResult('❌ ' + (e?.message || 'Approve hoy nai।'));
    setMessage(e?.message || 'Approve hoy nai।');
  } finally {
    setBusyId(null);
  }
}

async function rejectWithdrawal(id) {
  setBusyId(id);
  setWdResult('⏳ Reject hocche…');
  try {
    const { data, error } = await supabase.rpc('admin_reject_withdrawal', { p_id: id });
    if (error) throw new Error(error.message);
    if (!data?.success) throw new Error(data?.message || 'Reject hoy nai।');
    const wd = pendingWds.find((x) => x.id === id);
    try {
      await loadPendingWds();
    } catch (e) {}
    try {
      if (wd?.user_email) {
        await supabase.rpc('notify_user_by_email', {
          p_email: wd.user_email,
          p_title: '❌ Withdrawal Reject হয়েছে',
          p_message: `তোমার ৳${wd.amount_taka} (${wd.method}) withdrawal reject হয়েছে। ${wd.coins_spent} কয়েন ফেরত দেওয়া হয়েছে।`,
          p_type: 'withdrawal_rejected'
        });
      }
    } catch (e) {}
    setWdResult('✅ Withdrawal reject kora hoise, coin ferot dewa hoise।');
    setMessage('Withdrawal reject kora hoise, coin ferot dewa hoise।');
  } catch (e) {
    setWdResult('❌ ' + (e?.message || 'Reject hoy nai।'));
    setMessage(e?.message || 'Reject hoy nai।');
  } finally {
    setBusyId(null);
  }
}
const [orders, setOrders] = useState([]);
const [ordLoading, setOrdLoading] = useState(true);
const [orderMsgs, setOrderMsgs] = useState([]);
const [orderMsgNames, setOrderMsgNames] = useState({});

async function loadOrders() {
  setOrdLoading(true);
  const { data, error } = await supabase.rpc('get_service_orders');
  if (error) {
    setMessage(error.message);
    setOrders([]);
  } else {
    setOrders(data?.orders || []);
  }
  setOrdLoading(false);
  // Order message load (table na thakle khali dekhabe, crash hobe na)
  try {
    const { data: oms, error: omErr } = await supabase.from('order_messages')
      .select('*').order('created_at', { ascending: false }).limit(100);
    if (!omErr && oms) {
      setOrderMsgs(oms);
      const ids = [...new Set(oms.map((m) => m.user_id))];
      if (ids.length > 0) {
        const { data: profs } = await supabase.from('profiles').select('id, full_name').in('id', ids);
        if (profs) {
          const map = {};
          profs.forEach((p) => { if (p.full_name) map[p.id] = p.full_name; });
          setOrderMsgNames(map);
        }
      }
    } else {
      setOrderMsgs([]);
    }
  } catch (e) { setOrderMsgs([]); }
}

useEffect(() => {
  if (userRole === 'admin') loadOrders();
}, [userRole]);

async function completeOrder(id) {
  setBusyId(id);
  const { data, error } = await supabase.rpc('complete_service_order', { p_id: id });
  if (error) {
    setMessage(error.message);
  } else if (data?.success) {
    const o = orders.find((x) => x.id === id);
await loadOrders();
if (o?.user_email) { await supabase.rpc('notify_user_by_email', { p_email: o.user_email, p_title: '✅ অর্ডার Complete হয়েছে!', p_message: `তোমার ${o.platform} ${o.service} (${o.quantity}টি) অর্ডার complete হয়েছে।`, p_type: 'order_approved' }); }
    setMessage('অর্ডার complete হয়েছে! ✅');
  } else {
    setMessage(data?.message || 'Complete hoy nai।');
  }
  setBusyId(null);
}

async function rejectOrder(id) {
  setBusyId(id);
  const { data, error } = await supabase.rpc('reject_service_order', { p_id: id });
  if (error) {
    setMessage(error.message);
  } else if (data?.success) {
    const o = orders.find((x) => x.id === id);
await loadOrders();
if (o?.user_email) { await supabase.rpc('notify_user_by_email', { p_email: o.user_email, p_title: '❌ অর্ডার বাতিল হয়েছে', p_message: `তোমার ${o.platform} ${o.service} অর্ডার বাতিল হয়েছে। ${o.coins_spent} কয়েন ফেরত দেওয়া হয়েছে।`, p_type: 'order_rejected' }); }
    setMessage('অর্ডার বাতিল হয়েছে, কয়েন ফেরত দেওয়া হয়েছে।');
  } else {
    setMessage(data?.message || 'Reject hoy nai।');
  }
  setBusyId(null);
}

const [stats, setStats] = useState(null);const [sourceStats, setSourceStats] = useState(null);const [visibleCount, setVisibleCount] = useState(20);
const [adminTab, setAdminTab] = useState('tasks');
const [showTodayJoins, setShowTodayJoins] = useState(false);

async function loadSourceStats() {
  const { data } = await supabase.rpc('get_source_stats');
  if (data?.success) setSourceStats(data);
}
async function loadStats() {
  const { data, error } = await supabase.rpc('get_admin_stats');
  if (error) {
    setMessage(error.message);
    setStats(null);
  } else if (data?.success) {
    setStats(data);
  } else {
    setMessage(data?.message || 'Stats load hoy nai।');
  }
}

const [coinReport, setCoinReport] = useState(null);
const [coinError, setCoinError] = useState('');
const [userAnalysis, setUserAnalysis] = useState(null);

async function openUserAnalysis(uid) {
  setUserAnalysis({ loading: true });
  const { data, error } = await supabase.rpc('get_user_coin_analysis', { p_user_id: uid });
  if (error) { alert(error.message); setUserAnalysis(null); return; }
  if (data?.success) {
    let detail = {};
    try { const r = await supabase.rpc('get_admin_user_detail', { p_user_id: uid }); if (r.data?.success) detail = r.data; } catch (e) {}
    setUserAnalysis({ ...data, ...detail });
  }
  else { alert(data?.message || 'লোড হয় নাই'); setUserAnalysis(null); }
}
const srcName = { game_reward: '🎮 গেম', daily_bonus: '🎁 ডেইলি বোনাস', task_reward: '📋 টাস্ক', task_approve: '📋 টাস্ক', referral: '👥 রেফারেল', referral_bonus: '👥 রেফারেল', video_ad: '📺 ভিডিও অ্যাড', spin: '🎡 লাকি স্পিন', lucky_spin: '🎡 লাকি স্পিন', deposit: '💰 ডিপোজিট', service_work: '🛠️ সার্ভিস কাজ', order_work: '🛠️ অর্ডার কাজ', service_order_refund: '↩️ অর্ডার রিফান্ড', admin_zero_balance: '🚫 অ্যাডমিন ব্যালেন্স 0', admin_restore_coins: '↩️ অ্যাডমিন কয়েন ফেরত', admin_add_coins: '🪙 অ্যাডমিন কয়েন দিয়েছে', withdrawal: '💸 উইথড্রয়াল' };

async function loadCoinReport() {
  const { data, error } = await supabase.rpc('get_coin_income_report');
  if (error) { setCoinError(error.message); return; }
  if (data?.success) { setCoinReport(data); setCoinError(''); }
  else setCoinError(data?.message || 'লোড হয় নাই');
}

async function adminLimitUser(uid, days) {
  const durText = days == null ? 'স্থায়ী' : days + ' দিন';
  const reason = prompt(durText + ' limit — karon likho (user ke dekhabe):');
  if (reason === null) return;
  const { data, error } = await supabase.rpc('limit_user', { p_user_id: uid, p_reason: reason, p_days: days });
  if (!error && data?.success) { alert('✅ User ' + durText + ' limited'); setLimitPick(null); loadCoinReport(); loadAdminUsers(); }
  else alert(data?.message || error?.message || 'Hoy nai');
}

async function adminUnlimitUser(uid) {
  const { data, error } = await supabase.rpc('unlimit_user', { p_user_id: uid });
  if (!error && data?.success) { alert('✅ Limit tule newa hoise'); loadCoinReport(); loadAdminUsers(); }
  else alert(data?.message || error?.message || 'Hoy nai');
}

const [verifyBusyId, setVerifyBusyId] = useState(null);
const [verifyConfirm, setVerifyConfirm] = useState(null);
const [adminToast, setAdminToast] = useState(null);
useEffect(() => {
  if (!adminToast) return;
  const t = setTimeout(() => setAdminToast(null), 3000);
  return () => clearTimeout(t);
}, [adminToast]);
async function adminToggleVerified(u) {
  setVerifyBusyId(u.id);
  const { data, error } = await supabase.rpc('admin_set_verified', { p_user_id: u.id, p_verified: !u.is_verified });
  setVerifyBusyId(null);
  if (!error && data?.success) {
    setAdminUsers((prev) => prev.map((x) => x.id === u.id ? { ...x, is_verified: !u.is_verified } : x));
    setAdminToast({ ok: true, text: u.is_verified ? 'Blue Tick সরানো হয়েছে' : '✔️ Blue Tick দেওয়া হয়েছে' });
  } else setAdminToast({ ok: false, text: '❌ ' + (data?.message || error?.message || 'হয় নাই, আবার চেষ্টা করো') });
}

async function adminZeroBalance(uid) {
  if (!confirm('Sotti balance 0 kore dibo? Ei kaj ferano jabe na!')) return;
  const { data, error } = await supabase.rpc('zero_user_balance', { p_user_id: uid });
  if (!error && data?.success) { alert('✅ Balance 0 kora hoise (age chilo ' + (data.old_balance || 0) + ' coin)'); loadCoinReport(); loadAdminUsers(); }
  else alert(data?.message || error?.message || 'Hoy nai');
}

async function adminRestoreCoins(uid) {
  if (!confirm('Balance 0 korar somoy joto coin kata hoisilo, toto coin ferot dibo?')) return;
  const { data, error } = await supabase.rpc('admin_restore_zeroed_coins', { p_user_id: uid });
  if (!error && data?.success) { alert('✅ ' + data.restored + ' coin ferot deya hoise. Ekhon balance: ' + data.new_balance + ' coin'); loadCoinReport(); loadAdminUsers(); }
  else alert(data?.message || error?.message || 'Hoy nai');
}

async function adminAddCoins(uid) {
  const input = prompt('Koto coin jog korba? Amount likho (jemon: 25)');
  if (input === null) return;
  const amount = parseInt(String(input).trim(), 10);
  if (!amount || amount <= 0) { alert('Sothik amount likho'); return; }
  if (!confirm(amount + ' coin jog kore dibo?')) return;
  const { data, error } = await supabase.rpc('admin_add_coins', { p_user_id: uid, p_coins: amount });
  if (!error && data?.success) { alert('✅ ' + data.added + ' coin jog hoise. Ekhon balance: ' + data.new_balance + ' coin'); loadCoinReport(); loadAdminUsers(); }
  else alert(data?.message || error?.message || 'Hoy nai');
}

function limitLeftText(until) {
  const ms = new Date(until).getTime() - Date.now();
  if (ms <= 0) return 'মেয়াদ শেষ';
  const d = Math.floor(ms / (1000 * 60 * 60 * 24));
  const h = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  return d > 0 ? d + ' দিন ' + h + ' ঘণ্টা বাকি' : h + ' ঘণ্টা বাকি';
}

useEffect(() => {
  if (userRole === 'admin') { loadStats(); loadCoinReport(); loadSourceStats(); }
}, [userRole]);
const [adminUsers, setAdminUsers] = useState([]);
const [userIssues, setUserIssues] = useState([]);
const [issuesLoading, setIssuesLoading] = useState(false);
async function loadUserIssues() { setIssuesLoading(true); const { data, error } = await supabase.rpc('get_user_issues'); setIssuesLoading(false); if (!error && data?.success) setUserIssues(data.issues || []); }
const [refSummary, setRefSummary] = useState([]);
const [refRows, setRefRows] = useState([]);
const [refLoading, setRefLoading] = useState(false);
const [refError, setRefError] = useState('');

async function loadAdminReferrals() {
  setRefLoading(true);
  const { data, error } = await supabase.rpc('admin_get_referrals');
  if (error) {
    setRefError(error.message);
    setRefSummary([]); setRefRows([]);
  } else if (data?.success) {
    setRefSummary(data.summary || []);
    setRefRows(data.referrals || []);
    setRefError('');
  } else {
    setRefError(data?.message || 'রেফারেল লোড হয় নাই');
    setRefSummary([]); setRefRows([]);
  }
  setRefLoading(false);
}

useEffect(() => {
  if (userRole === 'admin' && adminTab === 'referrals') loadAdminReferrals();
}, [userRole, adminTab]);
const [annTitle, setAnnTitle] = useState('');
const [annMsg, setAnnMsg] = useState('');
const [annBusy, setAnnBusy] = useState(false);
async function sendAnnouncement() {
  if (!annTitle.trim() || !annMsg.trim()) { alert('Title ar message likho'); return; }
  if (!confirm('Sob user ke ei announcement pathabe?')) return;
  setAnnBusy(true);
  const { data, error } = await supabase.rpc('admin_send_announcement', { p_title: annTitle, p_message: annMsg });
  setAnnBusy(false);
  if (!error && data?.success) {
    try {
      const { data: subsData } = await supabase.rpc('admin_get_push_subscriptions');
      if (subsData?.success && subsData.subs?.length) {
        await fetch('https://sottoearn-welcome.hasanmiahasan7777.workers.dev/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: '📢 ' + annTitle, message: annMsg, subs: subsData.subs }) });
      }
    } catch (e) {}
    alert('✅ ' + data.sent + ' jon user ke pathano hoise'); setAnnTitle(''); setAnnMsg('');
  }
  else alert(data?.message || error?.message || 'Hoy nai');
}
const [limitPick, setLimitPick] = useState(null);
const [usersLoading, setUsersLoading] = useState(false);
const [userSearch, setUserSearch] = useState('');

async function loadAdminUsers() {
  setUsersLoading(true);
  const { data, error } = await supabase.rpc('get_admin_users');
  if (error) {
    setMessage(error.message);
    setAdminUsers([]);
  } else if (data?.success) {
    setAdminUsers(data.users || []);
  } else {
    setMessage(data?.reason || 'লোড হয় নাই');
    setAdminUsers([]);
  }
  setUsersLoading(false);
}

useEffect(() => {
  if (userRole === 'admin') { loadAdminUsers(); loadUserIssues(); }
}, [userRole]);

const filteredUsers = adminUsers.filter((u) =>
  (u.name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
  (u.email || '').toLowerCase().includes(userSearch.toLowerCase())
).slice().sort((a, b) => {
  const ta = a.last_seen_at ? new Date(a.last_seen_at).getTime() : 0;
  const tb = b.last_seen_at ? new Date(b.last_seen_at).getTime() : 0;
  return tb - ta;
});
  return (
    <div className="admin-panel">
      {adminToast && (
        <div style={{ position: 'fixed', top: 14, left: '50%', transform: 'translateX(-50%)', zIndex: 9999, maxWidth: '92vw', padding: '13px 20px', borderRadius: 999, background: adminToast.ok ? 'linear-gradient(135deg,#059669,#0aa15f)' : 'linear-gradient(135deg,#dc2626,#b91c1c)', color: '#fff', fontSize: 15, fontWeight: 900, textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.35)' }}>{adminToast.text}</div>
      )}
      {verifyConfirm && (
        <div onClick={() => setVerifyConfirm(null)} style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 340, background: '#fff', borderRadius: 20, padding: '26px 22px 20px', textAlign: 'center', boxShadow: '0 24px 60px rgba(0,0,0,0.4)' }}>
            <div style={{ margin: '0 auto 14px', display: 'flex', justifyContent: 'center' }}><BlueTick size={56} grey={!!verifyConfirm.is_verified} /></div>
            <p style={{ margin: '0 0 20px', fontSize: 17, fontWeight: 800, color: '#111827', lineHeight: 1.45 }}>{verifyConfirm.is_verified ? ((verifyConfirm.name || 'ইউজার') + ' এর Blue Tick সরাতে চাও?') : ('✔️ ' + (verifyConfirm.name || 'ইউজার') + ' কে Blue Tick দিতে চাও?')}</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setVerifyConfirm(null)} style={{ flex: 1, padding: '13px 10px', borderRadius: 12, border: 'none', background: '#e5e7eb', color: '#374151', fontSize: 15, fontWeight: 900, cursor: 'pointer' }}>না, Cancel</button>
              <button onClick={() => { const u = verifyConfirm; setVerifyConfirm(null); adminToggleVerified(u); }} style={{ flex: 1, padding: '13px 10px', borderRadius: 12, border: 'none', background: verifyConfirm.is_verified ? 'linear-gradient(135deg,#6b7280,#4b5563)' : 'linear-gradient(135deg,#0ea5e9,#2563eb)', color: '#fff', fontSize: 15, fontWeight: 900, cursor: 'pointer', boxShadow: '0 6px 18px rgba(37,99,235,0.35)' }}>হ্যাঁ, Confirm</button>
            </div>
          </div>
        </div>
      )}
      <h2>🛡️ অ্যাডমিন প্যানেল</h2>
      <p>উপরের মেনু থেকে সেকশন বেছে নাও।</p>
<div className="admin-stats">
  <div className="admin-stat">
    <strong>{items.length}</strong>
    <span>Pending Task</span>
  </div>
  <button type="button" className="admin-stat admin-stat-ok" onClick={() => { setShowTodayJoins(!showTodayJoins); loadAdminUsers(); }} style={{ border: showTodayJoins ? '3px solid #facc15' : 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
    <strong>{adminUsers.filter((u) => u.joined_at && new Date(u.joined_at).toDateString() === new Date().toDateString()).length}</strong>
    <span>আজকে Join {showTodayJoins ? '▲' : '▼'}</span>
  </button>
  <div className="admin-stat">
    <strong>{adminUsers.length}</strong>
    <span>মোট User</span>
  </div>
  <div className="admin-stat admin-stat-ok">
    <strong>🟢 {adminUsers.filter((u) => u.last_seen_at && (Date.now() - new Date(u.last_seen_at).getTime()) < 5 * 60 * 1000).length}</strong>
    <span>এখন Active</span>
  </div>
</div>
{showTodayJoins && (
  <div style={{ background: 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid #0aa15f', borderRadius: 16, padding: '14px 16px', margin: '10px 0' }}>
    <p style={{ margin: '0 0 8px', color: '#4ade80', fontWeight: 900, fontSize: 15 }}>🆕 আজকে যারা Join করেছে ({adminUsers.filter((u) => u.joined_at && new Date(u.joined_at).toDateString() === new Date().toDateString()).length} জন)</p>
    {adminUsers.filter((u) => u.joined_at && new Date(u.joined_at).toDateString() === new Date().toDateString()).length === 0
      ? <p style={{ margin: 0, color: '#a7f3d0', fontWeight: 700, fontSize: 13.5 }}>আজকে কেউ Join করেনি</p>
      : adminUsers.filter((u) => u.joined_at && new Date(u.joined_at).toDateString() === new Date().toDateString()).slice().sort((a, b) => new Date(b.joined_at) - new Date(a.joined_at)).map((u) => (
        <button key={'join-' + u.id} onClick={() => openUserAnalysis(u.id)} style={{ display: 'block', width: '100%', textAlign: 'left', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(167,243,208,0.35)', borderRadius: 10, padding: '9px 11px', margin: '5px 0', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>
          👤 {u.name || 'নাম নাই'} {u.is_verified ? '✔️' : ''}<br />
          <span style={{ color: '#a7f3d0', fontWeight: 700, fontSize: 12.5 }}>📧 {u.email} · 🕒 {new Date(u.joined_at).toLocaleTimeString('bn-BD', { hour: 'numeric', minute: '2-digit' })} · {u.provider === 'google' ? '🔵 Google' : '✉️ Email'}{u.source && u.source !== 'unknown' ? ' · 🌍 ' + u.source : ''}</span>
          <span style={{ float: 'right' }}>›</span>
        </button>
      ))}
  </div>
)}
<button className="admin-refresh" onClick={() => { loadPending(); loadBadgeCounts(); if (userRole === 'admin') { loadAdminUsers(); loadDeposits(); loadStats(); loadCoinReport(); loadOrders(); loadPendingWds(); loadSourceStats(); loadUserIssues(); loadPendingWork(); } }} disabled={loading}>
        🔄 রিফ্রেশ করো
      </button>
      {/* Admin top menu — professional tabs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, padding: '12px 0', marginTop: 10 }}>
        {[
          ['tasks', '📋', 'টাস্ক'],
          ['support', '💬', 'সাপোর্ট চ্যাট'],
          ...(userRole === 'admin' ? [['monetization', '💰', 'Monetization'], ['referrals', '👥', 'রেফারেল'], ['users', '👤', 'ইউজার'], ['stats', '📊', 'হিসাব'], ['coins', '🪙', 'কয়েন রিপোর্ট'], ['deposits', '🏦', 'ডিপোজিট'], ['work', '👷', 'অর্ডার কাজ'], ['withdrawals', '💸', 'উইথড্রয়াল'], ['orders', '🛍️', 'সার্ভিস অর্ডার'], ['issues', '⚠️', 'User Issue'], ['announce', '📢', 'Announcement']] : []),
        ].map(([k, icon, label]) => {
          const badge = { tasks: items.length, support: supportUnread, monetization: monetizationPending, deposits: deposits.length, withdrawals: pendingWds.filter((w) => w.status === 'pending').length, orders: orders.filter((o) => o.status === 'pending').length, work: workItems.length, issues: userIssues.filter((i) => i.status !== 'resolved' && i.status !== 'closed').length }[k] || 0;
          return (
          <button key={k} onClick={() => { setAdminTab(k); if (k === 'issues') loadUserIssues(); }} style={{ position: 'relative', padding: '16px 6px 13px', borderRadius: 18, border: adminTab === k ? '2px solid #facc15' : '2px solid #d1fae5', fontWeight: 900, fontSize: 13, cursor: 'pointer', background: adminTab === k ? 'linear-gradient(145deg,#065f46,#059669)' : 'linear-gradient(145deg,#ffffff,#ecfdf5)', color: adminTab === k ? '#fff' : '#065f46', boxShadow: adminTab === k ? '0 8px 20px rgba(5,150,105,0.35)' : '0 4px 12px rgba(6,95,70,0.08)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}>
            {badge > 0 && <span style={{ position: 'absolute', top: -8, right: -6, minWidth: 24, height: 24, padding: '0 7px', borderRadius: 999, background: 'linear-gradient(135deg,#ef4444,#dc2626)', color: '#fff', fontSize: 13, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff', boxShadow: '0 4px 10px rgba(220,38,38,0.45)', zIndex: 2 }}>{badge > 99 ? '99+' : badge}</span>}
            <span style={{ fontSize: 28, lineHeight: 1 }}>{icon}</span>
            <span>{label}</span>
          </button>
          );
        })}
      </div>

      {message && <p className="admin-message">{message}</p>}

      {adminTab === 'tasks' && (<>{loading ? (
        <p>লোড হচ্ছে...</p>
      ) : items.length === 0 ? (
        <p className="admin-empty">কোনো pending task নাই। 🎉</p>
      ) : (
        <div className="admin-list">
          {items.map((item) => (
            <div className="admin-item" key={item.id}>
              <strong>{item.task_title}</strong>
              <p>👤 {item.user_email}</p>
              <p>🪙 {item.reward_coins} কয়েন</p>
              <p>📝 Proof: {item.proof}</p>{item.proof && item.proof.startsWith('http') && <a href={item.proof} target="_blank" rel="noreferrer"><img src={item.proof} alt="প্রমাণ" style={{ maxWidth: '100%', borderRadius: '8px', marginTop: '6px' }} /></a>}
              <p>🕒 {new Date(item.submitted_at).toLocaleString('bn-BD')}</p>
              <div className="admin-actions">
                <button
                  className="admin-approve"
                  onClick={() => approve(item.id)}
                  disabled={busyId === item.id}
                >
                  ✅ Approve
                </button>
                <button
                  className="admin-reject"
                  onClick={() => reject(item.id)}
                  disabled={busyId === item.id}
                >
                  ❌ Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}</>)}{adminTab === 'support' && (<AdminSupportChat />)}{userRole === 'admin' && (<>
{adminTab === 'monetization' && (<AdminMonetization />)}{adminTab === 'referrals' && (<><h2 style={{ marginTop: '24px' }}>👥 কে কয়টা রেফার করেছে</h2>
<button className="admin-refresh" onClick={loadAdminReferrals} disabled={refLoading}>{refLoading ? 'লোড হচ্ছে...' : '🔄 রিফ্রেশ'}</button>
{refLoading ? (
  <p>লোড হচ্ছে...</p>
) : refError ? (
  <p className="admin-empty">⚠️ {refError}</p>
) : refSummary.length === 0 ? (
  <p className="admin-empty">কোনো রেফারেল নাই</p>
) : (<>
  <div className="admin-list">
    {refSummary.map((r, i) => (
      <div className="admin-item" key={(r.email || r.name) + i}>
        <strong>#{i + 1} 👤 {r.name} — {r.total_refers} জন রেফার করেছে</strong>
        <p>📧 {r.email || '—'}</p>
        <p>✅ ভেরিফাইড: {r.verified_count} · ⏳ পেন্ডিং: {r.pending_count} · 🪙 রিওয়ার্ড: {r.total_reward_coin} কয়েন</p>
      </div>
    ))}
  </div>
  <h2 style={{ marginTop: '24px' }}>👥 সব রেফারেল ({refRows.length} টি)</h2>
  <div className="admin-list">
    {refRows.map((r) => (
      <div className="admin-item" key={r.id}>
        <strong>👤 {r.referrer_name} → {r.referred_name}</strong>
        <p>📧 {r.referrer_email || '—'} → {r.referred_email || '—'}</p>
        <p>{r.display_status === 'verified' ? '✅ ভেরিফাইড' : r.display_status === 'checking' ? '🔍 চেক হচ্ছে' : '⏳ পেন্ডিং'} · 🪙 রিওয়ার্ড: {r.reward_coins} কয়েন</p>
        <p>📅 লগইন দিন: {r.login_days} · ✅ অনুমোদিত টাস্ক: {r.approved_tasks}</p>
        <p>🕒 {new Date(r.created_at).toLocaleString('bn-BD')}</p>
      </div>
    ))}
  </div>
</>)}</>)}
{adminTab === 'users' && (<><h2 style={{ marginTop: '24px' }}>👥 ইউজার লিস্ট ({adminUsers.length} জন) · আজকে join {adminUsers.filter((u) => u.joined_at && new Date(u.joined_at).toDateString() === new Date().toDateString()).length} জন</h2>
<div style={{ background: 'linear-gradient(135deg,#04231a,#065f46)', border: '1px solid #0aa15f', borderRadius: 16, padding: '14px 16px', marginBottom: 12 }}>
  <p style={{ margin: '0 0 8px', color: '#4ade80', fontWeight: 900, fontSize: 15 }}>🟢 এখন Active আছে: {adminUsers.filter((u) => u.last_seen_at && (Date.now() - new Date(u.last_seen_at).getTime()) < 5 * 60 * 1000).length} জন</p>
  {adminUsers.filter((u) => u.last_seen_at && (Date.now() - new Date(u.last_seen_at).getTime()) < 5 * 60 * 1000).length === 0
    ? <p style={{ margin: 0, color: '#a7f3d0', fontWeight: 700, fontSize: 13.5 }}>এখন কেউ active নাই। নিচে সবার শেষ active সময় দেওয়া আছে।</p>
    : adminUsers.filter((u) => u.last_seen_at && (Date.now() - new Date(u.last_seen_at).getTime()) < 5 * 60 * 1000).map((u) => (
      <button key={'act-' + u.id} onClick={() => openUserAnalysis(u.id)} style={{ display: 'block', width: '100%', textAlign: 'left', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(167,243,208,0.35)', borderRadius: 10, padding: '8px 10px', margin: '5px 0', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>● {u.name || 'নাম নাই'} <span style={{ color: '#a7f3d0', fontWeight: 700, fontSize: 12.5 }}>({u.email})</span> <span style={{ float: 'right' }}>›</span></button>
    ))}
</div>
<input type="text" placeholder="🔍 নাম বা ইমেইল খুঁজো..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '12px', border: '1px solid #d1d5db', marginBottom: '10px' }} />
<button className="admin-refresh" onClick={loadAdminUsers} disabled={usersLoading}>{usersLoading ? 'লোড হচ্ছে...' : '🔄 রিফ্রেশ'}</button>
{usersLoading ? (
  <p>লোড হচ্ছে...</p>
) : filteredUsers.length === 0 ? (
  <p className="admin-empty">কোনো ইউজার পাওয়া যায়নি।</p>
) : (
  <div className="admin-list">
    {filteredUsers.map((u) => {
      const lastSeen = u.last_seen_at ? new Date(u.last_seen_at) : null;
      const isActive = lastSeen && (Date.now() - lastSeen.getTime()) < 5 * 60 * 1000;
      const days = Math.floor((Date.now() - new Date(u.joined_at).getTime()) / (1000 * 60 * 60 * 24));
      return (
        <div key={u.id} className="admin-item">
          <p style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>👤 {u.name || 'নাম নাই'} {u.is_verified && <BlueTick label />}</p>
          <p>📧 {u.email}</p>
          <p>{u.provider === 'google' ? '🔵 Google' : '✉️ Email'}</p>
          <p style={{ fontWeight: 900, color: '#065f46' }}>🌍 কোথা থেকে এসেছে: {u.source === 'tiktok' ? '🎵 TikTok' : u.source === 'facebook' ? '📘 Facebook' : u.source === 'google' ? '🔍 Google Search' : u.source === 'youtube' ? '▶️ YouTube' : u.source === 'telegram' ? '✈️ Telegram' : u.source === 'instagram' ? '📸 Instagram' : u.source === 'referral link' ? '👥 Referral Link' : u.source === 'sottotrend blog' ? '📰 SottoTrend Blog' : u.source === 'direct / app' ? '📱 Direct / App' : u.source && u.source !== 'unknown' ? '🌐 ' + u.source : '❓ জানা নাই (আগের user)'}</p>
          <p style={{ fontWeight: 800, color: '#1d4ed8' }}>🌐 IP: {u.last_ip || 'জানা নাই (user আবার ঢুকলে আসবে)'}{u.last_ip_country ? ' — ' + String.fromCodePoint(...u.last_ip_country.split('').map((c) => 127397 + c.charCodeAt(0))) + ' ' + u.last_ip_country : ''}</p>
          <p>📅 {new Date(u.joined_at).toLocaleDateString('bn-BD')} — {days === 0 ? 'আজকে' : days + ' দিন আগে'}</p>
          <p>{isActive ? '● Active' : '⚪ Offline'}{!isActive && lastSeen ? ' — শেষ: ' + lastSeen.toLocaleString('bn-BD') : ''}</p>
          {u.is_limited && <p style={{ color: '#dc2626', fontWeight: 800 }}>🚫 Limited — {u.limited_until ? limitLeftText(u.limited_until) : 'স্থায়ী'}</p>}
          <button onClick={() => openUserAnalysis(u.id)} style={{ width: '100%', padding: 9, borderRadius: 8, border: 'none', background: '#0f766e', color: '#fff', fontWeight: 800, cursor: 'pointer', marginTop: 6 }}>📊 Analysis — কিভাবে কয়েন আয় করলো</button>
          <button onClick={() => setVerifyConfirm(u)} disabled={verifyBusyId === u.id} style={{ width: '100%', padding: 9, borderRadius: 8, border: 'none', background: u.is_verified ? '#6b7280' : 'linear-gradient(135deg,#0ea5e9,#2563eb)', color: '#fff', fontWeight: 800, cursor: 'pointer', marginTop: 6, opacity: verifyBusyId === u.id ? 0.6 : 1 }}>{verifyBusyId === u.id ? 'লোড হচ্ছে...' : u.is_verified ? 'Blue Tick সরাও' : '✔️ Blue Tick দাও'}</button>
          {limitPick === u.id ? (
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <button onClick={() => adminLimitUser(u.id, 1)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>1 দিন</button>
              <button onClick={() => adminLimitUser(u.id, 3)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>3 দিন</button>
              <button onClick={() => adminLimitUser(u.id, null)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#7c2d12', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>স্থায়ী</button>
              <button onClick={() => setLimitPick(null)} style={{ padding: 9, borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', fontWeight: 800, cursor: 'pointer' }}>✕</button>
            </div>
          ) : (<>
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              {u.is_limited ? (
                <button onClick={() => adminUnlimitUser(u.id)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>✅ Unlimit করো</button>
              ) : (
                <button onClick={() => setLimitPick(u.id)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>🚫 Limit করো</button>
              )}
              <button onClick={() => adminZeroBalance(u.id)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#7c2d12', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>0️⃣ Balance 0 করো</button>
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <button onClick={() => adminRestoreCoins(u.id)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#059669', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>↩️ কয়েন ফেরত দাও</button>
              <button onClick={() => adminAddCoins(u.id)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#d97706', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>🪙 কয়েন যোগ করো</button>
            </div>
          </>)}
        </div>
      );
    })}
  </div>
)}</>)}
{adminTab === 'announce' && (<><h2 style={{ marginTop: '24px' }}>📢 সব User-কে Announcement</h2>
<div className="admin-item">
  <p style={{ fontWeight: 800 }}>Title লিখো</p>
  <input type="text" placeholder="যেমন: নতুন Task এসেছে 🎉" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid #d1d5db', marginBottom: 10, boxSizing: 'border-box' }} />
  <p style={{ fontWeight: 800 }}>Message লিখো</p>
  <textarea placeholder="যেমন: আজকে TikTok Follow task এসেছে, সবাই করে ২ কয়েন নাও!" value={annMsg} onChange={(e) => setAnnMsg(e.target.value)} rows={4} style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid #d1d5db', marginBottom: 12, boxSizing: 'border-box', fontFamily: 'inherit' }} />
  <button onClick={sendAnnouncement} disabled={annBusy} style={{ width: '100%', padding: 14, borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', fontWeight: 900, fontSize: 16, cursor: 'pointer', opacity: annBusy ? 0.6 : 1 }}>{annBusy ? 'পাঠানো হচ্ছে...' : '📢 সবাইকে পাঠাও'}</button>
</div></>)}
{adminTab === 'issues' && (<><h2 style={{ marginTop: '24px' }}>⚠️ User Issue ({userIssues.length} জন)</h2>
<button className="admin-refresh" onClick={loadUserIssues} disabled={issuesLoading}>{issuesLoading ? 'লোড হচ্ছে...' : '🔄 রিফ্রেশ'}</button>
{issuesLoading ? <p>লোড হচ্ছে...</p> : userIssues.length === 0 ? <p className="admin-empty">কোনো issue নাই 🎉</p> : (
  <div className="admin-list">{userIssues.map((u) => (
    <div className="admin-item" key={u.user_id}>
      <p>👤 {u.name}</p><p>📧 {u.email}</p><p>🪙 Balance: {u.balance} coin</p>
      {(u.problems || []).map((pr, i) => <p key={i} style={{ color: '#dc2626', fontWeight: 800 }}>{pr}</p>)}
    </div>))}</div>)}</>)}
{adminTab === 'stats' && (<><h2 style={{ marginTop: '24px' }}>📊 হিসাব</h2>
<h2 style={{ marginTop: '16px', fontSize: '20px' }}>🌍 কোথা থেকে user আসছে</h2>
{sourceStats ? (<>
  {sourceStats.counts.length === 0 ? <p className="admin-empty">এখনো data নাই — নতুন user আসলে এখানে দেখাবে।</p> : (
  <div className="admin-stats">
    {sourceStats.counts.map((c, i) => (
      <div className="admin-stat" key={i}>
        <strong>{c.total}</strong>
        <span>{c.source}</span>
      </div>
    ))}
  </div>)}
  {sourceStats.recent.length > 0 && (<>
    <h3 style={{ fontSize: 16, margin: '12px 0 6px' }}>সাম্প্রতিক user</h3>
    <div className="admin-list">
      {sourceStats.recent.map((r, i) => (
        <div className="admin-item" key={i}>
          <strong>🌍 {r.source}</strong>
          <p>👤 {r.email}</p>
          <p>🕒 {new Date(r.created_at).toLocaleString('bn-BD')}</p>
        </div>
      ))}
    </div>
  </>)}
</>) : <p>Source data লোড হচ্ছে...</p>}

{stats ? (
  <>
    <div className="admin-stats">
      <div className="admin-stat">
        <strong>{stats.dep_count}</strong>
        <span>Approved Deposit</span>
      </div>
      <div className="admin-stat">
        <strong>৳{stats.dep_taka}</strong>
        <span>মোট জমা</span>
      </div>
      <div className="admin-stat admin-stat-ok">
        <strong>{stats.dep_coins}</strong>
        <span>মোট কয়েন দেওয়া</span>
      </div>
      <div className="admin-stat">
        <strong>{stats.task_count}</strong>
        <span>Approved Task</span>
      </div>
      <div className="admin-stat admin-stat-ok">
        <strong>৳{stats.wd_taka}</strong>
        <span>মোট Withdraw ({stats.wd_count})</span>
      </div>
    </div>
    <h2 style={{ marginTop: '16px', fontSize: '20px' }}>🕒 সাম্প্রতিক Approved Deposit</h2>
    {stats.recent_deposits && stats.recent_deposits.length === 0 ? (
      <p className="admin-empty">এখনো কোনো approved deposit নাই।</p>
    ) : (<>
      <div className="admin-list">
        {stats.recent_deposits.slice(0, visibleCount).map((d, i) => (
          <div className="admin-item" key={i}>
            <strong>৳{d.amount_taka} — {d.method === 'bkash' ? 'বিকাশ' : 'নগদ'}</strong>
            <p>👤 {d.user_email}</p>
            <p>🔑 TrxID: {d.trx_id}</p>
            <p>📱 Sender: {d.sender_number}</p>
            <p>🕒 {new Date(d.created_at).toLocaleString('bn-BD')}</p>
          </div>
        ))}
      </div>{stats.recent_deposits.length > visibleCount && (
  <button className="admin-refresh" onClick={() => setVisibleCount(visibleCount + 20)} style={{ marginTop: '12px' }}>
    ⬇️ আরও দেখাও ({stats.recent_deposits.length - visibleCount} ta baki)
  </button>
)}
 </>)}
  </>
) : (
  <p>Stats লোড হচ্ছে...</p>
)}</>)}
{adminTab === 'coins' && (<>
  <h2 style={{ marginTop: '24px' }}>💰 কয়েন আয় রিপোর্ট</h2>
  {coinReport ? (<>
    <h3 style={{ fontSize: 16, margin: '12px 0 6px' }}>📊 সব সময় — কোন খাত থেকে কত কয়েন</h3>
    {coinReport.sources.length === 0 ? (
      <p className="admin-empty">এখনো কোনো কয়েন আয় নাই।</p>
    ) : (
      <div className="admin-list">
        {coinReport.sources.map((s, i) => (
          <div className="admin-item" key={i}>
            <strong>{srcName[s.source_type] || s.source_type}</strong>
            <p>🪙 {s.total_coins} কয়েন ({s.times} বার) — ৳{(s.total_coins / 10).toFixed(1)}</p>
          </div>
        ))}
      </div>
    )}
    <h3 style={{ fontSize: 16, margin: '16px 0 6px' }}>🕒 গত ১ দিন (২৪ ঘণ্টা)</h3>
    {coinReport.last1.length === 0 ? (
      <p className="admin-empty">গত ১ দিনে কোনো কয়েন আয় নাই।</p>
    ) : (
      <div className="admin-list">
        {coinReport.last1.map((s, i) => (
          <div className="admin-item" key={i}>
            <strong>{srcName[s.source_type] || s.source_type}</strong>
            <p>🪙 {s.total_coins} কয়েন ({s.times} বার) — ৳{(s.total_coins / 10).toFixed(1)}</p>
          </div>
        ))}
      </div>
    )}
    <h3 style={{ fontSize: 16, margin: '16px 0 6px' }}>🏆 সবচেয়ে বেশি আয় করা ইউজার</h3>
    {coinReport.top_users.length === 0 ? (
      <p className="admin-empty">এখনো কেউ নাই।</p>
    ) : (
      <div className="admin-list">
        {coinReport.top_users.map((u, i) => (
          <div className="admin-item" key={i}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <button onClick={() => openUserAnalysis(u.user_id)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}><strong>#{i + 1} {u.name || u.email || 'নাম নাই'}</strong></button>
              <button onClick={() => openUserAnalysis(u.user_id)} style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: '#0f766e', color: '#fff', fontWeight: 800, cursor: 'pointer', whiteSpace: 'nowrap' }}>📊 Analysis</button>
            </div>
            <p>📧 {u.email}</p>
            <p>🪙 {u.total_coins} কয়েন — ৳{(u.total_coins / 10).toFixed(1)}</p>
            {u.is_limited && <p style={{ color: '#dc2626', fontWeight: 800 }}>🚫 Limited — {u.limited_until ? limitLeftText(u.limited_until) : 'স্থায়ী'}</p>}
            {limitPick === u.user_id ? (
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <button onClick={() => adminLimitUser(u.user_id, 1)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>1 দিন</button>
                <button onClick={() => adminLimitUser(u.user_id, 3)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#ea580c', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>3 দিন</button>
                <button onClick={() => adminLimitUser(u.user_id, null)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#7c2d12', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>স্থায়ী</button>
                <button onClick={() => setLimitPick(null)} style={{ padding: 9, borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', fontWeight: 800, cursor: 'pointer' }}>✕</button>
              </div>
            ) : (<>
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                {u.is_limited ? (
                  <button onClick={() => adminUnlimitUser(u.user_id)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>✅ Unlimit করো</button>
                ) : (
                  <button onClick={() => setLimitPick(u.user_id)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>🚫 Limit করো</button>
                )}
                <button onClick={() => adminZeroBalance(u.user_id)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#7c2d12', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>0️⃣ Balance 0 করো</button>
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <button onClick={() => adminRestoreCoins(u.user_id)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#059669', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>↩️ কয়েন ফেরত দাও</button>
                <button onClick={() => adminAddCoins(u.user_id)} style={{ flex: 1, padding: 9, borderRadius: 8, border: 'none', background: '#d97706', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>🪙 কয়েন যোগ করো</button>
              </div>
            </>)}
          </div>
        ))}
      </div>
    )}
  </>) : coinError ? <p style={{ color: '#dc2626', fontWeight: 700 }}>হয়নি: {coinError} — SQL file ta run koro।</p> : <p>লোড হচ্ছে...</p>}
</>)}
{userAnalysis && (
  <div style={{ position: 'fixed', inset: 0, background: 'rgba(2,20,14,0.72)', backdropFilter: 'blur(6px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }} onClick={() => setUserAnalysis(null)}>
    <div style={{ background: 'linear-gradient(180deg,#ffffff,#f0fdf4)', borderRadius: 24, width: '100%', maxWidth: 480, maxHeight: '88vh', overflowY: 'auto', boxShadow: '0 30px 70px rgba(0,0,0,0.5), 0 0 0 1px rgba(245,158,11,0.35)' }} onClick={(e) => e.stopPropagation()}>
      {userAnalysis.loading ? (
        <p style={{ padding: 20 }}>লোড হচ্ছে...</p>
      ) : (<>
        <div style={{ background: 'linear-gradient(150deg, #022c22 0%, #065f46 55%, #0aa15f 100%)', padding: '20px 16px 18px', color: '#fff', borderRadius: '24px 24px 0 0', borderBottom: '3px solid #f59e0b', textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: 20 }}>📊 {userAnalysis.name || userAnalysis.email || 'ইউজার'}</h3>
            <button onClick={() => setUserAnalysis(null)} style={{ border: '1px solid rgba(245,158,11,0.6)', background: 'rgba(0,0,0,0.25)', color: '#fde68a', borderRadius: 999, padding: '6px 14px', fontWeight: 800, cursor: 'pointer' }}>✕ বন্ধ</button>
          </div>
          <p style={{ margin: '6px 0 0', color: '#fef9c3', fontWeight: 800 }}>📧 {userAnalysis.email}</p>
          <p style={{ margin: '4px 0 0', color: '#a7f3d0', fontWeight: 900 }}>🌍 কোথা থেকে এসেছে: {userAnalysis.source === 'tiktok' ? '🎵 TikTok' : userAnalysis.source === 'facebook' ? '📘 Facebook' : userAnalysis.source === 'google' ? '🔍 Google Search' : userAnalysis.source === 'youtube' ? '▶️ YouTube' : userAnalysis.source === 'telegram' ? '✈️ Telegram' : userAnalysis.source === 'instagram' ? '📸 Instagram' : userAnalysis.source === 'referral link' ? '👥 Referral Link' : userAnalysis.source === 'sottotrend blog' ? '📰 SottoTrend Blog' : userAnalysis.source === 'direct / app' ? '📱 Direct / App' : userAnalysis.source && userAnalysis.source !== 'unknown' ? '🌐 ' + userAnalysis.source : '❓ জানা নাই (আগের user)'}</p>
          {userAnalysis.joined_at && <p style={{ margin: '4px 0 0', color: '#bfdbfe', fontWeight: 800 }}>📅 Join: {new Date(userAnalysis.joined_at).toLocaleString('bn-BD')} · {userAnalysis.provider === 'google' ? '🔵 Google' : '✉️ Email'}{userAnalysis.is_verified ? <> · <BlueTick size={19} /> Verified</> : ''}{userAnalysis.is_limited ? ' · 🚫 Limited' : ''}</p>}
          <p style={{ margin: '4px 0 0', color: '#fbcfe8', fontWeight: 800 }}>{userAnalysis.last_seen_at && (Date.now() - new Date(userAnalysis.last_seen_at).getTime()) < 5 * 60 * 1000 ? '● এখন Active আছে' : '⚪ Offline' + (userAnalysis.last_seen_at ? ' — শেষ: ' + new Date(userAnalysis.last_seen_at).toLocaleString('bn-BD') : '')}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05))', border: '1px solid rgba(245,158,11,0.55)', borderRadius: 18, padding: '12px 14px', marginTop: 14, boxShadow: '0 10px 24px rgba(0,0,0,0.25)' }}>
            {userAnalysis.avatar_url ? <img src={userAnalysis.avatar_url} alt="" style={{ width: 62, height: 62, borderRadius: '50%', objectFit: 'cover', border: '3px solid #f59e0b', boxShadow: '0 0 0 3px rgba(245,158,11,0.3), 0 8px 18px rgba(0,0,0,0.35)', flexShrink: 0 }} /> : <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, flexShrink: 0 }}>👤</div>}
            <div style={{ minWidth: 0, textAlign: 'left' }}>
              <p style={{ margin: 0, fontWeight: 900, fontSize: 16, color: '#fff', textAlign: 'left' }}>{userAnalysis.name || 'নাম নাই'}{userAnalysis.is_verified ? <BlueTick size={19} /> : ''}</p>
              <p style={{ margin: '3px 0 0', color: '#d1fae5', fontWeight: 800, fontSize: 13, textAlign: 'left' }}>👥 Follower {userAnalysis.followers_count || 0} জন · 📝 Post {userAnalysis.posts_count || 0} টা</p>
              <p style={{ margin: '3px 0 0', color: '#bfdbfe', fontWeight: 900, fontSize: 13.5, textAlign: 'left' }}>🌐 IP: {userAnalysis.last_ip || 'জানা নাই'}{userAnalysis.last_ip_country ? ' — ' + String.fromCodePoint(...userAnalysis.last_ip_country.split('').map((c) => 127397 + c.charCodeAt(0))) + ' ' + userAnalysis.last_ip_country : ''}</p>
              <p style={{ margin: '3px 0 0', color: '#fef9c3', fontWeight: 900, fontSize: 13.5, textAlign: 'left' }}>{userAnalysis.last_seen_at && (Date.now() - new Date(userAnalysis.last_seen_at).getTime()) < 5 * 60 * 1000 ? '👀 এখন কি করতেছে: ' + ({ Home: '🏠 হোমে আছে', Feed: '📸 For You feed দেখতেছে', Tasks: '📋 টাস্ক পেজে আছে', Games: '🎮 গেম খেলতেছে', Wallet: '💳 ওয়ালেটে আছে', Profile: '👤 প্রোফাইলে আছে', Withdraw: '💸 উইথড্রয়ালে আছে', Deposit: '💰 ডিপোজিটে আছে', Messages: '💬 মেসেজে আছে', Live: '🔴 Live দেখতেছে', Bonus: '🎁 বোনাস পেজে আছে', Shopping: '🛒 শপিংয়ে আছে', Online: '🟢 Online list দেখতেছে', Top: '🏆 Top Earner দেখতেছে' }[userAnalysis.current_page] || (userAnalysis.current_page ? '📱 ' + userAnalysis.current_page + ' পেজে আছে' : '📱 app-এ আছে')) : '⚪ এখন Offline' + (userAnalysis.current_page ? ' — শেষ ছিল: ' + userAnalysis.current_page + ' পেজে' : '')}</p>
            </div>
          </div>
        </div>
        <div style={{ padding: 16 }}>
        <div style={{ background: 'linear-gradient(135deg, #451a03, #92400e 55%, #f59e0b)', borderRadius: 18, padding: 16, textAlign: 'center', boxShadow: '0 14px 30px rgba(146,64,14,0.35)', border: '1px solid rgba(245,158,11,0.6)' }}>
          <p style={{ margin: 0, fontSize: 13, color: '#fde68a', fontWeight: 800, letterSpacing: 1 }}>👑 মোট আয়</p>
          <p style={{ margin: '4px 0 0', fontSize: 30, fontWeight: 900, color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,0.4)' }}>{userAnalysis.sources.reduce((a, s) => a + s.total_coins, 0)} কয়েন</p>
          <p style={{ margin: '2px 0 0', fontWeight: 900, color: '#fde68a', fontSize: 16 }}>৳{(userAnalysis.sources.reduce((a, s) => a + s.total_coins, 0) / 10).toFixed(1)}</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
          {[['🪙 এখন Balance', (userAnalysis.balance || 0) + ' কয়েন'], ['👥 Referral', (userAnalysis.referrals_total || 0) + ' জন (Verified ' + (userAnalysis.referrals_verified || 0) + ')'], ['📋 Task Approved', (userAnalysis.tasks_approved || 0) + ' টা (Pending ' + (userAnalysis.tasks_pending || 0) + ')'], ['💸 Withdrawal', (userAnalysis.withdrawals_count || 0) + ' বার — ৳' + (userAnalysis.withdrawals_taka || 0)], ['📝 Post', (userAnalysis.posts_count || 0) + ' টা'], ['👥 Follower', (userAnalysis.followers_count || 0) + ' জন']].map(([label, val]) => (
            <div key={label} style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '10px 12px' }}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 800, color: '#065f46' }}>{label}</p>
              <p style={{ margin: '3px 0 0', fontWeight: 900, color: '#022c22' }}>{val}</p>
            </div>
          ))}
        </div>
        <h4 style={{ margin: '18px 0 8px', background: '#ecfdf5', color: '#065f46', padding: '8px 12px', borderRadius: 10 }}>📊 সব সময় — কিভাবে কত কয়েন</h4>
        {userAnalysis.sources.length === 0 ? <p>এখনো কোনো কয়েন আয় নাই।</p> : userAnalysis.sources.map((s, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, padding: '10px', borderRadius: 10, background: i % 2 === 0 ? '#f8fafc' : '#fff', alignItems: 'center' }}>
            <span style={{ minWidth: 26, height: 26, borderRadius: 13, background: 'linear-gradient(135deg, #0f766e, #059669)', color: '#fff', fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
            <div style={{ flex: 1 }}>
              <strong>{srcName[s.source_type] || s.source_type}</strong>
              <p style={{ margin: '2px 0 0', color: '#475569' }}>🪙 {s.total_coins} কয়েন ({s.times} বার) — ৳{(s.total_coins / 10).toFixed(1)}</p>
            </div>
          </div>
        ))}
        <h4 style={{ margin: '18px 0 8px', background: '#fff7ed', color: '#9a3412', padding: '8px 12px', borderRadius: 10 }}>🕒 গত ১ দিন</h4>
        {userAnalysis.last1.length === 0 ? <p>গত ১ দিনে কোনো কয়েন আয় নাই।</p> : userAnalysis.last1.map((s, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, padding: '10px', borderRadius: 10, background: i % 2 === 0 ? '#fff7ed' : '#fff', alignItems: 'center' }}>
            <span style={{ minWidth: 26, height: 26, borderRadius: 13, background: 'linear-gradient(135deg, #ea580c, #f59e0b)', color: '#fff', fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
            <div style={{ flex: 1 }}>
              <strong>{srcName[s.source_type] || s.source_type}</strong>
              <p style={{ margin: '2px 0 0', color: '#475569' }}>🪙 {s.total_coins} কয়েন ({s.times} বার) — ৳{(s.total_coins / 10).toFixed(1)}</p>
            </div>
          </div>
        ))}
        <h4 style={{ margin: '18px 0 8px', background: '#f1f5f9', color: '#334155', padding: '8px 12px', borderRadius: 10 }}>🕒 সাম্প্রতিক লেনদেন (২০ টা)</h4>
        {userAnalysis.recent.length === 0 ? <p>কোনো লেনদেন নাই।</p> : userAnalysis.recent.map((t, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, padding: '10px', borderRadius: 10, background: i % 2 === 0 ? '#f8fafc' : '#fff', alignItems: 'center' }}>
            <span style={{ minWidth: 26, height: 26, borderRadius: 13, background: 'linear-gradient(135deg, #334155, #64748b)', color: '#fff', fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
            <div style={{ flex: 1, fontSize: 13 }}>
              <p style={{ margin: 0, color: '#64748b' }}>{new Date(t.created_at).toLocaleString('bn-BD')}</p>
              <p style={{ margin: '2px 0 0' }}>{srcName[t.source_type] || t.source_type}: <strong style={{ color: t.coins_delta > 0 ? '#16a34a' : '#dc2626' }}>{t.coins_delta > 0 ? '+' : ''}{t.coins_delta} কয়েন</strong>{t.description ? ' — ' + t.description : ''}</p>
            </div>
          </div>
        ))}
        </div>
      </>)}
    </div>
  </div>
)}
{adminTab === 'deposits' && (<>
   <h2 style={{ marginTop: '24px' }}>💰 Pending Deposit</h2>
{depLoading ? (
  <p>লোড হচ্ছে...</p>
) : deposits.length === 0 ? (
  <p className="admin-empty">কোনো pending deposit নাই। 🎉</p>
) : (
  <div className="admin-list">
    {deposits.map((dep) => (
      <div className="admin-item" key={dep.id}>
        <strong>৳{dep.amount_taka} — {dep.method === 'bkash' ? 'বিকাশ' : 'নগদ'}</strong>
        <p>👤 {dep.user_email}</p>
        <p>🔑 TrxID: {dep.trx_id}</p>
        <p>📱 Sender: {dep.sender_number}</p>
        <p>🕒 {new Date(dep.created_at).toLocaleString('bn-BD')}</p>
        <div className="admin-actions">
          <button
            className="admin-approve"
            onClick={() => approveDeposit(dep.id)}
            disabled={busyId === dep.id}
          >
            ✅ Approve
          </button>
          <button
            className="admin-reject"
            onClick={() => rejectDeposit(dep.id)}
            disabled={busyId === dep.id}
          >
            ❌ Reject
          </button>
        </div>
      </div>
    ))}
  </div>
)}</>)}
{adminTab === 'work' && (<>
   <h2 style={{ marginTop: '24px' }}>👷 অর্ডার টাস্কের কাজ</h2>
{workLoading ? (
  <p>লোড হচ্ছে...</p>
) : workItems.length === 0 ? (
  <p>কোনো কাজ জমা নাই। 🎉</p>
) : (
  workItems.map((w) => (
    <div className="order-work-item" key={w.id}>
      <strong>{w.platform} {w.service} — {w.worker_reward} কয়েন</strong>
      <p>👤 {w.worker_email}</p>
      <p>🔗 <a href={w.link} target="_blank" rel="noreferrer">{w.link}</a></p>
<p>📝 প্রমাণ: {w.proof}</p>
{w.proof_url && <a href={w.proof_url} target="_blank" rel="noreferrer"><img src={w.proof_url} alt="প্রমাণ" style={{ maxWidth: '100%', borderRadius: '8px', marginTop: '6px' }} /></a>}
      <button disabled={busyId === w.id} onClick={() => approveWork(w.id)}>✅ Approve + পেমেন্ট</button>
      <button disabled={busyId === w.id} onClick={() => rejectWork(w.id)}>❌ Reject</button>
    </div>
  ))
)}</>)}{adminTab === 'withdrawals' && (<><h2 style={{ marginTop: '24px' }}>💸 Withdrawal Requests</h2>
     {wdResult && <p style={{ margin: '8px 0', fontWeight: 700}}>{wdResult}</p>}
{pendingWds.length === 0 ? (
  <p className="admin-empty">কোনো withdrawal request নাই। 🎉</p>
) : (
  <div className="admin-list">
    {pendingWds.map((w) => (
      <div key={w.id} className="admin-item">
        <p>👤 {w.user_name || 'নাম নাই'}</p>
        <p>📧 {w.user_email}</p>
        <p>💰 উত্তোলন: ৳{w.amount_taka} ({w.method})</p>
        <p>🪙 কাটা কয়েন: {w.coins_spent} (ফি {w.fee_coins})</p>
        <p>📱 নম্বর: {w.number}</p>
        <p>💳 বর্তমান ব্যালেন্স: {w.balance_coins} কয়েন</p>
        <p>📅 {new Date(w.created_at).toLocaleString('bn-BD')}</p>
<p>📌 Status: {w.status === 'pending' ? '⏳ In Review' : w.status === 'approved' ? '✅ Paid' : '❌ Rejected'}</p>
{w.status === 'pending' && (
  <>
    <button className="admin-approve" disabled={busyId === w.id} onClick={() => approveWithdrawal(w.id)}>✅ Approve (টাকা পাঠানো হয়েছে)</button>
    <button className="admin-reject" disabled={busyId === w.id} onClick={() => rejectWithdrawal(w.id)}>❌ Reject + ফেরত</button>
  </>
)}
      </div>
    ))}
  </div>
)}</>)}
{adminTab === 'orders' && (<><h2 style={{ marginTop: '24px' }}>🎮 গেম টপ আপ (শুধু অ্যাডমিন)</h2>
<p className="admin-empty">এই অর্ডারগুলো অন্য ইউজারদের কাছে যাবে না — শুধু তুমি complete করবে</p>
<div className="admin-list">
  {SERVICES.filter((s) => s.adminOnly).map((s) => (
    <div className="admin-item" key={s.platform + s.service}>
      <strong>{s.logo ? <img className="service-logo" style={{ width: '30px', height: '30px', objectFit: 'contain', verticalAlign: 'middle', marginRight: '6px' }} src={s.logo} alt={s.platform} /> : <span className="service-logo">🎮</span>}{s.platform} {s.service}</strong>
      <p>{s.unit} — {s.price} কয়েন</p>
    </div>
  ))}
</div>
<h2 style={{ marginTop: '24px' }}>💬 অর্ডার মেসেজ</h2>
{orderMsgs.length === 0 ? (
  <p className="admin-empty">কোনো অর্ডার মেসেজ নাই</p>
) : (
  <div className="admin-list">
    {orderMsgs.map((m) => (
      <div className="admin-item" key={m.id}>
        <strong>{m.platform} {m.service}</strong>
        <p>👤 {orderMsgNames[m.user_id] || String(m.user_id).slice(0, 8)}</p>
        <p>💬 {m.message}</p>
        <p>🕒 {new Date(m.created_at).toLocaleString('bn-BD')}</p>
      </div>
    ))}
  </div>
)}
<h2 style={{ marginTop: '24px' }}>🛍️ Service Orders</h2>
{ordLoading ? (
  <p>লোড হচ্ছে...</p>
) : orders.length === 0 ? (
  <p className="admin-empty">কোনো service order নাই। 🎉</p>
) : (
  <div className="admin-list">
    {orders.map((o) => (
      <div className="admin-item" key={o.id}>
        <strong>{o.platform} {o.service} — {o.quantity} টি — {o.coins_spent} কয়েন</strong>
        <p>👤 {o.user_email}</p>
        {o.social_name && <p>📛 {o.social_name}</p>}
        <p>🔗 {o.link}</p>
        <p>📌 {o.status}</p><p>✅ হয়েছে: {o.units_done || 0}/{o.quantity} টি</p>
<div style={{ background: '#e5e7eb', borderRadius: '999px', height: '8px', overflow: 'hidden' }}><div style={{ width: `${o.quantity > 0 ? Math.round(((o.units_done || 0) / o.quantity) * 100) : 0}%`, background: '#fbbf24', height: '100%', borderRadius: '999px' }}></div></div>
        <p>🕒 {new Date(o.created_at).toLocaleString('bn-BD')}</p>
        {o.status === 'pending' && (
          <div className="admin-actions">
            <button
              className="admin-approve"
              onClick={() => completeOrder(o.id)}
              disabled={busyId === o.id}
            >
              ✅ Complete
            </button>
            <button
              className="admin-reject"
              onClick={() => rejectOrder(o.id)}
              disabled={busyId === o.id}
            >
              ❌ Reject + ফেরত
            </button>
          </div>
        )}
      </div>
    ))}
  </div>
)}</>)}</>)} </div>
  );
}
const OWNER_NUMBER = '01602315674'; // <-- তোমার বিকাশ/নগদ নম্বর এখানে বসাও

function Deposit({ onWalletUpdated }) {
  const [method, setMethod] = useState('bkash');
  const [amount, setAmount] = useState('');
  const [trxId, setTrxId] = useState('');
  const [sender, setSender] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [logoOk, setLogoOk] = useState({ bkash: true, nagad: true });

  const BKASH_LOGO = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/BKash_Logo_%28bangla%29.svg/250px-BKash_Logo_%28bangla%29.svg.png';
  const NAGAD_LOGO = 'https://images.seeklogo.com/logo-png/35/1/nagad-logo-png_seeklogo-355240.png';

  async function loadHistory() {
    const { data, error } = await supabase.rpc('get_my_deposits');
    if (!error && data?.success) setHistory(data.deposits || []);
  }

  useEffect(() => { loadHistory(); }, []);

  async function submitDeposit() {
    const amt = Number(amount);
    if (!amt || amt < 10) { setMessage('কমপক্ষে ৳১০ জমা করতে হবে।'); return; }
    if (!trxId.trim()) { setMessage('Transaction ID দাও।'); return; }
    setLoading(true);
    setMessage('');
    const { data, error } = await supabase.rpc('submit_deposit', {
      p_method: method,
      p_amount_taka: amt,
      p_trx_id: trxId.trim(),
      p_sender_number: sender.trim()
    });
    setLoading(false);
    if (error) { setMessage('ভুল: ' + error.message); return; }
    if (data?.success && data?.approved) {
      setMessage('✅ সফল! ৳' + amt + ' জমা হয়েছে — ' + (amt * 10) + ' কয়েন যোগ হয়েছে।');
      setAmount(''); setTrxId(''); setSender('');
      await onWalletUpdated?.();
    } else if (data?.success) {
      setMessage('⏳ জমা দেওয়া হয়েছে — Transaction ID মিলে নাই, অ্যাডমিন চেক করছে।');
      setAmount(''); setTrxId(''); setSender('');
    } else {
      setMessage(data?.message || 'জমা দেওয়া যায়নি।');
    }
    loadHistory();
  }

  return (
    <div className="deposit-panel">
      <h2>💰 ডিপোজিট</h2>
      <p>বিকাশ / নগদে টাকা পাঠিয়ে Transaction ID দাও — মিলে গেলেই অটো-অ্যাপ্রুভ হবে।</p>

      <div className="deposit-payto">
        <p>📲 এই নম্বরে টাকা পাঠাও (Send Money):</p>
        <strong>{OWNER_NUMBER}</strong>
      </div>

      <div className="deposit-methods">
        <button className={method === 'bkash' ? 'method-card method-selected' : 'method-card'} onClick={() => setMethod('bkash')}>
          <div className="method-logo bkash-logo">
            {logoOk.bkash ? <img src={BKASH_LOGO} alt="bKash" onError={() => setLogoOk({ ...logoOk, bkash: false })} /> : <span>bKash</span>}
          </div>
          <strong>বিকাশ</strong>
          <small>Personal Send Money</small>
        </button>
        <button className={method === 'nagad' ? 'method-card method-selected' : 'method-card'} onClick={() => setMethod('nagad')}>
          <div className="method-logo nagad-logo">
            {logoOk.nagad ? <img src={NAGAD_LOGO} alt="Nagad" onError={() => setLogoOk({ ...logoOk, nagad: false })} /> : <span>নগদ</span>}
          </div>
          <strong>নগদ</strong>
          <small>Personal Send Money</small>
        </button>
      </div>

      <div className="deposit-form">
        <label>টাকার পরিমাণ (৳)</label>
        <input type="number" min="10" placeholder="যেমন: 100" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <label>Transaction ID (TrxID)</label>
        <input type="text" placeholder="যেমন: 9HX7K2M4P1" value={trxId} onChange={(e) => setTrxId(e.target.value)} />
        <label>তোমার নম্বর (যে নম্বর থেকে পাঠিয়েছো)</label>
        <input type="tel" placeholder="01XXXXXXXXX" value={sender} onChange={(e) => setSender(e.target.value)} />
        <button className="deposit-submit" onClick={submitDeposit} disabled={loading}>
          {loading ? 'চেক করা হচ্ছে...' : '✅ জমা দাও'}
        </button>
      </div>

      {message && <p className="deposit-message">{message}</p>}

      <div className="deposit-note">
        <p>💡 ১০ কয়েন = ৳১ — ৳১০০ জমা করলে ১০০০ কয়েন পাবে।</p>
        <p>🔒 একটা Transaction ID একবারই ব্যবহার করা যাবে।</p>
      </div>

      {history.length > 0 && (
        <div className="deposit-history">
          <h3>📋 আমার জমার ইতিহাস</h3>
          {history.map((d) => (
            <div key={d.id} className="deposit-history-item">
              <strong>৳{d.amount_taka}</strong>
              <span>{d.method === 'bkash' ? 'বিকাশ' : 'নগদ'} • {d.trx_id}</span>
              <span className={d.status === 'approved' ? 'status-approved' : d.status === 'pending' ? 'status-pending' : 'status-rejected'}>
                {d.status === 'approved' ? '✅ অনুমোদিত' : d.status === 'pending' ? '⏳ চেক হচ্ছে' : '❌ বাতিল'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
function Login() {
  const [lang, setLangState] = useState(() => { try { return localStorage.getItem('sottoearn-lang') || 'bn'; } catch (e) { return 'bn'; } });
  const en = lang === 'en';
  function setLang(l) { setLangState(l); try { localStorage.setItem('sottoearn-lang', l); } catch (e) {} }
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');const [refCode, setRefCode] = useState(() => localStorage.getItem('sotto_pending_referral') || '');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const result = mode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
if (!result.error && refCode.trim()) {
  localStorage.setItem('sotto_pending_referral', refCode.trim().toUpperCase());
      }
    if (result.error) {
      setMessage(result.error.message);
    } else if (mode === 'signup' && !result.data.session) {
      setMessage('আপনার অ্যাকাউন্ট যাচাই করতে ইমেইল চেক করুন।');
    }
  }

  async function googleLogin() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
    if (error) setMessage(error.message);
  }

  return (
    <div className="login-page" style={{ background: '#02120a', position: 'relative', overflow: 'hidden' }}>
      <style>{`
        @keyframes seSlideL{from{opacity:0;transform:translateX(-34px)}to{opacity:1;transform:none}}
        @keyframes seSlideR{from{opacity:0;transform:translateX(34px)}to{opacity:1;transform:none}}
        @keyframes seFloat{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-11px) rotate(6deg)}}
        @keyframes seShim{to{background-position:200% 0}}
        @keyframes seFall{from{transform:translateY(-50px) rotate(0)}to{transform:translateY(105vh) rotate(360deg)}}
        @keyframes seRise{from{transform:translateY(20px);opacity:0}15%{opacity:1}to{transform:translateY(-70vh);opacity:0}}
        .se-cf{position:absolute;top:0;animation:seFall linear infinite;pointer-events:none;z-index:3}
        .se-cr{position:absolute;bottom:40px;animation:seRise linear infinite;pointer-events:none;z-index:3}
        .login-page label{color:#6ee7b7!important;font-size:12.5px!important;font-weight:800}
        .login-page input{border:none!important;border-bottom:2px solid #10b981!important;border-radius:0!important;background:transparent!important;color:#ecfdf5!important;padding:9px 2px!important}
        .login-page input::placeholder{color:#a7f3d0}
        .login-page input:focus{border-bottom-color:#facc15!important;box-shadow:none!important;outline:none}
        .login-page .primary-btn{background:linear-gradient(90deg,#059669,#10b981,#facc15,#059669)!important;background-size:300% 100%!important;animation:seShim 3s linear infinite;border-radius:999px!important;box-shadow:0 12px 26px rgba(16,185,129,.5);width:100%}
        .login-page .google-btn{background:transparent!important;color:#fde68a!important;border:1.5px solid rgba(250,204,21,.55)!important;border-radius:999px!important;width:100%}
        .login-page .or-divider{color:#6ee7b7!important}
        @media (max-width:560px){.se-welcome{padding:26px 34px 26px 18px!important}.se-welcome .se-wtitle{font-size:21px!important}}
      `}</style>
      <span className="se-cf" style={{ left: '5%', fontSize: 26, animationDuration: '4.5s' }}>🪙</span>
      <span className="se-cf" style={{ left: '16%', fontSize: 18, animationDuration: '6s', animationDelay: '-2s' }}>🪙</span>
      <span className="se-cf" style={{ left: '88%', fontSize: 28, animationDuration: '5s', animationDelay: '-1s' }}>💰</span>
      <span className="se-cf" style={{ left: '76%', fontSize: 18, animationDuration: '7s', animationDelay: '-4s' }}>⭐</span>
      <span className="se-cf" style={{ left: '48%', fontSize: 20, animationDuration: '5.5s', animationDelay: '-3s' }}>🪙</span>
      <span className="se-cr" style={{ left: '28%', fontSize: 17, animationDuration: '5s', animationDelay: '-2s' }}>✨</span>
      <span className="se-cr" style={{ left: '64%', fontSize: 19, animationDuration: '6.5s', animationDelay: '-4s' }}>🪙</span>
      <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: 560 }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <div style={{ display: 'flex', background: 'rgba(255,255,255,.08)', border: '1px solid rgba(250,204,21,.5)', borderRadius: 999, padding: 3 }}>
            <button onClick={() => setLang('bn')} style={{ border: 'none', cursor: 'pointer', borderRadius: 999, padding: '7px 16px', fontWeight: 900, fontSize: 13.5, background: !en ? 'linear-gradient(90deg,#b45309,#facc15)' : 'transparent', color: !en ? '#451a03' : '#a7f3d0' }}>বাংলা</button>
            <button onClick={() => setLang('en')} style={{ border: 'none', cursor: 'pointer', borderRadius: 999, padding: '7px 16px', fontWeight: 900, fontSize: 13.5, background: en ? 'linear-gradient(90deg,#b45309,#facc15)' : 'transparent', color: en ? '#451a03' : '#a7f3d0' }}>English</button>
          </div>
        </div>
        <div style={{ background: '#022c22', border: '1.5px solid rgba(250,204,21,.55)', borderRadius: 22, overflow: 'hidden', display: 'flex', boxShadow: '0 30px 60px rgba(0,0,0,.65)' }}>
          <div className="se-welcome" style={{ flex: 1.05, background: 'linear-gradient(140deg,#065f46,#059669 55%,#10b981)', clipPath: 'polygon(0 0,100% 0,72% 100%,0 100%)', padding: '34px 44px 34px 24px', color: '#fff', animation: 'seSlideL .7s both' }}>
            <div style={{ fontSize: 44, display: 'inline-block', animation: 'seFloat 2.6s ease-in-out infinite' }}>🪙</div>
            <div style={{ fontSize: 12, letterSpacing: 4, color: '#fde68a', fontWeight: 700, marginTop: 10 }}>✦ PREMIUM ✦</div>
            <div className="se-wtitle" style={{ fontSize: 31, fontWeight: 900, letterSpacing: 1, marginTop: 4, textShadow: '0 3px 14px rgba(0,0,0,.4)' }}>WELCOME!</div>
            <div style={{ width: 52, height: 3, background: 'linear-gradient(90deg,#facc15,transparent)', borderRadius: 99, margin: '12px 0' }}></div>
            <div style={{ fontWeight: 700, color: '#ecfdf5', fontSize: 15, lineHeight: 1.65 }}>
              {en ? <>Welcome to SottoEarn.<br />Earn coins,<br />get rewards.</> : <>SottoEarn-এ স্বাগতম।<br />কয়েন আয় করুন,<br />পুরস্কার পান।</>}
            </div>
            <div style={{ marginTop: 18, fontWeight: 900, fontSize: 13, color: '#fef9c3' }}>
              {en ? <>🎮 Games · 📋 Tasks<br />🎡 Spin · 👥 Refer</> : <>🎮 গেম · 📋 টাস্ক<br />🎡 Spin · 👥 Refer</>}
            </div>
          </div>
          <div style={{ flex: 1, padding: '30px 24px 28px 8px', color: '#fff', animation: 'seSlideR .7s .15s both', minWidth: 0 }}>
            <div style={{ fontSize: 27, fontWeight: 900, textAlign: 'center', marginBottom: 20, background: 'linear-gradient(90deg,#fde68a,#facc15,#fff7cc,#facc15)', backgroundSize: '200% 100%', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', animation: 'seShim 3.5s linear infinite' }}>
              {mode === 'login' ? (en ? 'Login' : 'লগইন') : (en ? 'Sign Up' : 'সাইন আপ')}
            </div>
            <form onSubmit={submit}>
              <label>{en ? 'Email Address' : 'ইমেইল ঠিকানা'}</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={en ? 'Enter email' : 'ইমেইল লিখুন'} required />
              <label>{en ? 'Password' : 'পাসওয়ার্ড'}</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={en ? 'Enter password' : 'পাসওয়ার্ড লিখুন'} minLength={6} required />
              {mode === 'signup' && (<>
                <label>{en ? 'Referral Code (if any)' : 'রেফারেল কোড (যদি থাকে)'}</label>
                <input type="text" value={refCode} onChange={e => setRefCode(e.target.value)} placeholder={en ? 'e.g. URHAS3959' : 'যেমন: URHAS3959'} />
              </>)}
              <button className="primary-btn" disabled={loading} style={{ marginTop: 14 }}>
                {loading ? (en ? 'Please wait...' : 'অনুগ্রহ করে অপেক্ষা করুন...') : mode === 'login' ? (en ? 'Login' : 'লগইন') : (en ? 'Create Account' : 'অ্যাকাউন্ট তৈরি করুন')}
              </button>
            </form>
            <div style={{ textAlign: 'center', color: '#a7f3d0', fontWeight: 700, fontSize: 13, marginTop: 14 }}>
              {mode === 'login'
                ? <>{en ? "Don't have an account? " : 'অ্যাকাউন্ট নাই? '}<span onClick={() => setMode('signup')} style={{ color: '#facc15', fontWeight: 900, cursor: 'pointer' }}>{en ? 'Sign Up' : 'সাইন আপ'}</span></>
                : <>{en ? 'Already have an account? ' : 'অ্যাকাউন্ট আছে? '}<span onClick={() => setMode('login')} style={{ color: '#facc15', fontWeight: 900, cursor: 'pointer' }}>{en ? 'Login' : 'লগইন'}</span></>}
            </div>
            <div className="or-divider">{en ? 'or' : 'অথবা'}</div>
            <button className="google-btn" onClick={googleLogin} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C41 35.4 44 30.2 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
              {en ? 'Continue with Google' : 'Google দিয়ে চালিয়ে যান'}
            </button>
            {message && <div className="login-message">{message}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

const { Telegraf, Markup } = require("telegraf");
const axios = require("axios");

// ==========================================
// সরাসরি এখানে মান বসিয়ে Commit করলেই চলবে
// ==========================================
const BOT_TOKEN = "9156463521:AAEASg2B7Q2_FzY7XdExB-zwD2v5wvS5Cuw"; // আপনার BotFather টোকেন এখানে দিন
const API_BASE = "https://api.zebrasms.com/api/v1";
const MAUTH_KEY = "1DSBIXIEEUC";

const GETNUM_URL = `${API_BASE}/publicapi/getnum`;
const GETUPDATE_URL = `${API_BASE}/publicapi/getupdate`;
const LIVEACCESS_URL = `${API_BASE}/publicapi/liveaccess`;

const DEV_CONTACT = "@Efty67";
const BOT_NAME = "Efty OTP Bot";
const BOT_TAG = "V2.0 LIVE";
// ==========================================

const bot = new Telegraf(BOT_TOKEN);

const SERVICE_FILTERS = [
  "সব সার্ভিস",
  "WhatsApp",
  "IMO",
  "Instagram",
  "Telegram",
  "Facebook",
  "verify",
];

// ইউজার স্টেট স্টোর
const userStates = new Map();

function getUser(userId) {
  if (!userStates.has(userId)) {
    userStates.set(userId, {
      serviceFilter: "সব সার্ভিস",
      selectedRange: null,
      activeNumber: null,
      expiresMs: null,
      createdAt: null,
      seenOtpKeys: new Set(),
    });
  }
  return userStates.get(userId);
}

// বিশ্বের ডায়ালিং কোড -> [ISO2, Country Name]
const DIAL_CODE_MAP = {
  "1242": ["BS", "Bahamas"], "1246": ["BB", "Barbados"], "1268": ["AG", "Antigua & Barbuda"],
  "1345": ["KY", "Cayman Islands"], "1441": ["BM", "Bermuda"], "1758": ["LC", "St. Lucia"],
  "1787": ["PR", "Puerto Rico"], "1809": ["DO", "Dominican Republic"], "1868": ["TT", "Trinidad & Tobago"],
  "1876": ["JM", "Jamaica"],
  "211": ["SS", "South Sudan"], "212": ["MA", "Morocco"], "213": ["DZ", "Algeria"],
  "216": ["TN", "Tunisia"], "218": ["LY", "Libya"], "220": ["GM", "Gambia"],
  "221": ["SN", "Senegal"], "222": ["MR", "Mauritania"], "223": ["ML", "Mali"],
  "224": ["GN", "Guinea"], "225": ["CI", "Ivory Coast"], "226": ["BF", "Burkina Faso"],
  "227": ["NE", "Niger"], "228": ["TG", "Togo"], "229": ["BJ", "Benin"],
  "230": ["MU", "Mauritius"], "231": ["LR", "Liberia"], "232": ["SL", "Sierra Leone"],
  "233": ["GH", "Ghana"], "234": ["NG", "Nigeria"], "235": ["TD", "Chad"],
  "237": ["CM", "Cameroon"], "241": ["GA", "Gabon"], "242": ["CG", "Congo"],
  "243": ["CD", "DR Congo"], "244": ["AO", "Angola"], "248": ["SC", "Seychelles"],
  "249": ["SD", "Sudan"], "250": ["RW", "Rwanda"], "251": ["ET", "Ethiopia"],
  "252": ["SO", "Somalia"], "253": ["DJ", "Djibouti"], "254": ["KE", "Kenya"],
  "255": ["TZ", "Tanzania"], "256": ["UG", "Uganda"], "257": ["BI", "Burundi"],
  "258": ["MZ", "Mozambique"], "260": ["ZM", "Zambia"], "261": ["MG", "Madagascar"],
  "263": ["ZW", "Zimbabwe"], "264": ["NA", "Namibia"], "265": ["MW", "Malawi"],
  "266": ["LS", "Lesotho"], "267": ["BW", "Botswana"], "268": ["SZ", "Eswatini"],
  "351": ["PT", "Portugal"], "353": ["IE", "Ireland"], "358": ["FI", "Finland"],
  "370": ["LT", "Lithuania"], "371": ["LV", "Latvia"], "372": ["EE", "Estonia"],
  "374": ["AM", "Armenia"], "375": ["BY", "Belarus"], "380": ["UA", "Ukraine"],
  "381": ["RS", "Serbia"], "420": ["CZ", "Czechia"], "421": ["SK", "Slovakia"],
  "502": ["GT", "Guatemala"], "503": ["SV", "El Salvador"], "504": ["HN", "Honduras"],
  "505": ["NI", "Nicaragua"], "506": ["CR", "Costa Rica"], "507": ["PA", "Panama"],
  "509": ["HT", "Haiti"], "591": ["BO", "Bolivia"], "593": ["EC", "Ecuador"],
  "595": ["PY", "Paraguay"], "598": ["UY", "Uruguay"], "852": ["HK", "Hong Kong"],
  "855": ["KH", "Cambodia"], "880": ["BD", "Bangladesh"], "886": ["TW", "Taiwan"],
  "960": ["MV", "Maldives"], "961": ["LB", "Lebanon"], "962": ["JO", "Jordan"],
  "964": ["IQ", "Iraq"], "965": ["KW", "Kuwait"], "966": ["SA", "Saudi Arabia"],
  "968": ["OM", "Oman"], "971": ["AE", "United Arab Emirates"], "972": ["IL", "Israel"],
  "973": ["BH", "Bahrain"], "974": ["QA", "Qatar"], "977": ["NP", "Nepal"],
  "992": ["TJ", "Tajikistan"], "994": ["AZ", "Azerbaijan"], "995": ["GE", "Georgia"],
  "998": ["UZ", "Uzbekistan"],
  "20": ["EG", "Egypt"], "27": ["ZA", "South Africa"], "30": ["GR", "Greece"],
  "31": ["NL", "Netherlands"], "32": ["BE", "Belgium"], "33": ["FR", "France"],
  "34": ["ES", "Spain"], "36": ["HU", "Hungary"], "39": ["IT", "Italy"],
  "40": ["RO", "Romania"], "41": ["CH", "Switzerland"], "43": ["AT", "Austria"],
  "44": ["GB", "United Kingdom"], "45": ["DK", "Denmark"], "46": ["SE", "Sweden"],
  "47": ["NO", "Norway"], "48": ["PL", "Poland"], "49": ["DE", "Germany"],
  "51": ["PE", "Peru"], "52": ["MX", "Mexico"], "53": ["CU", "Cuba"],
  "54": ["AR", "Argentina"], "55": ["BR", "Brazil"], "56": ["CL", "Chile"],
  "57": ["CO", "Colombia"], "58": ["VE", "Venezuela"], "60": ["MY", "Malaysia"],
  "61": ["AU", "Australia"], "62": ["ID", "Indonesia"], "63": ["PH", "Philippines"],
  "64": ["NZ", "New Zealand"], "65": ["SG", "Singapore"], "66": ["TH", "Thailand"],
  "81": ["JP", "Japan"], "82": ["KR", "South Korea"], "84": ["VN", "Vietnam"],
  "86": ["CN", "China"], "90": ["TR", "Turkey"], "91": ["IN", "India"],
  "92": ["PK", "Pakistan"], "94": ["LK", "Sri Lanka"], "95": ["MM", "Myanmar"],
  "98": ["IR", "Iran"],
  "1": ["US", "United States / Canada"], "7": ["RU", "Russia / Kazakhstan"],
};

function iso2ToFlag(iso2 = "") {
  const code = String(iso2).trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "🌍";
  const A = 0x1f1e6;
  return String.fromCodePoint(
    A + (code.charCodeAt(0) - 65),
    A + (code.charCodeAt(1) - 65)
  );
}

function resolveCountry({ input = "", iso2 = "", country = "", dialCode = "" }) {
  if (iso2 && /^[A-Za-z]{2}$/.test(String(iso2).trim())) {
    const cleanIso = String(iso2).trim().toUpperCase();
    return {
      iso2: cleanIso,
      country: country || cleanIso,
      dialCode: dialCode ? `+${String(dialCode).replace(/^\+/, "")}` : "",
      flag: iso2ToFlag(cleanIso),
    };
  }

  const digits = String(input).replace(/\D/g, "");
  const codes = Object.keys(DIAL_CODE_MAP).sort((a, b) => b.length - a.length);
  for (const code of codes) {
    if (digits.startsWith(code)) {
      const [mappedIso, mappedName] = DIAL_CODE_MAP[code];
      return {
        iso2: mappedIso,
        country: country || mappedName,
        dialCode: dialCode ? `+${String(dialCode).replace(/^\+/, "")}` : `+${code}`,
        flag: iso2ToFlag(mappedIso),
      };
    }
  }

  return {
    iso2: "UN",
    country: country || "Global",
    dialCode: dialCode ? `+${String(dialCode).replace(/^\+/, "")}` : "",
    flag: "🌍",
  };
}

function getServiceIcon(srv = "") {
  const s = String(srv).toLowerCase();
  if (s.includes("whatsapp") || s.includes("wa")) return "🟢";
  if (s.includes("imo")) return "🟦";
  if (s.includes("instagram") || s.includes("ig") || s.includes("insta")) return "🟣";
  if (s.includes("telegram") || s.includes("tg")) return "🔷";
  if (s.includes("facebook") || s.includes("fb")) return "🔵";
  if (s.includes("tiktok")) return "⚫";
  if (s.includes("verify")) return "🔐";
  return "📩";
}

function maskNumber(num = "") {
  const clean = String(num).trim();
  if (!clean) return "••••••";
  if (clean.length <= 7) return `${clean}•••`;
  return `${clean.slice(0, 7)}•••`;
}

function extractOtpCode(text = "") {
  const m = String(text).match(/\b(\d{4,8})\b/);
  return m ? m[1] : null;
}

function formatRemainingTime(expiresMs) {
  if (!expiresMs) return "15 min";
  const diffMin = Math.max(1, Math.round((Number(expiresMs) - Date.now()) / 60000));
  return `${diffMin} min`;
}

function getRows(payload) {
  if (!payload) return [];
  if (Array.isArray(payload?.data?.rows)) return payload.data.rows;
  if (Array.isArray(payload?.rows)) return payload.rows;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

// 1) POST /publicapi/getnum
async function apiGetNumber(range) {
  try {
    const body = range ? { range } : {};
    const res = await axios.post(GETNUM_URL, body, {
      headers: {
        MAuth: MAUTH_KEY,
        "Content-Type": "application/json",
      },
      timeout: 12000,
    });
    if (res.data?.meta && res.data.meta.code !== 0) return null;
    const rows = getRows(res.data);
    const first = rows[0] || res.data?.data || res.data;
    if (!first || !first.number) return null;

    return {
      number: String(first.number).replace(/^\+?/, "+"),
      range: first.range || range || "API",
      country: first.country || "",
      iso2: first.iso2 || "",
      operator: first.operator || "",
      dialCode: first.dial_code || "",
      expiresMs: first.expires_ms || null,
    };
  } catch (err) {
    console.error("getnum error:", err.message);
    return null;
  }
}

// 2) GET /publicapi/getupdate
async function apiGetUpdate(params = {}) {
  try {
    const res = await axios.get(GETUPDATE_URL, {
      params,
      headers: {
        MAuth: MAUTH_KEY,
      },
      timeout: 12000,
    });
    if (res.data?.meta && res.data.meta.code !== 0) return [];
    return getRows(res.data);
  } catch (err) {
    console.error("getupdate error:", err.message);
    return [];
  }
}

// 3) GET /publicapi/liveaccess?sender=...
async function apiLiveAccess(senderFilter = "সব সার্ভিস") {
  try {
    const params =
      senderFilter && senderFilter !== "সব সার্ভিস"
        ? { sender: senderFilter }
        : {};
    const res = await axios.get(LIVEACCESS_URL, {
      params,
      headers: {
        MAuth: MAUTH_KEY,
      },
      timeout: 12000,
    });
    if (res.data?.meta && res.data.meta.code !== 0) return [];
    return getRows(res.data);
  } catch (err) {
    console.error("liveaccess error:", err.message);
    return [];
  }
}

// সক্রিয় রেঞ্জ লিস্ট পার্স করা (`liveaccess` ও `getupdate` থেকে)
async function getActiveRangesFromApi(senderFilter) {
  const liveRows = await apiLiveAccess(senderFilter);
  const updateRows = liveRows.length === 0 ? await apiGetUpdate() : [];
  const sourceRows = liveRows.length > 0 ? liveRows : updateRows;

  const map = new Map();
  let totalActiveCount = 0;

  for (const row of sourceRows) {
    const sender = row.sender || row.service || "";
    const rowCount = Number(row.count) || 0;
    if (rowCount > 0) totalActiveCount += rowCount;

    if (Array.isArray(row.ranges)) {
      for (const rng of row.ranges) {
        const code = String(rng || "").trim();
        if (!code) continue;
        if (!map.has(code)) {
          map.set(code, {
            rangeCode: code,
            senders: new Set(sender ? [sender] : []),
          });
        } else if (sender) {
          map.get(code).senders.add(sender);
        }
      }
    }

    const singleRange = String(row.range || "").trim();
    if (singleRange) {
      if (!map.has(singleRange)) {
        map.set(singleRange, {
          rangeCode: singleRange,
          senders: new Set(sender ? [sender] : []),
        });
      } else if (sender) {
        map.get(singleRange).senders.add(sender);
      }
    }
  }

  const list = Array.from(map.values()).map((x) => ({
    rangeCode: x.rangeCode,
    senders: Array.from(x.senders),
  }));

  return {
    ranges: list,
    activeBadge: totalActiveCount > 0 ? `${totalActiveCount} Active` : `${list.length} Active`,
  };
}

// কোনো নির্দিষ্ট ইউজারের নেওয়া নাম্বারে নতুন OTP এসেছে কি না চেক করে ইনবক্সে পাঠানো
async function checkAndDeliverUserOtp(userId, preloadedUpdates = null) {
  const state = userStates.get(userId);
  if (!state || !state.activeNumber || !state.createdAt) return;

  const expired = state.expiresMs
    ? Date.now() > Number(state.expiresMs)
    : Date.now() - state.createdAt > 15 * 60 * 1000;

  if (expired) {
    state.activeNumber = null;
    return;
  }

  const updates = preloadedUpdates || (await apiGetUpdate());
  const targetDigits = String(state.activeNumber).replace(/\D/g, "");

  for (const row of updates) {
    const rowDigits = String(row.number || "").replace(/\D/g, "");
    if (!rowDigits || rowDigits !== targetDigits) continue;

    const text = row.message || "";
    if (!text) continue;

    const key = `${rowDigits}_${row.at_ms || ""}_${text}`;
    if (state.seenOtpKeys.has(key)) continue;
    state.seenOtpKeys.add(key);

    const code = extractOtpCode(text);
    const sender = row.sender || "SMS";

    try {
      await bot.telegram.sendMessage(
        userId,
        [
          `📩 *নতুন OTP এসেছে (Inbox)!*`,
          `━━━━━━━━━━━━━━━━━━━━━━`,
          `📞 *Number:* \`${row.number || state.activeNumber}\``,
          `${getServiceIcon(sender)} *Sender:* \`${sender}\``,
          code ? `🔐 *OTP Code:* \`${code}\`` : "",
          `💬 *Message:*`,
          `\`${text}\``,
          `━━━━━━━━━━━━━━━━━━━━━━`,
          `💡 নাম্বার ও কোড-এর ওপর চাপ দিলে কপি হবে`,
          `👨‍💻 *Developer:* ${DEV_CONTACT}`,
        ]
          .filter(Boolean)
          .join("\n"),
        { parse_mode: "Markdown" }
      );
    } catch (err) {
      console.error("Send OTP error:", err.message);
    }
  }
}

function inboxKeyboard() {
  return Markup.keyboard([
    ["📡 সচল রেঞ্জসমূহ", "⚡ নম্বর জেনারেট করুন"],
    ["🔴 লাইভ OTP ফিড", "👨‍💻 Developer Contact"],
  ]).resize();
}

function welcomeMessage(firstName = "Friend") {
  return [
    `🛡️ *${BOT_NAME}* \`${BOT_TAG}\``,
    `হোয়াটসঅ্যাপ, ইমো, ইনস্টাগ্রাম ও সকল সোশ্যাল মিডিয়ার লাইভ OTP রিসিভার`,
    `🟢 *Auto Sync:* \`ACTIVE\``,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `👋 স্বাগতম *${firstName}*!`,
    `🔹 অ্যাকাউন্ট ছাড়াই সরাসরি সচল রেঞ্জ থেকে নাম্বার নিন`,
    `🔹 নাম্বার বা কোড-এর ওপর চাপ দিলে সরাসরি কপি হবে`,
    `🔹 সব আপডেট ও OTP সরাসরি আপনার *Inbox*-এ পাবেন`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `👨‍💻 *Developer:* ${DEV_CONTACT}`,
  ].join("\n");
}

async function sendRangesInbox(ctx, isEdit = false) {
  await checkAndDeliverUserOtp(ctx.from.id);

  const state = getUser(ctx.from.id);
  const { ranges, activeBadge } = await getActiveRangesFromApi(state.senderFilter);

  const filterButtons = [];
  for (let i = 0; i < SERVICE_FILTERS.length; i += 2) {
    const row = [];
    const s1 = SERVICE_FILTERS[i];
    row.push(
      Markup.button.callback(
        state.senderFilter === s1 ? `✓ ${s1}` : `${getServiceIcon(s1)} ${s1}`,
        `f_${encodeURIComponent(s1)}`
      )
    );
    if (SERVICE_FILTERS[i + 1]) {
      const s2 = SERVICE_FILTERS[i + 1];
      row.push(
        Markup.button.callback(
          state.senderFilter === s2 ? `✓ ${s2}` : `${getServiceIcon(s2)} ${s2}`,
          `f_${encodeURIComponent(s2)}`
        )
      );
    }
    filterButtons.push(row);
  }

  if (ranges.length === 0) {
    const emptyText = [
      `🛡️ *${BOT_NAME}* \`${BOT_TAG}\``,
      `📡 *সচল রেঞ্জসমূহ (যেগুলোতে কাজ চলছে)* \`0 Active\``,
      `🎯 *সার্ভিস ফিল্টার:* \`${state.senderFilter}\``,
      `━━━━━━━━━━━━━━━━━━━━━━`,
      `⚠️ বর্তমানে API থেকে কোনো সচল রেঞ্জ পাওয়া যায়নি।`,
      `💡 অন্য সার্ভিস ফিল্টার বা *⚡ নম্বর জেনারেট করুন* চাপুন।`,
    ].join("\n");

    const markup = Markup.inlineKeyboard([
      ...filterButtons,
      [Markup.button.callback("⚡ নম্বর জেনারেট করুন", "gen_now")],
    ]);

    if (isEdit) {
      try {
        return await ctx.editMessageText(emptyText, { parse_mode: "Markdown", ...markup });
      } catch (_) {}
    }
    return ctx.replyWithMarkdown(emptyText, markup);
  }

  if (!state.selectedRange || !ranges.some((r) => r.rangeCode === state.selectedRange)) {
    state.selectedRange = ranges[0].rangeCode;
  }

  const lines = [
    `🛡️ *${BOT_NAME}* \`${BOT_TAG}\` • 🟢 \`Auto Sync\``,
    `📡 *সচল রেঞ্জসমূহ (যেগুলোতে কাজ চলছে)* \`${activeBadge}\``,
    `🎯 *সার্ভিস:* \`${state.senderFilter}\` | 📌 *সিলেক্টেড:* \`${state.selectedRange}\``,
    `━━━━━━━━━━━━━━━━━━━━━━`,
  ];

  const buttons = [...filterButtons];

  for (const r of ranges) {
    const selected = state.selectedRange === r.rangeCode;
    const geo = resolveCountry({ input: r.rangeCode });
    const senderText =
      r.senders.length > 0
        ? r.senders.map((s) => `${getServiceIcon(s)} \`${s}\``).join(" • ")
        : "`Active`";

    lines.push(
      `${selected ? "🟢" : "▪️"} ${geo.flag} *\`${r.rangeCode}\`*  ${selected ? "`✓ সিলেক্টেড`" : "`ক্লিক করুন`"}`
    );
    lines.push(`   ↳ ${senderText}`);

    buttons.push([
      Markup.button.callback(
        selected ? `✓ ${r.rangeCode} • সিলেক্টেড` : `সিলেক্ট করুন • ${r.rangeCode}`,
        `r_${encodeURIComponent(r.rangeCode)}`
      ),
    ]);
  }

  lines.push(`━━━━━━━━━━━━━━━━━━━━━━`);
  lines.push(`📋 *সিলেক্টেড রেঞ্জ থেকে নম্বর নিন:* \`${state.selectedRange}\``);

  buttons.push([
    Markup.button.callback(`⚡ নম্বর জেনারেট করুন (${state.selectedRange})`, "gen_now"),
  ]);
  buttons.push([Markup.button.callback("🔴 লাইভ OTP ফিড (সব রেঞ্জ ও সোশ্যাল মিডিয়া)", "live_now")]);

  const text = lines.join("\n");
  const markup = Markup.inlineKeyboard(buttons);

  if (isEdit) {
    try {
      return await ctx.editMessageText(text, { parse_mode: "Markdown", ...markup });
    } catch (_) {}
  }
  return ctx.replyWithMarkdown(text, markup);
}

async function sendGeneratedNumberInbox(ctx) {
  await checkAndDeliverUserOtp(ctx.from.id);

  const state = getUser(ctx.from.id);
  const targetRange = state.selectedRange;

  const wait = await ctx.reply(
    targetRange
      ? `⚡ \`${targetRange}\` রেঞ্জ থেকে নম্বর জেনারেট হচ্ছে...`
      : `⚡ নম্বর জেনারেট হচ্ছে...`,
    { parse_mode: "Markdown" }
  );

  const res = await apiGetNumber(targetRange);
  try {
    await ctx.deleteMessage(wait.message_id);
  } catch (_) {}

  if (!res) {
    return ctx.replyWithMarkdown(
      [
        `⚠️ *এই মুহূর্তে নম্বর জেনারেট করা যায়নি।*`,
        `💡 অন্য রেঞ্জ সিলেক্ট করুন অথবা *লাইভ OTP ফিড* চেক করুন।`,
        `👨‍💻 *Developer:* ${DEV_CONTACT}`,
      ].join("\n"),
      inboxKeyboard()
    );
  }

  const geo = resolveCountry({
    input: res.number || res.range,
    iso2: res.iso2,
    country: res.country,
    dialCode: res.dialCode,
  });

  state.activeNumber = res.number;
  state.selectedRange = res.range;
  state.expiresMs = res.expiresMs;
  state.createdAt = Date.now();
  state.seenOtps.clear();

  await ctx.replyWithMarkdown(
    [
      `✅ *নম্বর জেনারেট সফল হয়েছে!*`,
      `━━━━━━━━━━━━━━━━━━━━━━`,
      `${geo.flag} *Country:* \`${geo.country}\` ${geo.dialCode ? `(\`${geo.dialCode}\`)` : ""}`,
      res.operator ? `📶 *Operator:* \`${res.operator}\`` : "",
      `📡 *Range:* \`${res.range}\``,
      `📞 *Number:* \`${res.number}\``,
      `⏳ *Expires in:* \`${formatRemainingTime(res.expiresMs)}\``,
      `🔄 *Status:* \`ওটিপির জন্য অপেক্ষা করছি...\``,
      `━━━━━━━━━━━━━━━━━━━━━━`,
      `💡 নাম্বারটির ওপর চাপ দিলে সরাসরি কপি হবে`,
    ]
      .filter(Boolean)
      .join("\n"),
    Markup.inlineKeyboard([
      [Markup.button.callback("🔄 নতুন নম্বর নিন", "gen_now")],
      [Markup.button.callback("📡 সচল রেঞ্জসমূহ", "ranges_inbox")],
    ])
  );
}

async function sendLiveFeedInbox(ctx) {
  const state = getUser(ctx.from.id);
  const liveRows = await apiLiveAccess(state.senderFilter);
  const updateRows = await apiGetUpdate();

  // সক্রিয় ইউজারের OTP থাকলে সেটাও সাথে সাথে চেক করে পাঠানো
  await checkAndDeliverUserOtp(ctx.from.id, updateRows);

  const smsRows = updateRows.filter((r) => Boolean(r.message));
  const displayRows = smsRows.length > 0 ? smsRows : liveRows;

  if (!displayRows.length) {
    return ctx.replyWithMarkdown(
      [
        `🔴 *লাইভ OTP ফিড (সব রেঞ্জ ও সোশ্যাল মিডিয়া)* \`LIVE\``,
        `কোন রেঞ্জ থেকে কোন অ্যাপে এখন কোড আসছে দেখুন`,
        `━━━━━━━━━━━━━━━━━━━━━━`,
        `বর্তমানে কোনো লাইভ কোড পাওয়া যায়নি। কিছুক্ষণ পর আবার চেক করুন।`,
        `👨‍💻 *Developer:* ${DEV_CONTACT}`,
      ].join("\n"),
      inboxKeyboard()
    );
  }

  const lines = displayRows.slice(0, 8).map((row, idx) => {
    const sender = row.sender || state.senderFilter || "OTP";
    const sampleNum = row.number || (Array.isArray(row.ranges) ? row.ranges[0] : "") || "";
    const geo = resolveCountry({
      input: sampleNum,
      country: row.country || "",
    });
    const code = extractOtpCode(row.message || "") || "LIVE";
    const numBlock = row.number ? `\`${maskNumber(row.number)}\`` : `\`${sampleNum || "Active"}\``;
    return `${idx + 1}. ${getServiceIcon(sender)} *${sender}* | ${geo.flag} ${numBlock} | কোড: \`${code}\``;
  });

  await ctx.replyWithMarkdown(
    [
      `🔴 *লাইভ OTP ফিড (সব রেঞ্জ ও সোশ্যাল মিডিয়া)* \`LIVE\``,
      `কোন রেঞ্জ থেকে কোন অ্যাপে এখন কোড আসছে দেখুন`,
      `━━━━━━━━━━━━━━━━━━━━━━`,
      ...lines,
      `━━━━━━━━━━━━━━━━━━━━━━`,
      `👨‍💻 *Developer:* ${DEV_CONTACT}`,
    ].join("\n"),
    Markup.inlineKeyboard([
      [Markup.button.callback("⚡ নম্বর জেনারেট করুন", "gen_now")],
      [Markup.button.callback("📡 সচল রেঞ্জসমূহ", "ranges_inbox")],
    ])
  );
}

bot.start(async (ctx) => {
  await checkAndDeliverUserOtp(ctx.from.id);
  await ctx.replyWithMarkdown(
    welcomeMessage(ctx.from?.first_name || "Friend"),
    inboxKeyboard()
  );
  await sendRangesInbox(ctx, false);
});

bot.hears("📡 সচল রেঞ্জসমূহ", (ctx) => sendRangesInbox(ctx, false));
bot.hears("⚡ নম্বর জেনারেট করুন", (ctx) => sendGeneratedNumberInbox(ctx));
bot.hears("🔴 লাইভ OTP ফিড", (ctx) => sendLiveFeedInbox(ctx));
bot.hears("👨‍💻 Developer Contact", async (ctx) => {
  await checkAndDeliverUserOtp(ctx.from.id);
  await ctx.replyWithMarkdown(
    [
      `🤖 *${BOT_NAME}* \`${BOT_TAG}\``,
      `👨‍💻 *Developer:* ${DEV_CONTACT}`,
    ].join("\n")
  );
});

bot.action(/^f_(.+)$/, async (ctx) => {
  const state = getUser(ctx.from.id);
  state.senderFilter = decodeURIComponent(ctx.match[1]);
  await ctx.answerCbQuery(`ফিল্টার: ${state.senderFilter}`);
  await sendRangesInbox(ctx, true);
});

bot.action(/^r_(.+)$/, async (ctx) => {
  const state = getUser(ctx.from.id);
  state.selectedRange = decodeURIComponent(ctx.match[1]);
  await ctx.answerCbQuery(`✓ সিলেক্টেড: ${state.selectedRange}`);
  await sendRangesInbox(ctx, true);
});

bot.action("gen_now", async (ctx) => {
  await ctx.answerCbQuery();
  await sendGeneratedNumberInbox(ctx);
});

bot.action("live_now", async (ctx) => {
  await ctx.answerCbQuery();
  await sendLiveFeedInbox(ctx);
});

bot.action("ranges_inbox", async (ctx) => {
  await ctx.answerCbQuery();
  await sendRangesInbox(ctx, false);
});

// Local polling / warm instance sync
setInterval(async () => {
  if (userStates.size === 0) return;
  const updates = await apiGetUpdate();
  if (!updates.length) return;

  for (const userId of userStates.keys()) {
    await checkAndDeliverUserOtp(userId, updates);
  }
}, 8000);

if (process.env.VERCEL) {
  module.exports = async (req, res) => {
    try {
      if (req.method === "POST") {
        await bot.handleUpdate(req.body, res);
      } else {
        res.status(200).send(`${BOT_NAME} ${BOT_TAG} running!`);
      }
    } catch (err) {
      console.error("Webhook error:", err);
      res.status(500).send("Internal Server Error");
    }
  };
} else {
  bot.launch().then(() => console.log(`${BOT_NAME} ${BOT_TAG} started.`));
}

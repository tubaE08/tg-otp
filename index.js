require("dotenv").config();
const { Telegraf, Markup } = require("telegraf");
const axios = require("axios");

const BOT_TOKEN = process.env.BOT_TOKEN || "YOUR_TELEGRAM_BOT_TOKEN";
const API_KEY = process.env.ZEBRASMS_API_KEY || "1DSBIXIEEUC";
const BASE_URL =
  process.env.ZEBRASMS_BASE_URL || "https://api.zebrasms.com/api/v1/publicapi";
const LIVE_GROUP_ID = process.env.LIVE_GROUP_ID || "@teamex2";
const BOT_USERNAME = (process.env.BOT_USERNAME || "EftyOtpBot").replace(/^@/, "");
const DEV_CONTACT = "@Efty67";
const BOT_NAME = "Efty OTP Bot";

const bot = new Telegraf(BOT_TOKEN);

// সেশন ও লাইভ ইভেন্ট ট্র্যাকিং
const userSessions = new Map(); // userId -> { number, range, service, country, createdAt, seenOtpKeys: Set }
const seenGroupEvents = new Set();

// বিশ্বের ডায়ালিং কোড -> [ISO2, Country Name] ম্যাপ (লম্বা কোড আগে চেক হবে)
const DIAL_CODE_MAP = {
  // 4-digit / NANP & Caribbean / Special
  "1242": ["BS", "Bahamas"],
  "1246": ["BB", "Barbados"],
  "1264": ["AI", "Anguilla"],
  "1268": ["AG", "Antigua & Barbuda"],
  "1284": ["VG", "British Virgin Islands"],
  "1340": ["VI", "US Virgin Islands"],
  "1345": ["KY", "Cayman Islands"],
  "1441": ["BM", "Bermuda"],
  "1473": ["GD", "Grenada"],
  "1649": ["TC", "Turks & Caicos"],
  "1664": ["MS", "Montserrat"],
  "1670": ["MP", "Northern Mariana Islands"],
  "1671": ["GU", "Guam"],
  "1684": ["AS", "American Samoa"],
  "1721": ["SX", "Sint Maarten"],
  "1758": ["LC", "St. Lucia"],
  "1767": ["DM", "Dominica"],
  "1784": ["VC", "St. Vincent & Grenadines"],
  "1787": ["PR", "Puerto Rico"],
  "1809": ["DO", "Dominican Republic"],
  "1829": ["DO", "Dominican Republic"],
  "1849": ["DO", "Dominican Republic"],
  "1868": ["TT", "Trinidad & Tobago"],
  "1869": ["KN", "St. Kitts & Nevis"],
  "1876": ["JM", "Jamaica"],
  "1939": ["PR", "Puerto Rico"],

  // 3-digit codes
  "211": ["SS", "South Sudan"],
  "212": ["MA", "Morocco"],
  "213": ["DZ", "Algeria"],
  "216": ["TN", "Tunisia"],
  "218": ["LY", "Libya"],
  "220": ["GM", "Gambia"],
  "221": ["SN", "Senegal"],
  "222": ["MR", "Mauritania"],
  "223": ["ML", "Mali"],
  "224": ["GN", "Guinea"],
  "225": ["CI", "Côte d'Ivoire"],
  "226": ["BF", "Burkina Faso"],
  "227": ["NE", "Niger"],
  "228": ["TG", "Togo"],
  "229": ["BJ", "Benin"],
  "230": ["MU", "Mauritius"],
  "231": ["LR", "Liberia"],
  "232": ["SL", "Sierra Leone"],
  "233": ["GH", "Ghana"],
  "234": ["NG", "Nigeria"],
  "235": ["TD", "Chad"],
  "236": ["CF", "Central African Republic"],
  "237": ["CM", "Cameroon"],
  "238": ["CV", "Cape Verde"],
  "239": ["ST", "São Tomé & Príncipe"],
  "240": ["GQ", "Equatorial Guinea"],
  "241": ["GA", "Gabon"],
  "242": ["CG", "Congo"],
  "243": ["CD", "DR Congo"],
  "244": ["AO", "Angola"],
  "245": ["GW", "Guinea-Bissau"],
  "246": ["IO", "Diego Garcia"],
  "248": ["SC", "Seychelles"],
  "249": ["SD", "Sudan"],
  "250": ["RW", "Rwanda"],
  "251": ["ET", "Ethiopia"],
  "252": ["SO", "Somalia"],
  "253": ["DJ", "Djibouti"],
  "254": ["KE", "Kenya"],
  "255": ["TZ", "Tanzania"],
  "256": ["UG", "Uganda"],
  "257": ["BI", "Burundi"],
  "258": ["MZ", "Mozambique"],
  "260": ["ZM", "Zambia"],
  "261": ["MG", "Madagascar"],
  "262": ["RE", "Réunion"],
  "263": ["ZW", "Zimbabwe"],
  "264": ["NA", "Namibia"],
  "265": ["MW", "Malawi"],
  "266": ["LS", "Lesotho"],
  "267": ["BW", "Botswana"],
  "268": ["SZ", "Eswatini"],
  "269": ["KM", "Comoros"],
  "290": ["SH", "St. Helena"],
  "291": ["ER", "Eritrea"],
  "297": ["AW", "Aruba"],
  "298": ["FO", "Faroe Islands"],
  "299": ["GL", "Greenland"],
  "350": ["GI", "Gibraltar"],
  "351": ["PT", "Portugal"],
  "352": ["LU", "Luxembourg"],
  "353": ["IE", "Ireland"],
  "354": ["IS", "Iceland"],
  "355": ["AL", "Albania"],
  "356": ["MT", "Malta"],
  "357": ["CY", "Cyprus"],
  "358": ["FI", "Finland"],
  "359": ["BG", "Bulgaria"],
  "370": ["LT", "Lithuania"],
  "371": ["LV", "Latvia"],
  "372": ["EE", "Estonia"],
  "373": ["MD", "Moldova"],
  "374": ["AM", "Armenia"],
  "375": ["BY", "Belarus"],
  "376": ["AD", "Andorra"],
  "377": ["MC", "Monaco"],
  "378": ["SM", "San Marino"],
  "380": ["UA", "Ukraine"],
  "381": ["RS", "Serbia"],
  "382": ["ME", "Montenegro"],
  "383": ["XK", "Kosovo"],
  "385": ["HR", "Croatia"],
  "386": ["SI", "Slovenia"],
  "387": ["BA", "Bosnia & Herzegovina"],
  "389": ["MK", "North Macedonia"],
  "420": ["CZ", "Czechia"],
  "421": ["SK", "Slovakia"],
  "423": ["LI", "Liechtenstein"],
  "500": ["FK", "Falkland Islands"],
  "501": ["BZ", "Belize"],
  "502": ["GT", "Guatemala"],
  "503": ["SV", "El Salvador"],
  "504": ["HN", "Honduras"],
  "505": ["NI", "Nicaragua"],
  "506": ["CR", "Costa Rica"],
  "507": ["PA", "Panama"],
  "508": ["PM", "St. Pierre & Miquelon"],
  "509": ["HT", "Haiti"],
  "590": ["GP", "Guadeloupe"],
  "591": ["BO", "Bolivia"],
  "592": ["GY", "Guyana"],
  "593": ["EC", "Ecuador"],
  "594": ["GF", "French Guiana"],
  "595": ["PY", "Paraguay"],
  "596": ["MQ", "Martinique"],
  "597": ["SR", "Suriname"],
  "598": ["UY", "Uruguay"],
  "599": ["CW", "Curaçao"],
  "670": ["TL", "Timor-Leste"],
  "672": ["NF", "Norfolk Island"],
  "673": ["BN", "Brunei"],
  "674": ["NR", "Nauru"],
  "675": ["PG", "Papua New Guinea"],
  "676": ["TO", "Tonga"],
  "677": ["SB", "Solomon Islands"],
  "678": ["VU", "Vanuatu"],
  "679": ["FJ", "Fiji"],
  "680": ["PW", "Palau"],
  "681": ["WF", "Wallis & Futuna"],
  "682": ["CK", "Cook Islands"],
  "683": ["NU", "Niue"],
  "685": ["WS", "Samoa"],
  "686": ["KI", "Kiribati"],
  "687": ["NC", "New Caledonia"],
  "688": ["TV", "Tuvalu"],
  "689": ["PF", "French Polynesia"],
  "690": ["TK", "Tokelau"],
  "691": ["FM", "Micronesia"],
  "692": ["MH", "Marshall Islands"],
  "850": ["KP", "North Korea"],
  "852": ["HK", "Hong Kong"],
  "853": ["MO", "Macau"],
  "855": ["KH", "Cambodia"],
  "856": ["LA", "Laos"],
  "880": ["BD", "Bangladesh"],
  "886": ["TW", "Taiwan"],
  "960": ["MV", "Maldives"],
  "961": ["LB", "Lebanon"],
  "962": ["JO", "Jordan"],
  "963": ["SY", "Syria"],
  "964": ["IQ", "Iraq"],
  "965": ["KW", "Kuwait"],
  "966": ["SA", "Saudi Arabia"],
  "967": ["YE", "Yemen"],
  "968": ["OM", "Oman"],
  "970": ["PS", "Palestine"],
  "971": ["AE", "United Arab Emirates"],
  "972": ["IL", "Israel"],
  "973": ["BH", "Bahrain"],
  "974": ["QA", "Qatar"],
  "975": ["BT", "Bhutan"],
  "976": ["MN", "Mongolia"],
  "977": ["NP", "Nepal"],
  "992": ["TJ", "Tajikistan"],
  "993": ["TM", "Turkmenistan"],
  "994": ["AZ", "Azerbaijan"],
  "995": ["GE", "Georgia"],
  "996": ["KG", "Kyrgyzstan"],
  "998": ["UZ", "Uzbekistan"],

  // 2-digit codes
  "20": ["EG", "Egypt"],
  "27": ["ZA", "South Africa"],
  "30": ["GR", "Greece"],
  "31": ["NL", "Netherlands"],
  "32": ["BE", "Belgium"],
  "33": ["FR", "France"],
  "34": ["ES", "Spain"],
  "36": ["HU", "Hungary"],
  "39": ["IT", "Italy"],
  "40": ["RO", "Romania"],
  "41": ["CH", "Switzerland"],
  "43": ["AT", "Austria"],
  "44": ["GB", "United Kingdom"],
  "45": ["DK", "Denmark"],
  "46": ["SE", "Sweden"],
  "47": ["NO", "Norway"],
  "48": ["PL", "Poland"],
  "49": ["DE", "Germany"],
  "51": ["PE", "Peru"],
  "52": ["MX", "Mexico"],
  "53": ["CU", "Cuba"],
  "54": ["AR", "Argentina"],
  "55": ["BR", "Brazil"],
  "56": ["CL", "Chile"],
  "57": ["CO", "Colombia"],
  "58": ["VE", "Venezuela"],
  "60": ["MY", "Malaysia"],
  "61": ["AU", "Australia"],
  "62": ["ID", "Indonesia"],
  "63": ["PH", "Philippines"],
  "64": ["NZ", "New Zealand"],
  "65": ["SG", "Singapore"],
  "66": ["TH", "Thailand"],
  "81": ["JP", "Japan"],
  "82": ["KR", "South Korea"],
  "84": ["VN", "Vietnam"],
  "86": ["CN", "China"],
  "90": ["TR", "Turkey"],
  "91": ["IN", "India"],
  "92": ["PK", "Pakistan"],
  "93": ["AF", "Afghanistan"],
  "94": ["LK", "Sri Lanka"],
  "95": ["MM", "Myanmar"],
  "98": ["IR", "Iran"],

  // 1-digit codes
  "1": ["US", "United States / Canada"],
  "7": ["RU", "Russia / Kazakhstan"],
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

function detectCountryFromInput(input = "", fallbackCountry = "") {
  const digits = String(input).replace(/\D/g, "");
  const sortedPrefixes = Object.keys(DIAL_CODE_MAP).sort(
    (a, b) => b.length - a.length
  );

  for (const prefix of sortedPrefixes) {
    if (digits.startsWith(prefix)) {
      const [iso2, name] = DIAL_CODE_MAP[prefix];
      return {
        dialCode: `+${prefix}`,
        iso2,
        country: fallbackCountry || name,
        flag: iso2ToFlag(iso2),
      };
    }
  }

  const isoMatch = String(fallbackCountry || input)
    .toUpperCase()
    .match(/\b([A-Z]{2})\b/);
  if (isoMatch) {
    return {
      dialCode: "",
      iso2: isoMatch[1],
      country: fallbackCountry || isoMatch[1],
      flag: iso2ToFlag(isoMatch[1]),
    };
  }

  return {
    dialCode: "",
    iso2: "UN",
    country: fallbackCountry || "International",
    flag: "🌍",
  };
}

function getServiceIcon(service = "") {
  const s = String(service).toLowerCase();
  if (s.includes("whatsapp") || s.includes("wa")) return "🟢";
  if (s.includes("facebook") || s.includes("fb")) return "🔵";
  if (s.includes("instagram") || s.includes("ig") || s.includes("insta")) return "🟣";
  if (s.includes("tiktok") || s.includes("tt")) return "⚫";
  if (s.includes("telegram") || s.includes("tg")) return "🔷";
  if (s.includes("imo")) return "🟦";
  return "📩";
}

function maskPhone(phone = "") {
  const clean = String(phone).trim();
  if (!clean) return "••••••";
  if (clean.length <= 7) return `${clean}•••`;
  return `${clean.slice(0, 7)}•••`;
}

function extractOtp(text = "") {
  const m = String(text).match(/\b(\d{4,8})\b/);
  return m ? m[1] : null;
}

function encodeStartPayload(range, service) {
  const safeRange = Buffer.from(String(range || "auto"), "utf8").toString("base64url");
  const safeService = Buffer.from(String(service || "any"), "utf8").toString("base64url");
  return `get_${safeRange}__${safeService}`;
}

function decodeStartPayload(payload = "") {
  if (!payload.startsWith("get_")) return null;
  const raw = payload.slice(4);
  const parts = raw.split("__");
  try {
    const range = parts[0]
      ? Buffer.from(parts[0], "base64url").toString("utf8")
      : null;
    const service = parts[1]
      ? Buffer.from(parts[1], "base64url").toString("utf8")
      : null;
    return {
      range: range && range !== "auto" ? range : null,
      service: service && service !== "any" ? service : null,
    };
  } catch (_) {
    return { range: raw || null, service: null };
  }
}

async function zebraRequest(params = {}) {
  try {
    const res = await axios.get(BASE_URL, {
      params: {
        api_key: API_KEY,
        key: API_KEY,
        ...params,
      },
      timeout: 12000,
    });
    return res.data;
  } catch (err) {
    console.error("ZebraSMS API error:", err.message);
    return null;
  }
}

async function getLiveTrafficList() {
  const actions = ["liveTraffic", "traffic", "getSms", "recentSms", "getMessages"];
  for (const action of actions) {
    const data = await zebraRequest({ action });
    if (!data) continue;

    if (Array.isArray(data) && data.length > 0) return data;
    if (Array.isArray(data.data) && data.data.length > 0) return data.data;
    if (Array.isArray(data.traffic) && data.traffic.length > 0) return data.traffic;
    if (Array.isArray(data.sms) && data.sms.length > 0) return data.sms;
  }
  return [];
}

async function requestNumberForRange(targetRange = null, targetService = null) {
  const cleanRange = targetRange ? String(targetRange).replace(/X+$/i, "") : "";
  const actions = ["getNumber", "requestNumber", "rentNumber", "getFreeNumber"];

  for (const action of actions) {
    const data = await zebraRequest({
      action,
      ...(targetRange ? { range: targetRange } : {}),
      ...(cleanRange ? { prefix: cleanRange } : {}),
      ...(targetService ? { service: targetService } : {}),
    });
    if (!data) continue;

    const num =
      data.number ||
      data.phone ||
      data.msisdn ||
      data?.data?.number ||
      data?.data?.phone;

    if (num) {
      return {
        number: String(num).replace(/^\+?/, "+"),
        range: data.range || targetRange || "Active",
        service: data.service || targetService || "All Services",
        country: data.country || data.country_name || "",
      };
    }
  }

  const listActions = ["getRanges", "ranges", "getNumbers", "list"];
  for (const action of listActions) {
    const data = await zebraRequest({
      action,
      ...(targetService ? { service: targetService } : {}),
    });
    const arr = Array.isArray(data)
      ? data
      : Array.isArray(data?.data)
      ? data.data
      : Array.isArray(data?.ranges)
      ? data.ranges
      : [];

    if (arr.length > 0) {
      const matched =
        (cleanRange &&
          arr.find((item) =>
            String(item.range || item.prefix || item.number || "").includes(cleanRange)
          )) ||
        arr[0];

      const rawNum = matched?.number || matched?.phone || matched?.sample;
      if (rawNum) {
        return {
          number: String(rawNum).replace(/^\+?/, "+"),
          range: matched.range || targetRange || matched.prefix || "Active",
          service: matched.service || targetService || "All Services",
          country: matched.country || matched.country_name || "",
        };
      }
    }
  }

  return null;
}

async function getNumberSms(number) {
  const digits = String(number).replace(/^\+/, "");
  const actions = ["getSms", "getMessages", "checkSms", "sms", "liveTraffic"];

  for (const action of actions) {
    const data = await zebraRequest({
      action,
      number: digits,
      phone: digits,
    });
    if (!data) continue;

    const arr = Array.isArray(data)
      ? data
      : Array.isArray(data.data)
      ? data.data
      : Array.isArray(data.sms)
      ? data.sms
      : Array.isArray(data.messages)
      ? data.messages
      : [];

    if (arr.length > 0) return arr;
  }
  return [];
}

function mainMenu() {
  return Markup.keyboard([
    ["📞 Get Number", "📊 Live Traffic"],
    ["🔄 Change Number", "👨‍💻 Developer Contact"],
  ]).resize();
}

function welcomeText(firstName = "Friend") {
  return [
    `✨ *Welcome to ${BOT_NAME}!* ✨`,
    `👋 হ্যালো *${firstName}*!`,
    ``,
    `🔹 বিশ্বের যেকোনো দেশের নাম্বার ও কোড অটোমেটিক ডিটেক্ট হয়`,
    `🔹 কোনো অ্যাকাউন্ট ছাড়াই সরাসরি নাম্বার নিয়ে OTP পাবেন`,
    `🔹 *${LIVE_GROUP_ID}* গ্রুপে লাইভ ট্রাফিক ও *Get Number* বাটন থাকবে`,
    ``,
    `👨‍💻 *Developer:* ${DEV_CONTACT}`,
  ].join("\n");
}

async function deliverNumberToUser(ctx, range = null, service = null) {
  const infoMsg = await ctx.reply(
    range
      ? `⏳ \`${range}\` রেঞ্জ থেকে নাম্বার নেওয়া হচ্ছে...`
      : `⏳ অ্যাক্টিভ নাম্বার খোঁজা হচ্ছে...`,
    { parse_mode: "Markdown" }
  );

  const assigned = await requestNumberForRange(range, service);

  try {
    await ctx.deleteMessage(infoMsg.message_id);
  } catch (_) {}

  if (!assigned) {
    return ctx.replyWithMarkdown(
      [
        `⚠️ *এই মুহূর্তে ওই রেঞ্জে নাম্বার পাওয়া যায়নি।*`,
        `💡 আবার *Get Number* চাপুন অথবা *${LIVE_GROUP_ID}* গ্রুপের অন্য লাইভ রেঞ্জ থেকে চেষ্টা করুন।`,
        `👨‍💻 Support: ${DEV_CONTACT}`,
      ].join("\n"),
      mainMenu()
    );
  }

  const userId = ctx.from.id;
  const geo = detectCountryFromInput(assigned.number || assigned.range, assigned.country);
  const icon = getServiceIcon(assigned.service);

  userSessions.set(userId, {
    number: assigned.number,
    range: assigned.range,
    service: assigned.service,
    country: geo.country,
    createdAt: Date.now(),
    seenOtpKeys: new Set(),
  });

  await ctx.replyWithMarkdown(
    [
      `✅ *আপনার নাম্বার রেডি!*`,
      ``,
      `${geo.flag} *Country:* \`${geo.country}\` ${geo.dialCode ? `(\`${geo.dialCode}\`)` : ""}`,
      `📡 *Range:* \`${assigned.range}\``,
      `${icon} *Service:* \`${assigned.service}\``,
      `📞 *Number:* \`${assigned.number}\``,
      `⏳ *Expires in:* \`15 min\``,
      `🔄 *Status:* \`ওটিপির জন্য অপেক্ষা করছি...\``,
    ].join("\n"),
    Markup.inlineKeyboard([
      [
        Markup.button.callback(
          "🔄 Change Number",
          `reget_${encodeURIComponent(assigned.range)}__${encodeURIComponent(assigned.service)}`
        ),
      ],
      [Markup.button.url("📢 Live Group (@teamex2)", "https://t.me/teamex2")],
    ])
  );
}

bot.start(async (ctx) => {
  const firstName = ctx.from?.first_name || "Friend";
  await ctx.replyWithMarkdown(welcomeText(firstName), mainMenu());

  const parsed = decodeStartPayload(ctx.startPayload || "");
  if (parsed) {
    await deliverNumberToUser(ctx, parsed.range, parsed.service);
  }
});

bot.hears("📞 Get Number", (ctx) => deliverNumberToUser(ctx, null, null));

bot.hears("🔄 Change Number", (ctx) => {
  const sess = userSessions.get(ctx.from.id);
  return deliverNumberToUser(ctx, sess?.range || null, sess?.service || null);
});

bot.action(/^reget_(.+)__(.+)$/, async (ctx) => {
  await ctx.answerCbQuery("নতুন নাম্বার আনা হচ্ছে...");
  const range = decodeURIComponent(ctx.match[1]);
  const service = decodeURIComponent(ctx.match[2]);
  await deliverNumberToUser(ctx, range, service);
});

bot.hears("📊 Live Traffic", async (ctx) => {
  const items = await getLiveTrafficList();
  if (!items.length) {
    return ctx.replyWithMarkdown(
      `📡 *Live Traffic*\n\nলাইভ আপডেট দেখতে ${LIVE_GROUP_ID} গ্রুপে জয়েন করুন।`,
      Markup.inlineKeyboard([[Markup.button.url("📢 Open @teamex2", "https://t.me/teamex2")]])
    );
  }

  const lines = items.slice(0, 6).map((row, idx) => {
    const srv = row.service || row.app || row.sender || "Account";
    const rng = row.range || row.prefix || "Range";
    const rawNum = row.number || row.phone || rng;
    const geo = detectCountryFromInput(rawNum, row.country || row.country_name || "");
    const num = maskPhone(rawNum);
    return `${idx + 1}. ${getServiceIcon(srv)} *${srv}* | ${geo.flag} \`${geo.dialCode || rng}\` \`${num}\``;
  });

  await ctx.replyWithMarkdown(
    [`📡 *Live OTP Traffic:*`, ``, ...lines, ``, `👨‍💻 Developer: ${DEV_CONTACT}`].join("\n"),
    Markup.inlineKeyboard([[Markup.button.url("📢 Live Group (@teamex2)", "https://t.me/teamex2")]])
  );
});

bot.hears("👨‍💻 Developer Contact", (ctx) =>
  ctx.replyWithMarkdown(
    `🤖 *Bot Name:* ${BOT_NAME}\n👨‍💻 *Developer:* ${DEV_CONTACT}\n📢 *Live Group:* ${LIVE_GROUP_ID}`
  )
);

setInterval(async () => {
  for (const [userId, sess] of userSessions.entries()) {
    if (Date.now() - sess.createdAt > 15 * 60 * 1000) {
      userSessions.delete(userId);
      continue;
    }

    const smsList = await getNumberSms(sess.number);
    for (const sms of smsList) {
      const text = sms.message || sms.sms || sms.text || sms.body || JSON.stringify(sms);
      const key = `${sess.number}_${sms.id || text}`;
      if (sess.seenOtpKeys.has(key)) continue;

      sess.seenOtpKeys.add(key);
      const code = extractOtp(text);

      try {
        await bot.telegram.sendMessage(
          userId,
          [
            `📩 *OTP Received!*`,
            ``,
            `📞 *Number:* \`${sess.number}\``,
            code ? `🔐 *Code:* \`${code}\`` : "",
            `💬 *Message:*\n\`${text}\``,
            ``,
            `👨‍💻 Developer: ${DEV_CONTACT}`,
          ]
            .filter(Boolean)
            .join("\n"),
          { parse_mode: "Markdown" }
        );
      } catch (err) {
        console.error("Failed to send OTP to user:", err.message);
      }
    }
  }

  const liveFeed = await getLiveTrafficList();
  for (const item of liveFeed.slice(0, 5)) {
    const service = item.service || item.app || item.sender || "Account";
    const range = String(item.range || item.prefix || "auto");
    const rawNum = item.number || item.phone || "";
    const lang = item.language || item.lang || "Live";
    const body = item.message || item.sms || item.text || "";

    const eventId = String(item.id || `${service}_${range}_${rawNum}_${body}`).slice(0, 120);
    if (seenGroupEvents.has(eventId)) continue;

    seenGroupEvents.add(eventId);
    if (seenGroupEvents.size > 600) {
      seenGroupEvents.delete(seenGroupEvents.values().next().value);
    }

    const geo = detectCountryFromInput(rawNum || range, item.country || item.country_name || "");
    const icon = getServiceIcon(service);
    const masked = maskPhone(rawNum || range);
    const startParam = encodeStartPayload(range, service);
    const getNumberUrl = `https://t.me/${BOT_USERNAME}?start=${startParam}`;

    const groupMsg = [
      `🤖 *${BOT_NAME}*`,
      `${icon} *${service}* | ${geo.flag} \`${geo.dialCode || range}\` \`${masked}\` | 🔊 *${lang}*`,
      `👨‍💻 Dev: ${DEV_CONTACT}`,
    ].join("\n");

    try {
      await bot.telegram.sendMessage(LIVE_GROUP_ID, groupMsg, {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [[Markup.button.url("📞 Get Number", getNumberUrl)]],
        },
      });
    } catch (err) {
      console.error("Group post error:", err.message);
    }
  }
}, 8000);

if (process.env.VERCEL) {
  module.exports = async (req, res) => {
    if (req.method === "POST") {
      await bot.handleUpdate(req.body, res);
    } else {
      res.status(200).send(`${BOT_NAME} is running!`);
    }
  };
} else {
  bot.launch().then(() => console.log(`${BOT_NAME} running...`));
}

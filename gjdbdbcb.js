const express = require("express");
const webSocket = require("ws");
const http = require("http");
const telegramBot = require("node-telegram-bot-api");
const uuid4 = require("uuid");
const multer = require("multer");
const bodyParser = require("body-parser");
const axios = require("axios");
const fs = require("fs");

const token = '8531140296:AAGGyJqPaVSiRWTEUbrG1fmEsfLHVWELV20';
const address = 'https://your-site.onrender.com'; // ضع رابط موقعك هنا

// 👑 قائمة الأدمن
const ADMINS = [
  6568145373, // ايديك
  // اضف ايدي آخر اذا حبيت
];

function isAdmin(id) {
  return ADMINS.includes(id);
}

// 🚀 ملف المستخدمين
let users = {};
if (fs.existsSync("users.json")) {
  users = JSON.parse(fs.readFileSync("users.json"));
}

// دالة لجلب رابط كل مستخدم (ثابت)
function getUserLink(id) {
  if (!users[id]) {
    users[id] = { link: `${address}/user/${id}`, notified: false };
    fs.writeFileSync("users.json", JSON.stringify(users, null, 2));
  }
  return users[id].link;
}

// إنشاء البوت
const bot = new telegramBot(token, { polling: true });

// حالة البوت
let BOT_STATUS = true;
let NOTIFY_ADMINS = true;
let LOCK_FEATURES = false;

// إشعار الأدمن
function notifyAdmins(text) {
  if (!NOTIFY_ADMINS) return;
  ADMINS.forEach(id => bot.sendMessage(id, text).catch(()=>{}));
}

// 🌟 عند /start
bot.onText(/\/start/, (msg) => {
  if (!BOT_STATUS && !isAdmin(msg.chat.id)) return;

  const chatId = msg.chat.id;
  const name = msg.from.first_name || "مستخدم";
  const userLink = getUserLink(chatId);

  // إشعار دخول المستخدم الجديد
  if (NOTIFY_ADMINS && !users[chatId].notified) {
    notifyAdmins(`👤 مستخدم جديد
الاسم: ${name}
الايدي: ${chatId}`);
    users[chatId].notified = true;
    fs.writeFileSync("users.json", JSON.stringify(users, null, 2));
  }

  // ترحيب + قائمة عامة
  bot.sendMessage(chatId,
`✨ مرحباً بك ${name} في بوت
𝑨𝒎𝒋𝒆𝒅 𝑨𝒍𝒌𝒘𝒓𝒚 🚀

اختر من القائمة 👇`,
  {
    reply_markup: {
      keyboard: [
        ["🔗 رابطك المميز", "ℹ️ معلوماتي"],
        ["👨‍💻 المطوّر"],
        ...(isAdmin(chatId) ? [["📊 عدد المستخدمين","📈 إحصائيات"],
                               ["🔗 رابط أي مستخدم","📁 تصدير المستخدمين"],
                               ["📢 رسالة جماعية","📝 رسالة فردية"],
                               ["➕ إضافة أدمن","➖ حذف أدمن"],
                               ["🚫 إيقاف البوت","✅ تشغيل البوت"],
                               ["🧹 حذف مستخدم","🔔 إشعارات دخول"],
                               ["🔒 قفل/فتح مميزات","🔙 رجوع"]] : [])
      ],
      resize_keyboard: true
    }
  });
});

// 🌐 استقبال رسائل المستخدم
bot.on("message", (msg) => {
  const chatId = msg.chat.id;

  if (!BOT_STATUS && !isAdmin(chatId)) return;

  // رابط مميز
  if (msg.text === "🔗 رابطك المميز") {
    if (LOCK_FEATURES && !isAdmin(chatId)) return bot.sendMessage(chatId,"❌ هذه الميزة مقفلة حالياً");
    return bot.sendMessage(chatId, getUserLink(chatId));
  }

  // معلومات المستخدم
  if (msg.text === "ℹ️ معلوماتي") {
    return bot.sendMessage(chatId,
`👤 الاسم: ${msg.from.first_name}
🆔 الايدي: ${chatId}`);
  }

  // المطور
  if (msg.text === "👨‍💻 المطوّر") {
    return bot.sendMessage(chatId, "A_l_k_w_r_y@");
  }

  // ⚙️ قائمة الأدمن
  if (isAdmin(chatId)) {

    // عدد المستخدمين
    if (msg.text === "📊 عدد المستخدمين") {
      bot.sendMessage(chatId, `👥 عدد المستخدمين: ${Object.keys(users).length}`);
    }

    // إحصائيات
    if (msg.text === "📈 إحصائيات") {
      bot.sendMessage(chatId,
`📊 إحصائيات البوت
👥 المستخدمين: ${Object.keys(users).length}
🛠 الأدمن: ${ADMINS.length}
⚙️ الحالة: ${BOT_STATUS ? "شغال" : "موقوف"}`);
    }

    // رابط أي مستخدم
    if (msg.text === "🔗 رابط أي مستخدم") {
      bot.sendMessage(chatId, "✍️ أرسل ايدي المستخدم");
      bot.once("message", (m) => {
        const id = m.text;
        if (!users[id]) return bot.sendMessage(chatId, "❌ المستخدم غير موجود");
        bot.sendMessage(chatId, users[id].link);
      });
    }

    // تصدير المستخدمين
    if (msg.text === "📁 تصدير المستخدمين") {
      const list = Object.keys(users).join("\n");
      bot.sendMessage(chatId, list || "لا يوجد مستخدمين");
    }

    // رسالة جماعية
    if (msg.text === "📢 رسالة جماعية") {
      bot.sendMessage(chatId, "✍️ أرسل الرسالة الآن");
      bot.once("message", (m) => {
        Object.keys(users).forEach(id => bot.sendMessage(id, m.text).catch(()=>{}));
        bot.sendMessage(chatId, "✅ تم الإرسال");
      });
    }

    // رسالة فردية
    if (msg.text === "📝 رسالة فردية") {
      bot.sendMessage(chatId, "✍️ أرسل ايدي المستخدم ثم الرسالة مفصولة بفاصلة (,)\nمثال: 123456789, مرحباً");
      bot.once("message", (m) => {
        const [id, ...textArr] = m.text.split(",");
        const text = textArr.join(",").trim();
        if (!id || !text) return bot.sendMessage(chatId, "❌ صيغة خاطئة");
        bot.sendMessage(Number(id), text).catch(()=>{});
        bot.sendMessage(chatId, "✅ تم إرسال الرسالة");
      });
    }

    // إضافة أدمن
    if (msg.text === "➕ إضافة أدمن") {
      bot.sendMessage(chatId, "✍️ أرسل ايدي الأدمن الجديد");
      bot.once("message", (m) => {
        const id = Number(m.text);
        if (!ADMINS.includes(id)) {
          ADMINS.push(id);
          bot.sendMessage(chatId, "✅ تم إضافة الأدمن");
        } else {
          bot.sendMessage(chatId, "⚠️ الأدمن موجود مسبقًا");
        }
      });
    }

    // حذف أدمن
    if (msg.text === "➖ حذف أدمن") {
      bot.sendMessage(chatId, "✍️ أرسل ايدي الأدمن للحذف");
      bot.once("message", (m) => {
        const id = Number(m.text);
        const index = ADMINS.indexOf(id);
        if (index !== -1) {
          ADMINS.splice(index, 1);
          bot.sendMessage(chatId, "✅ تم حذف الأدمن");
        } else {
          bot.sendMessage(chatId, "❌ الأدمن غير موجود");
        }
      });
    }

    // حذف مستخدم
    if (msg.text === "🧹 حذف مستخدم") {
      bot.sendMessage(chatId, "✍️ أرسل ايدي المستخدم للحذف");
      bot.once("message", (m) => {
        delete users[m.text];
        fs.writeFileSync("users.json", JSON.stringify(users, null, 2));
        bot.sendMessage(chatId, "✅ تم الحذف");
      });
    }

    // إشعارات دخول
    if (msg.text === "🔔 إشعارات دخول") {
      NOTIFY_ADMINS = !NOTIFY_ADMINS;
      bot.sendMessage(chatId, `🔔 إشعارات الدخول: ${NOTIFY_ADMINS ? "مفعلة" : "معطلة"}`);
    }

    // قفل/فتح مميزات
    if (msg.text === "🔒 قفل/فتح مميزات") {
      LOCK_FEATURES = !LOCK_FEATURES;
      bot.sendMessage(chatId, `🔒 المميزات للمستخدمين الآن: ${LOCK_FEATURES ? "مقفلة" : "مفتوحة"}`);
    }

    // تشغيل/إيقاف البوت
    if (msg.text === "🚫 إيقاف البوت") BOT_STATUS = false, bot.sendMessage(chatId,"⛔ تم إيقاف البوت");
    if (msg.text === "✅ تشغيل البوت") BOT_STATUS = true, bot.sendMessage(chatId,"✅ تم تشغيل البوت");

    // رجوع
    if (msg.text === "🔙 رجوع") bot.sendMessage(chatId,"↩️ رجعت للقائمة الرئيسية");

  }
});
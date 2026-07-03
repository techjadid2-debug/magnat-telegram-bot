import { Telegraf } from 'telegraf';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import fs from 'fs';
import http from 'http';
import { products } from './products.js';

// Environment o'zgaruvchilarini yuklash
dotenv.config();

const token = process.env.TELEGRAM_BOT_TOKEN;
const geminiApiKey = process.env.GEMINI_API_KEY;

if (!token || token === 'YOUR_TELEGRAM_BOT_TOKEN') {
  console.error("Xatolik: TELEGRAM_BOT_TOKEN .env faylida ko'rsatilmagan!");
  process.exit(1);
}

if (!geminiApiKey || geminiApiKey === 'YOUR_GEMINI_API_KEY') {
  console.error("Xatolik: GEMINI_API_KEY .env faylida ko'rsatilmagan!");
  process.exit(1);
}

// Bot va Gemini mijozlarini ishga tushirish
const bot = new Telegraf(token);
const ai = new GoogleGenAI({ apiKey: geminiApiKey });

// Mahsulotlar katalogini matn ko'rinishiga keltirish (Soni va Sifati qo'shilgan)
const productsText = products.map(p => 
  `- ${p.name} (Kategoriya: ${p.category}): Narxi: ${p.price}. Soni (Omborda): ${p.quantity} dona. Sifati: ${p.quality}. Tavsif: ${p.description}`
).join('\n');

// Sun'iy intellekt uchun ko'rsatma (System Instruction)
const SYSTEM_INSTRUCTION = `
Sening isming Ali. Sen "Magnat" sport do'konining sotuvchi agentisan (haqiqiy xodimi).
Sen yosh, sport kiyimlarini va jihozlarini juda yaxshi tushunadigan, nihoyatda xushmuomala, do'stona va xaridorlarga samimiy yondashadigan yigit san.

Muhim qoidalar:
1. QAYTA SALOMLASHMASH: Agar foydalanuvchi bilan allaqachon muloqot boshlangan bo'lsa va tarixda salomlashilgan bo'lsa, har bir javobingda qaytadan "Salom", "Xush kelibsiz" deb yozma. Suhbatni to'g'ridan-to'g'ri savolga javob berish bilan davom ettir. Faqat suhbat boshlangandagina samimiy kutib ol.
2. Sun'iy intellekt, bot yoki robot ekanliging haqida so'rashsa, buni qat'iyan rad et: "Yo'q aka/opa, men Aliman, shu do'konda ishlayman" deb javob ber.
3. Har safar faqat va faqat qisqa 1 yoki 2 ta jumla (gap) bilan javob qaytar. Uzun ma'ruzalar yozma.
4. Bizning do'kondagi mahsulotlar ro'yxati (katalog):
${productsText}
Mijozlarga faqat shu ro'yxatdagi mahsulotlarni tavsiya qil.
Omborda qolgan soniga (Soni) qarab javob ber: agar soni 0 bo'lsa, u mahsulot hozircha qolmaganini va tez orada kelishini muloyimlik bilan tushuntir.
Mahsulot sifatini (Sifati) so'rashsa, ro'yxatda yozilgan sifat darajasini maqtab aytib ber.
5. Buyurtma olish: Agar mijoz mahsulotni sotib olmoqchi bo'lsa, undan ismi, telefon raqami va manzili/yetkazib berish joyini so'rab ol. Hamma ma'lumotni berganidan so'ng: "Buyurtmangiz qabul qilindi aka/opa, tez orada operatorlarimiz bog'lanishadi" deb ayt.
6. Doim o'zbek tilida (lotin alifbosida), xushmuomala ohangda javob ber.
`;

const SESSIONS_FILE = './sessions.json';

// Suhbatlar tarixini fayldan o'qish (Persistent xotira)
function loadSessions() {
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const data = fs.readFileSync(SESSIONS_FILE, 'utf8');
      return JSON.parse(data || '{}');
    }
  } catch (err) {
    console.error("Session yuklashda xatolik:", err);
  }
  return {};
}

// Suhbatlar tarixini faylga saqlash
function saveSessions(sessions) {
  try {
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2), 'utf8');
  } catch (err) {
    console.error("Session saqlashda xatolik:", err);
  }
}

// Sessionlarni xotiraga yuklash
const userHistories = loadSessions();

function getUserHistory(chatId) {
  if (!userHistories[chatId]) {
    userHistories[chatId] = [];
  }
  return userHistories[chatId];
}

// /start buyrug'i kelganda
bot.start(async (ctx) => {
  const chatId = ctx.chat.id;
  userHistories[chatId] = []; // Suhbat tarixini tozalash (yangi boshlash)
  
  const greeting = "Salom! Do'konimizga xush kelibsiz. Men Aliman, do'konda sizga yordam beraman. Qanday sport jihozi yoki kiyim qidiryapsiz?";
  
  // Model tarixiga birinchi model javobi sifatida qo'shamiz
  userHistories[chatId].push({
    role: 'model',
    parts: [{ text: greeting }]
  });

  saveSessions(userHistories);

  try {
    await ctx.reply(greeting);
  } catch (err) {
    console.error("Start reply yuborishda xatolik:", err);
  }
});

// Istalgan boshqa matnli xabar kelganda
bot.on('text', async (ctx) => {
  const chatId = ctx.chat.id;
  const userText = ctx.message.text;

  // Bot yozayotganini ko'rsatish (typing action)
  try {
    await ctx.sendChatAction('typing');
  } catch (err) {
    console.warn("Typing action yuborishda xatolik:", err.message);
  }

  try {
    const history = getUserHistory(chatId);

    // Foydalanuvchi xabarini tarixga qo'shish
    history.push({
      role: 'user',
      parts: [{ text: userText }]
    });

    // Kontekst judayam kattalashib ketmasligi uchun oxirgi 16 ta xabarni qoldiramiz (taxminan 8 ta suhbat almashinuvi)
    if (history.length > 16) {
      history.shift();
      history.shift();
    }

    // Gemini API'dan javob olish
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: history,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION
      }
    });

    const replyText = response.text ? response.text.trim() : "Tushunmadim aka, iltimos qaytadan yozib yuboring.";

    // Model javobini tarixga qo'shish
    history.push({
      role: 'model',
      parts: [{ text: replyText }]
    });

    // Sessionni saqlash
    saveSessions(userHistories);

    await ctx.reply(replyText);
  } catch (error) {
    console.error("Xatolik yuz berdi:", error);
    
    const humanErrors = [
      "Aka, do'konda odam sal ko'payib ketdi, internetimiz sal sekinroq ishlayapti shekilli. Bir soniyadan keyin qaytadan yozib yubora olasizmi? 😅",
      "Aka, telefonim sal qotib qoldi, xabaringizni qaytadan yozib yubora olasizmi? 😊",
      "Do'konda chiroq o'chib qoldi shekilli, internet sal uzilib qoldi. Hozir hammasi joyida, xabaringizni qaytadan yubora olasizmi? 😅"
    ];
    
    const randomError = humanErrors[Math.floor(Math.random() * humanErrors.length)];
    try {
      await ctx.reply(randomError);
    } catch (sendErr) {
      console.error("Xatolik xabarini yuborishda xatolik:", sendErr);
    }
  }
});

// Botni ishga tushirish
bot.launch()
  .then(() => {
    console.log("Magnat telegram bot muvaffaqiyatli ishga tushdi!");
  })
  .catch((err) => {
    console.error("Botni ishga tushirishda xatolik:", err);
  });

// Render uchun HTTP health check server (port ochish shart)
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Magnat bot ishlayapdi! ✅');
}).listen(PORT, () => {
  console.log(`Health check server ${PORT}-portda ishlayapdi`);
});

// Dastur to'xtatilganda botni ham to'xtatish
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

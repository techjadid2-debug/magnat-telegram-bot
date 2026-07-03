# 🤖 Magnat Telegram Bot

"Magnat" sport do'koni uchun sun'iy intellekt (AI) asosida ishlaydigan savdo agenti bot. Bot xaridorlar bilan tabiiy tilda muloqot qiladi, mahsulotlar sifatini maqtaydi, ombordagi qoldiq soniga qarab ma'lumot beradi va buyurtmalarni qabul qiladi.

## 🚀 Texnologiyalar
- **Node.js** (v20+ tavsiya etiladi)
- **Telegraf.js** (Telegram Bot API framework)
- **@google/genai** (Google Gemini AI API)
- **Docker** (Konteynerizatsiya uchun)

---

## 🛠 Sozlash (Configuration)

Loyiha ishlashi uchun `.env` faylini yaratishingiz va quyidagi muhit o'zgaruvchilarini (Environment Variables) sozlashiz kerak:

1. Loyihaning asosiy papkasida `.env` faylini yarating (yoki `.env.example` faylini nusxalang):
   ```bash
   cp .env.example .env
   ```
2. `.env` faylini tahrirlang va quyidagi qiymatlarni kiriting:
   ```env
   TELEGRAM_BOT_TOKEN=Sizning_Telegram_Bot_Tokeningiz
   GEMINI_API_KEY=Sizning_Gemini_API_Kalitingiz
   ```

---

## 💻 Mahalliy ishga tushirish (Local Run)

1. Kerakli kutubxonalarni o'rnating:
   ```bash
   npm install
   ```
2. Loyihani ishga tushiring:
   ```bash
   npm start
   ```

---

## 📦 Docker orqali Deploy qilish (Tavsiya etiladi)

Docker yordamida botni istalgan serverda barqaror va xavfsiz ishga tushirish mumkin.

### 1. Docker Imageni yaratish (Build)
```bash
docker build -t magnat-bot .
```

### 2. Docker Konteynerini ishga tushirish (Run)
Botni fonda (detached mode) va avtomatik qayta ishga tushish (restart policy) sozlamalari bilan ishga tushiramiz:
```bash
docker run -d \
  --name magnat-sport-bot \
  --restart always \
  --env-file .env \
  -v $(pwd)/sessions.json:/usr/src/app/sessions.json \
  magnat-bot
```
> **Eslatma:** `-v $(pwd)/sessions.json:/usr/src/app/sessions.json` buyrug'i foydalanuvchilarning suhbatlar tarixi (sessions) o'chib ketmasligi uchun uni server diskida saqlab qoladi (Volume mapping).

---

## 🔄 PM2 yordamida VPS serverga Deploy qilish

Agar serveringizda Docker bo'lmasa, Node.js uchun eng ommabop process manager bo'lmish **PM2** dan foydalanishingiz mumkin.

1. Tizimda PM2 o'rnatilganligini tekshiring (yoki o'rnating):
   ```bash
   npm install pm2 -g
   ```
2. Botni PM2 orqali fonda ishga tushiring:
   ```bash
   pm2 start bot.js --name "magnat-bot"
   ```
3. Server o'chib yonganda bot avtomatik yoqilishi uchun:
   ```bash
   pm2 startup
   pm2 save
   ```
4. Bot holatini ko'rish va loglarni tekshirish:
   ```bash
   pm2 status
   pm2 log magnat-bot
   ```

---

## ⚠️ Muhim eslatmalar (Disclaimer)
- **Suhbatlar tarixi:** Hozirgi versiyada suhbatlar tarixi oddiy `sessions.json` faylida saqlanadi. Agar bot judayam ko'p foydalanuvchilar bilan ishlashni boshlasa, xotira yoki tezlik muammolarini oldini olish uchun Redis yoki MongoDB ma'lumotlar bazasiga o'tish tavsiya etiladi.

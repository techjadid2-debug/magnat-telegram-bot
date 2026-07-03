# 1. Base image tanlash (Node.js LTS, yengil vaznli alpine versiyasi)
FROM node:20-alpine

# 2. Ishchi katalogni belgilash
WORKDIR /usr/src/app

# 3. Faqat package.json va package-lock.json fayllarini nusxalash (keshlash uchun)
COPY package*.json ./

# 4. Faqat kerakli (production) dependencylarni o'rnatish
RUN npm ci --omit=dev

# 5. Loyihaning qolgan barcha kodlarini nusxalash
COPY . .

# 6. Botni ishga tushirish buyrug'i
CMD [ "npm", "start" ]

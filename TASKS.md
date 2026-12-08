# Vazifalar: sahifalar (2-bosqich)

Guruh: nf-82. Berilgan sana: 2026-12-08.

Har biringiz bitta sahifani to'liq qilasiz: backend'da API (model, controller, route) va front'da sahifa.
Backend kodi `instagram-clone-backend` repo'sida, front kodi shu repo'da yoziladi.

## Kim nima qiladi

| O'quvchi | Sahifa | Front fayli | Backend |
|---|---|---|---|
| Abdujamil | Home (lenta + story) | `src/pages/Home.jsx` | `storyModel`, `storyController`, `storyRoutes` + lenta va like |
| Javlon | Chat + Notifications | `src/pages/Chat.jsx`, `src/pages/Notifications.jsx` | `messageModel`, `notificationModel` va ularning controller/route'lari |
| Mirolim | Reels | `src/pages/Reels.jsx` | `reelModel`, `reelController`, `reelRoutes` |
| Umarali | Search | `src/pages/Search.jsx` | `userController` ga `searchUsers` |
| Siddiq | Profile | `src/pages/Profile.jsx` | `postModel`, `postController`, `postRoutes` + follow |

## Hammaga umumiy talablar

1. **Baza.** `.env` dagi `MONGO_URI` da baza nomi `nf82-instagram` bo'lishi shart: `...mongodb.net/nf82-instagram?appName=Cluster0`. Baza nomi yozilmasa, ma'lumotlaringiz boshqa guruhning bazasiga tushadi.
2. Har bir yangi narsa uchun alohida fayl: `src/models/<nom>Model.js`, `src/controllers/<nom>Controller.js`, `src/routes/<nom>Routes.js`. Route `src/index.js` da `app.use(...)` bilan ulanadi.
3. Hamma yangi route'lar token so'raydi: `authMiddleware` main'da bor (`src/middleware/authMiddleware.js`), o'zingiz yangisini yozmang. Kirgan user `req.user` dan olinadi.
4. Model'dagi boshqa userga havola: `{ type: mongoose.Schema.Types.ObjectId, ref: "instaUsers" }`. Javobda userni chiqarish uchun `.populate("user", "username fullName avatar")`.
5. Rasm va video hozircha **URL matn** sifatida saqlanadi (fayl yuklash yo'q). Sinov uchun internetdagi istalgan rasm yoki mp4 havolasidan foydalaning.
6. Javobda parol hech qachon qaytmaydi. Topilmasa `404`, noto'g'ri id `400`, butun kod `try/catch` ichida. Xabarlar o'zbek tilida.
7. Front'da so'rov `Home.jsx` dagi `getUsers` kabi yoziladi: `fetch(\`${API_URL}/...\`)`, sarlavhada `Authorization: Bearer ${token}`, `401` bo'lsa `logout()`. Yuklanish (skeleton), xato va bo'sh holat albatta ko'rsatiladi.
8. Dizayn mavjud sahifalardagidek: Tailwind + daisyUI, `react-icons/pi`, `Avatar` komponenti.

## Har bir vazifa bo'yicha

### Siddiq: Profile

Post modeli sizda. Abdujamil lentasi shu modelga tayanadi, shuning uchun `postModel` ni birinchi bo'lib tayyorlab, PR qiling.

Backend:
- `postModel`: `user` (ref), `image` (URL), `caption`, `likes` (userlar id massivi), timestamps.
- `POST /posts`: yangi post (`image` majburiy, bo'lmasa `400`).
- `GET /posts/user/:userId`: shu userning postlari, yangisi birinchi.
- `DELETE /posts/:id`: faqat o'z postini o'chira oladi, boshqasiniki bo'lsa `403`.
- Follow: `userModel` ga `followers` va `following` (userlar id massivi) qo'shing. `POST /users/:id/follow` bosilganda kuzatadi, qayta bosilganda kuzatishni bekor qiladi. O'zini kuzatib bo'lmaydi (`400`).
- `GET /users/profile/:username`: user + postlar soni + kuzatuvchilar soni + kuzatilayotganlar soni.

Front:
- `/profile` (o'zim) va `/profile/:username` (boshqa user). Route'ni `App.jsx` ga qo'shing.
- Soni (post, kuzatuvchi, kuzatilmoqda) API'dan, postlar 3 ustunli to'r.
- O'z profilida "Post joylash" oynasi (rasm URL + caption), boshqa user profilida "Kuzatish"/"Kuzatilmoqda" tugmasi.

### Abdujamil: Home

Backend:
- Story: modelingiz bor (`Abdujamil` branch'i). `POST /stories` (rasm URL), `GET /stories`: oxirgi 24 soatdagi storylar, user bo'yicha guruhlab.
- `GET /posts/feed`: barcha postlar, yangisi birinchi, user ma'lumoti bilan. Siddiqning `postModel` idan foydalaning, uni nusxalamang.
- `POST /posts/:id/like`: like bosiladi, qayta bosilsa olib tashlanadi. Javobda yangi `likes` soni.

Front:
- Tepada story qatori (aylana avatarlar), bosilganda story to'liq ekranda ochiladi.
- Pastda lenta: post kartasi (user, rasm, caption, like soni, like tugmasi).
- O'ng tomondagi "Odamlar" ro'yxati qolsin.

### Javlon: Chat + Notifications

Backend:
- `messageModel`: `from`, `to` (ref), `text`, `read` (boolean), timestamps.
- `GET /messages`: men yozishgan userlar ro'yxati va har biri bilan oxirgi xabar.
- `GET /messages/:userId`: shu user bilan butun yozishma, eskisi birinchi.
- `POST /messages/:userId`: xabar yuborish (`text` bo'sh bo'lsa `400`).
- `notificationModel`: `user` (kimga), `from` (kimdan), `type` (`like`, `follow`, `message`), `read`, timestamps.
- `createNotification(user, from, type)` yordamchi funksiyasi: boshqalar ham chaqira oladigan qilib alohida faylda eksport qiling. Xabar yuborilganda o'zingiz chaqiring.
- `GET /notifications` (yangisi birinchi), `PATCH /notifications/read`: hammasini o'qilgan qilish.

Front:
- Chat: chapda suhbatlar ro'yxati, o'ngda tanlangan yozishma va xabar yozish maydoni. Xabarlarni yangilash uchun har 3 soniyada qayta so'rov (polling) yetarli.
- Notifications: ro'yxat ("@ali sizni kuzatdi", "@vali postingizni yoqtirdi"), o'qilmaganlar ajralib turadi, sahifa ochilganda hammasi o'qilgan bo'ladi.

### Mirolim: Reels

Backend:
- `reelModel`: `user` (ref), `video` (mp4 URL), `caption`, `likes`, timestamps.
- `POST /reels` (`video` majburiy), `GET /reels` (yangisi birinchi), `POST /reels/:id/like` (bosish/qaytarish), `DELETE /reels/:id` (faqat o'zinikini, boshqasiniki `403`).

Front:
- Videolar vertikal, bittadan to'liq ekranda, pastga aylantirib keyingisiga o'tiladi.
- Ekranda ko'rinib turgan video o'zi ijro bo'ladi, qolganlari to'xtaydi (`IntersectionObserver`).
- O'ng tomonda like tugmasi va soni, pastda user va caption. "Reel joylash" oynasi (video URL + caption).

### Umarali: Search

Backend:
- `GET /users/search?q=...`: `username` yoki `fullName` bo'yicha qidiradi, katta-kichik harf farqi yo'q (`$regex` + `$options: "i"`). Ko'pi bilan 20 ta natija.
- `q` bo'sh bo'lsa `200` va bo'sh massiv. O'zini natijada ko'rsatmaydi. Parol qaytmaydi.
- Diqqat: bu route `userRoutes.js` da `/:id` li route'lardan **oldin** yozilishi kerak, aks holda Express `search` so'zini id deb o'qiydi.

Front:
- Qidiruv maydoni, yozish to'xtagach 400 ms kutib so'rov yuboriladi (debounce), har harfda emas.
- Natija: avatar, username, fullName. Bosilganda `/profile/:username` ga o'tadi (Siddiqning sahifasi).
- Oxirgi qidiruvlar `localStorage` da saqlanadi va maydon bo'sh bo'lganda ko'rinadi, "Tozalash" tugmasi bilan.

## Bir-biringizga bog'liq joylar

- Siddiqning `postModel` i Abdujamilga kerak: Siddiq uni birinchi qilib PR qiladi.
- Javlonning `createNotification` funksiyasini like (Abdujamil, Mirolim) va follow (Siddiq) bosilganda chaqirasiz. Javlonniki main'ga qo'shilgandan keyin ulaysiz.
- Umaralining qidiruvi Siddiqning `/profile/:username` sahifasiga olib boradi.

## Git bilan ishlash

1. Ishni boshlashdan oldin ikkala repo'da `git pull`.
2. Har bir repo'da o'z branch'ingiz: `<ism>-<sahifa>`, masalan `mirolim-reels`.
3. Faqat o'z fayllaringizni o'zgartiring. Umumiy fayllarda (`src/index.js`, `App.jsx`, `userModel.js`, `userRoutes.js`) faqat o'zingizga kerakli qatorlarni qo'shing.
4. Commit nomi nima qilinganini aytsin (`ASD` emas): `feat(reels): add reel model and routes`.
5. Tayyor bo'lgach push qiling va Pull Request oching.

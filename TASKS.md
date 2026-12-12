# Vazifalar: sahifalar (2-bosqich)

Guruh: nf-82. Berilgan sana: 2026-12-08.

Har biringiz bitta sahifani to'liq qilasiz: backend'da API (model, controller, route) va front'da sahifa.
Backend kodi `instagram-clone-backend` repo'sida, front kodi shu repo'da yoziladi.

## Kim nima qiladi

| O'quvchi | Sahifa | Front fayli | Backend |
|---|---|---|---|
| Abdujamil | Home (lenta + story) + publikatsiya yaratish | `src/pages/Home.jsx`, `src/components/CreateModal.jsx` | `postModel`, `postController`, `postRoutes`, `storyModel`, `storyController`, `storyRoutes` + reel yaratish |
| Javlon | Chat + Notifications | `src/pages/Chat.jsx`, `src/pages/Notifications.jsx` | `messageModel`, `notificationModel` va ularning controller/route'lari |
| Mirolim | Reels | `src/pages/Reels.jsx` | `reelModel`, `reelController`, `reelRoutes` (yaratishdan tashqari) |
| Umarali | Search | `src/pages/Search.jsx` | `userController` ga `searchUsers` |
| Siddiq | Profile | `src/pages/Profile.jsx` | follow, profil ma'lumoti, userning post va reellari |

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

Postni Abdujamil yaratadi (uning `postModel` i), reelni ham u yaratadi (Mirolimning `reelModel` i). Siz ularni profilda ko'rsatasiz. Branch'ingizdagi `postModel` ni Abdujamilga bering, u shundan davom ettiradi.

Backend:
- `GET /posts/user/:userId`: shu userning postlari, yangisi birinchi.
- `GET /reels/user/:userId`: shu userning reellari, yangisi birinchi.
- Follow: `userModel` ga `followers` va `following` (userlar id massivi) qo'shing. `POST /users/:id/follow` bosilganda kuzatadi, qayta bosilganda kuzatishni bekor qiladi. O'zini kuzatib bo'lmaydi (`400`).
- `GET /users/profile/:username`: user + postlar soni + kuzatuvchilar soni + kuzatilayotganlar soni.

Front:
- `/profile` (o'zim) va `/profile/:username` (boshqa user). Route'ni `App.jsx` ga qo'shing.
- Soni (post, kuzatuvchi, kuzatilmoqda) API'dan, postlar 3 ustunli to'r.
- Ikki tab: "Postlar" va "Reels".
- Boshqa user profilida "Kuzatish"/"Kuzatilmoqda" tugmasi.

### Abdujamil: Home + publikatsiya yaratish

Publikatsiya yaratish sizda: user rasm (post) ham, video (reel) ham joylay oladi. `postModel` sizniki (Siddiq branch'idagi modeldan boshlasangiz bo'ladi), `reelModel` Mirolimniki: reel yaratishda uning modelini ishlatasiz, nusxalamaysiz.

Backend:
- `postModel`: `user` (ref), `image` (URL), `caption`, `likes` (userlar id massivi), timestamps. Uni birinchi bo'lib tayyorlab PR qiling, Siddiqqa kerak.
- `POST /posts`: yangi post (`image` majburiy, bo'lmasa `400`).
- `DELETE /posts/:id`: faqat o'z postini o'chira oladi, boshqasiniki bo'lsa `403`.
- `POST /reels`: yangi reel (`video` majburiy, bo'lmasa `400`), Mirolimning `reelModel` i bilan. Route'ni Mirolimning `reelRoutes.js` iga qo'shasiz, controller funksiyasi `createReel` sizniki.
- Story: modelingiz bor (`Abdujamil` branch'i). `POST /stories` (rasm URL), `GET /stories`: oxirgi 24 soatdagi storylar, user bo'yicha guruhlab.
- `GET /posts/feed`: barcha postlar, yangisi birinchi, user ma'lumoti bilan.
- `POST /posts/:id/like`: like bosiladi, qayta bosilsa olib tashlanadi. Javobda yangi `likes` soni.

Front:
- Tepada story qatori (aylana avatarlar), bosilganda story to'liq ekranda ochiladi.
- Pastda lenta: post kartasi (user, rasm, caption, like soni, like tugmasi).
- O'ng tomondagi "Odamlar" ro'yxati qolsin.
- Publikatsiya yaratish: chap menyuga (`MainLayout.jsx`) "Yaratish" tugmasi, bosilganda `CreateModal` ochiladi. Ichida tanlov: "Post" yoki "Reel".
  - Post: rasm URL + caption, joylashdan oldin rasmning ko'rinishi (preview).
  - Reel: video URL + caption, joylashdan oldin video ko'rinishi.
  - Joylangandan keyin oyna yopiladi, toast chiqadi, post bo'lsa lenta yangilanadi.

### Javlon: Chat + Notifications ✅ Bajarildi

Backend (✅):
- `messageModel`: `from`, `to` (ref), `text`, `kind` (`text`, `gif`, `image`, `video`, `audio`), `mediaUrl`, `replyTo`, `reactions`, `read` (boolean), timestamps.
- `GET /messages`: men yozishgan userlar ro'yxati va har biri bilan oxirgi xabar.
- `GET /messages/:userId`: shu user bilan butun yozishma, eskisi birinchi.
- `POST /messages/:userId`: xabar yuborish (`text` bo'sh bo'lsa `400`).
- `POST /messages/message/:messageId/react`, `POST /messages/block/:userId`, `DELETE /messages/conversation/:userId`.
- `notificationModel`: `user` (kimga), `from` (kimdan), `type` (`like`, `follow`, `message`, `comment`), `read`, timestamps.
- `createNotification(user, from, type)` yordamchi funksiyasi: boshqalar ham chaqira oladigan qilib alohida faylda eksport qilindi. Xabar yuborilganda chaqiriladi.
- `GET /notifications` (yangisi birinchi), `PATCH /notifications/read`: hammasini o'qilgan qilish.

Front (✅):
- Chat: chapda suhbatlar ro'yxati (faqat yozishilgan userlar, pin/mute/block/delete, qoralama), o'ngda tanlangan yozishma, rasm/video kattalashtirish va yuklab olish, reply, tezkor emoji reaksiya, forward, media galereyasi va WebSocket real-time yangilanish. Yangi ovozli xabar yuborish olib tashlandi; eski audio xabarlar tarixda ko'rinadi.
- Notifications: ro'yxat, filtr tablari, bosilganda profil/chatga o'tish, sidebar unread badge, o'qilmaganlar ajralib turadi va sahifa ochilganda hammasi o'qilgan bo'ladi.
- Like/comment bildirishnomasini postga olib borish va post/izoh amallaridan yaratish shu branchda post modeli va sahifasi yo'qligi sabab integratsiya bosqichida qolgan.

### Mirolim: Reels

Backend:
- `reelModel`: `user` (ref), `video` (mp4 URL), `caption`, `likes`, timestamps.
- Reelni Abdujamil yaratadi (`POST /reels`), lekin `reelModel` va `reelRoutes.js` sizniki: modelni birinchi bo'lib tayyorlab PR qiling, Abdujamilga kerak.
- `GET /reels` (yangisi birinchi), `POST /reels/:id/like` (bosish/qaytarish), `DELETE /reels/:id` (faqat o'zinikini, boshqasiniki `403`).

Front:
- Videolar vertikal, bittadan to'liq ekranda, pastga aylantirib keyingisiga o'tiladi.
- Ekranda ko'rinib turgan video o'zi ijro bo'ladi, qolganlari to'xtaydi (`IntersectionObserver`).
- O'ng tomonda like tugmasi va soni, pastda user va caption.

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

- Abdujamilning `postModel` i Siddiqqa, Mirolimning `reelModel` i Abdujamil va Siddiqqa kerak: ikkalasi modelni birinchi bo'lib PR qiladi.
- Abdujamilning "Yaratish" oynasida joylangan post va reel Home, Reels va Profile sahifalarida ko'rinadi.
- Javlonning `createNotification` funksiyasini like (Abdujamil, Mirolim) va follow (Siddiq) bosilganda chaqirasiz. Javlonniki main'ga qo'shilgandan keyin ulaysiz.
- Umaralining qidiruvi Siddiqning `/profile/:username` sahifasiga olib boradi.

## Git bilan ishlash

1. Ishni boshlashdan oldin ikkala repo'da `git pull`.
2. Har bir repo'da o'z branch'ingiz: `<ism>-<sahifa>`, masalan `mirolim-reels`.
3. Faqat o'z fayllaringizni o'zgartiring. Umumiy fayllarda (`src/index.js`, `App.jsx`, `userModel.js`, `userRoutes.js`) faqat o'zingizga kerakli qatorlarni qo'shing.
4. Commit nomi nima qilinganini aytsin (`ASD` emas): `feat(reels): add reel model and routes`.
5. Tayyor bo'lgach push qiling va Pull Request oching.

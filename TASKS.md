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

## Tekshiruv natijasi (2026-12-12)

Push qilingan ishlar ikkala repo'da `main` ga qo'shildi va birga ishga tushirib tekshirildi: post, story, like, izoh, qidiruv, chat, bildirishnoma va reels API ishlayapti.

**Hamma uchun, ishni davom ettirishdan oldin:** ikkala repo'da `git checkout main && git pull`, keyin `npm install` (yangi paketlar qo'shildi: backend'da `socket.io` va `multer`, front'da `socket.io-client`). Yangi ishni `main` dan ochilgan yangi branch'da qiling.

### Abdujamil

- [ ] "Yaratish" oynasiga (`CreateModal.jsx`) **Reel** tanlovini qo'shing: mp4 video havolasi (URL) + caption, joylashdan oldin video ko'rinishi. Fayl yuklash yo'q. Backend: Mirolimning `POST /reels` (JSON: `{ video, caption }`). Endpoint'ni qayta yozmang, shunisidan foydalaning.
- [ ] Javlonning `createNotification` funksiyasi endi `main` da (`src/utils/createNotification.js`). Postga like bosilganda (`toggleLike`, faqat like qo'yilganda, olib tashlanganda emas) va izoh yozilganda uni chaqiring: `createNotification(post.user, req.user.id, "like", post._id)` / `"comment"`. O'z postiga bosganda bildirishnoma yaratilmasin.
- [ ] Git: commit nomi `ASD` bo'lmasin, branch nomi `<ism>-<sahifa>` (`abdujamil-home`).

### Javlon

Chat va bildirishnomalar `main` ga qo'shildi, lekin branch'ingiz to'g'ridan-to'g'ri qo'shib bo'lmaydigan holda edi, shuning uchun moslab olindi:

- Umumiy fayllarni (`userController.js`, `userRoutes.js`, `userModel.js`) qayta yozgansiz va o'zingizning `src/middlware/authMiddle.js` ni qo'shgansiz, token ichini `{ id }` dan `{ userId }` ga o'zgartirgansiz. Shu holida qo'shilsa boshqalarning hamma route'lari `401` qaytarardi. Bular olib tashlandi: chat `main` dagi `authMiddleware` ga ulandi, `userModel` ga faqat `lastSeen` va `blockedUsers` qo'shildi. Testlaringiz o'sha middleware'ga bog'liq edi, ular ham olinmadi.

Qiladigan ishlar:
- [ ] `blockedUsers` hozir `/users` va `/users/search` javobida chiqib ketyapti: kim kimni bloklagani boshqalarga ko'rinmasligi kerak. Javobdan olib tashlang (faqat `userModel` ga o'zingizga kerakli qatorlarni qo'shib).
- [ ] `index.html` dagi `data-theme="dark"` butun ilovani qorong'i qilib qo'ydi. Bu sizning vazifangiz emas: olib tashlang.
- [ ] Testlar kerak bo'lsa, `main` dagi `authMiddleware` va `{ id }` token bilan qayta yozing.
- [ ] `TASKS.md` ga "Bajarildi" belgisini o'zingiz qo'ymang, uni mentor qo'yadi.
- [ ] `Profile.jsx` Siddiqning fayli. Unga qo'shgan o'zgarishingizni Siddiq bilan kelishib oling: profil endi `GET /users/profile/:username` dan olinadi, barcha userlarni yuklab izlab o'tirilmaydi.

### Mirolim

- [ ] **Asosiy xato: video papkaga emas, MongoDB ga yozilishi kerak.** Hozir mp4 fayl `multer` bilan backend'dagi `uploads/` papkasiga tushyapti, bazaga faqat `/uploads/<uuid>.mp4` yo'li yoziladi. Hamma bitta Atlas bazasida ishlaydi, `uploads/` esa har kimning o'z kompyuterida (va `.gitignore` da): siz yuklagan reel boshqalarda ochilmaydi. Umumiy talablarning 5-bandi bo'yicha video **URL matn** sifatida bazada saqlanadi, fayl yuklash yo'q. Qiladigan ishlar:
  - `POST /reels` faqat JSON qabul qilsin: `{ video, caption }`, `video` http(s) mp4 havola, bo'lmasa `400`.
  - `multer` ni, `src/middleware/reelUploadMiddleware.js` ni, `index.js` dagi `/uploads` va `/demo-reels` static qatorlarini, `deleteReel` dagi faylni o'chirish qismini olib tashlang.
  - `public/demo-reels/*.mp4`, `src/utils/seedLocalDemoReels.js`, `scripts/seedTestReels.js` kerak emas: sinov uchun internetdagi mp4 havolalardan foydalaning.
  - Front'dagi `Reels.jsx` da fayl yuklash va `${API_URL}${video}` qismi ham shunga moslansin: video to'g'ridan-to'g'ri havoladan ochiladi.
- [ ] Ikkala repo'da ham `main` ga to'g'ridan-to'g'ri `asd` nomli commit bilan push qilgansiz. Bundan keyin faqat o'z branch'ingizda (`mirolim-reels`) ishlang, Pull Request oching. Commit nomi nima qilinganini aytsin.
- [ ] `.env.example` dagi `MONGO_URI` ni lokal bazaga o'zgartirgansiz, u Atlas ko'rinishiga qaytarildi. Hamma bitta `nf82-instagram` bazasida ishlaydi.
- [ ] Reelga like bosilganda (faqat like qo'yilganda) Javlonning `createNotification(reel.user, req.user.id, "like", reel._id)` ini chaqiring.
- [ ] `reelModel` ni kech chiqardingiz, shuning uchun Abdujamil reel yaratishni qila olmadi. Endi `POST /reels` sizda tayyor: Abdujamilga qanday so'rov yuborish kerakligini (maydonlar, fayl yoki havola) aytib bering.

### Umarali

- [x] Search to'liq bajarildi, kamchilik topilmadi.
- [ ] Natijani bosganda `/profile/:username` ga o'tadi, u Siddiqning sahifasi tayyor bo'lgach ishlaydi. Siddiq tayyorlagach birga tekshirib ko'ring.

### Siddiq

- [ ] 2-bosqich bo'yicha hech narsa push qilinmagan: yuqoridagi "Siddiq: Profile" vazifasi to'liq qoldi.
- [ ] Eski `siddiq` branch'idagi `postModel` endi kerak emas (Abdujamilniki `main` da). `main` dan yangi `siddiq-profile` branch oching.
- [ ] `/profile/:username` route'i `App.jsx` da allaqachon bor (Javlon qo'shgan), `Profile.jsx` da hozir Javlonning vaqtinchalik kodi turibdi: uni o'zingizning API'ngiz bilan almashtiring.
- [ ] Follow bosilganda Javlonning `createNotification(userId, req.user.id, "follow")` ini chaqiring.

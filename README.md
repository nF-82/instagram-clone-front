# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## Chatni tekshirish

Backend va frontendning mos versiyalarini oling. Node.js 24 bilan ikkala papkada `npm ci` bajaring. Backend sozlamalari `CHAT-API.md` da. Frontendda `VITE_API_URL` backend manziliga mos bo‘lsin (standart `http://localhost:8000`). Boshqa qurilmada `localhost` o‘rniga o‘sha qurilmadan ochiladigan server manzilini kiriting. Muhit o‘zgarganda `npm run dev` ni qayta ishga tushiring yoki frontendni qayta build qiling.

Ikki alohida brauzer profilida ikki akkaunt bilan kiring. Biridan matn, so‘ng izohli rasm yuboring. Ikkinchisida Toastify yuboruvchi va matnni ko‘rsatadi. Bildirishnoma bosilganda chat ochiladi. Suhbatni qayta ochib rasm yuklanishini tekshiring.

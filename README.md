# Bakery

Express, TypeScript, MongoDB, Mongoose va EJS asosidagi nonvoyxona do‘koni. Mijozlar katalogdan mahsulot tanlab, savat orqali buyurtma beradi. Adminlar mahsulotlar, a’zolar va buyurtmalarni boshqaradi.

## Ishga tushirish

Buyruqlarni `package.json` joylashgan `Backery` papkasidan bajaring.

Node.js 20 yoki undan yangi versiya, npm va tranzaksiyalarni qo‘llaydigan MongoDB replica set kerak. MongoDB Atlas URI ishlaydi. Mahalliy muhit uchun bir tugunli replica set yetarli.

```sh
mkdir -p /tmp/burak-bakery-mongo
mongod --dbpath /tmp/burak-bakery-mongo --bind_ip 127.0.0.1 --port 27017 --replSet bakery
```

Mahalliy replica set’ni ikkinchi terminalda bir marta sozlang.

```sh
mongosh 'mongodb://127.0.0.1:27017/admin?directConnection=true' \
  --eval 'rs.initiate({_id:"bakery",members:[{_id:0,host:"127.0.0.1:27017"}]})'
```

```sh
npm ci
test -f .env || cp .env.example .env
```

`.env` faylida quyidagi qiymatlarni belgilang.

| O‘zgaruvchi | Vazifasi |
| --- | --- |
| `MONGO_URL` | MongoDB replica set URI va baza nomi |
| `SESSION_SECRET` | Admin sessiyasi uchun tasodifiy maxfiy kalit |
| `SECRET_TOKEN` | Mijoz JWT’si uchun alohida tasodifiy maxfiy kalit |
| `PORT`, `HOST` | HTTP porti va bind manzili. Standart port `5003`. |
| `APP_ORIGINS` | Alohida frontend domenlari kerak bo‘lsa, vergul bilan ajratilgan aniq originlar |
| `COOKIE_SECURE` | HTTPS cookie’lari. `NODE_ENV=production` muhitida standart qiymat `true`. |
| `COOKIE_SAME_SITE` | Mijoz cookie’si uchun `lax` yoki `none`. `none` uchun HTTPS kerak. |
| `TRUST_PROXY` | HTTPS’ni bitta reverse proxy yakunlasa, `true` qiymatini qo‘ying. |

Har ikki maxfiy kalitni alohida `openssl rand -hex 32` buyrug‘i bilan yaratish mumkin.

```sh
npm run start:dev
```

Do‘kon `http://127.0.0.1:5003/` manzilida. Birinchi admin hisobi `/admin/signup` orqali yaratiladi. Keyingi kirishlar `/admin/login` orqali amalga oshiriladi. Yuklangan media `uploads/` papkasida saqlanadi. Server va seed buyruqlarini loyiha ildizidan ishga tushiring.

## Build va tekshiruvlar

```sh
npm run typecheck
npm test
npm run build
npm run start:prod
```

`npm run start:dev` rivojlantirish vaqtida serverni avtomatik qayta ishga tushiradi. Build statik fayllar va EJS shablonlarini `dist/` ichiga ko‘chiradi.

MongoDB va HTTP bilan integratsiya testi alohida replica set’da ishlaydi. Test tasodifiy nomli baza yaratadi va yakunda uni tozalaydi.

```sh
npm run build
BAKERY_TEST_MONGO_URL='mongodb://127.0.0.1:27017/?replicaSet=bakery' npm test
```

## Katalog va tarixiy ma’lumotlar

| Qiymat | Mahsulotlar |
| --- | --- |
| `BREAD` | Nonlar |
| `PASTRY` | Pishiriqlar |
| `CAKE` | Tortlar |
| `COOKIE` | Shirinliklar (Sweets) |
| `DRINK` | Ichimliklar |

Admin formasi yangi mahsulotlar uchun shu besh toifani taklif qiladi. Oldingi `DISH`, `SALAD`, `DRINKS`, `DESERT`, `OTHER` yozuvlari asl toifalari bilan o‘qiladi va eski API filterlarida ishlaydi. Admin har birini ko‘rib, kerakli bakery toifasini tanlashi mumkin. Ushbu o‘zgarish uchun migratsiya talab qilinmaydi.

Seed yettita demo mahsulotni nomi, porsiyasi va hajmi bo‘yicha qo‘shadi. Takroriy ishga tushirish mahsulot yaratmaydi yoki amaldagi narx va qoldiqni o‘zgartirmaydi. Demo rasmlar `src/public/img/bakery/` papkasida. Rasm yo‘q bo‘lsa, katalog umumiy o‘rinbosar tasvirni ko‘rsatadi.

## API va buyurtmalar

- `GET /product/all` avvalgidek `{ products }` qaytaradi. `productCollection`, `search`, `order`, `direction`, `page` va `limit` parametrlarini qabul qiladi. Ruxsat etilgan sort maydonlari `createdAt`, `productPrice` va `productViews`. Narx sukut bo‘yicha o‘sish, qolgan maydonlar kamayish tartibida saralanadi. Bo‘sh natija API’da avvalgidek 404, EJS katalogda esa bo‘sh holat bilan ko‘rsatiladi.
- `GET /product/:productId` `{ result }` qaytaradi. `GET /member/bakery` va eski `GET /member/restaurant` bir xil profilni beradi.
- `POST /member/signup` va `POST /member/login` `{ member, accessToken }` shaklini saqlaydi. Brauzer sessiyani `GET /member/detail` orqali tiklaydi. Alohida frontend cookie bilan ishlasa, so‘rovda `credentials: "include"` va serverda `APP_ORIGINS` sozlanadi.
- `POST /order/create` eski savat massivini va `{ order }` javobini saqlaydi. Har bir satrda `productId` va musbat butun `itemQuantity` kerak. Jami summa MongoDB narxlaridan hisoblanadi. $100 dan kichik savat uchun yetkazib berish $5, $100 dan boshlab bepul.
- Buyurtma yaratilishi bilan qoldiq ajratiladi. `PAUSE` buyurtmasi `PROCESS` yoki `DELETE` holatiga, `PROCESS` esa `PAUSE`, `FINISH` yoki `DELETE` holatiga o‘tadi. Bekor qilish yangi buyurtmaga ajratilgan qoldiqni bir marta qaytaradi. Eski buyurtmalarda qoldiq avval ajratilmagani uchun ular qoldiqni o‘zgartirmaydi. `PROCESS` holatiga o‘tishda yangi buyurtma uchun bir ball beriladi.
- Admin API mahsulot statusi uchun tarixiy `PROSSESS` qiymatini yozishda davom etadi, `PROCESS` va `DELETE` aliaslarini ham qabul qiladi. Admin buyurtmalari `/admin/order/all` orqali ko‘riladi. To‘lov jarayoni mavjud buyurtma holatlari doirasida qoladi.


## Demo tasvirlari

Vitrina va demo mahsulot suratlari ImageGen’da yaratildi va `src/public/img/bakery/` papkasida saqlandi. Vitrina uchun 3:2 kenglikdagi tahririy surat prompti ishlatildi. Unda un sepilgan, kesilgan sourdough non va oltinrang kroissant quyuq yong‘oq yog‘ochi va zig‘ir mato ustida iliq yon yorug‘likda tasvirlangan.

Katalog promptlari 4:3 formatdagi iliq deraza yorug‘ligi, och jigarrang zig‘ir mato, yog‘och va tabiiy teksturani so‘radi. Alohida kadrlar uchun kesilgan sourdough, bo‘laklangan baget, och idishdagi sariyog‘li kroissant, yupqa sirli dolchinli bulochka, ganashli shokoladli tort bo‘lagi, ikkita shokoladli pechenye va muzli cold brew tanlandi. Barcha promptlarda matn, logotip va suv belgisisiz mahsulot surati so‘raldi.

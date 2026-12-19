# ToFun Admin

ToFun platformasının idarə paneli — Next.js 16 (App Router) + React 19 + Tailwind CSS 4.

Məlumatları `tofun_business_backend`-in `Admin` modulundan alır (`/api/v1/admin/*`).
Panelin öz serveri API-yə tokenlə müraciət edir; token brauzerdə JavaScript-ə heç vaxt
çatmır (httpOnly cookie), ona görə API tərəfində CORS açmağa ehtiyac yoxdur.

## Quraşdırma

```bash
npm install
cp .env.example .env.local   # TOFUN_API_URL — API-nin kök ünvanı
npm run dev                  # http://localhost:3100
```

Giriş Nova-dakı kimidir: `identity.app_user` hesabının istifadəçi adı və öz şifrəsi.
API-nin `.env`-ində `ADMIN_USERNAMES` boşdursa, istifadəçi adı olan hər hesab girə bilər;
siyahı yazılsa, yalnız onlar:

```
ADMIN_USERNAMES=ilkin,aysel
```

## Prodakşn — Docker

```bash
cp .env.docker.example .env   # port və API ünvanı
docker compose up -d --build
```

Panel serverdə `127.0.0.1:3107`-də açılır (konteynerin içində 3100). Standart portlar
(3000, 8080 …) tutulmasın deyə port `ADMIN_PORT` ilə dəyişir; nginx və ya Cloudflare
Tunnel bu porta yönləndirilir. Başqa maşından birbaşa açmaq lazımdırsa,
`ADMIN_BIND=0.0.0.0`.

| Dəyişən | Susmaya görə | Nədir |
|---|---|---|
| `ADMIN_PORT` | `3107` | Serverdə açılan port |
| `ADMIN_BIND` | `127.0.0.1` | Hansı ünvanda dinləsin |
| `TOFUN_API_URL` | `https://b2b-api.tofun.app` | Business API-nin kök ünvanı |
| `COOKIE_SECURE` | `true` | HTTPS arxasında `true` qalır |

Yeniləmə: `git pull && docker compose up -d --build`.

nginx nümunəsi:

```nginx
server {
    server_name amd.tofun.app;
    location / {
        proxy_pass http://127.0.0.1:3107;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Docker-siz: `npm run build && npm start` (port 3100).

## Quruluş

| Qovluq | Nə var |
|---|---|
| `src/app/(panel)` | İdarə paneli, bölmə siyahısı (`/r/[resource]`), qeyd səhifəsi, forma |
| `src/app/api/proxy` | API-yə ötürücü — token, avtomatik yeniləmə |
| `src/components/resource` | Ümumi cədvəl, filtrlər, forma sahələri, əməliyyat pəncərəsi |
| `src/components/shell` | Başlıq, menyu, ⌘K axtarış, bildirişlər |
| `src/components/dashboard` | İdarə panelinin kartları və qrafikləri |

Yeni cədvəl əlavə etmək üçün panelə toxunmaq lazım deyil: API-də
`modules/Admin/Definitions`-a tərif yazıb `Registry`-yə bir sətir əlavə etmək
kifayətdir — menyu, siyahı, forma və axtarış özü gəlir.

## Klaviatura

- `⌘K` / `Ctrl+K` və ya `/` — istənilən bölməni və qeydi tap (məkan, müştəri, telefon, rezervasiya №)

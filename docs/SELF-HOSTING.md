# Self-hosting with Docker

This guide covers running the whole site on your own Linux server with Docker: the Next.js app and a self-hosted Supabase backend. The stack publishes **one local port** (`127.0.0.1:8080`). nginx on the host serves it over HTTPS with a Let's Encrypt certificate from certbot.

```
Internet ──HTTPS──▶ nginx + certbot (host) ──▶ 127.0.0.1:8080 ──▶ gateway (nginx, Docker)
                                                                    ├─ /auth/v1, /rest/v1, /storage/v1 ─▶ Supabase API gateway ─▶ Auth, REST, Storage
                                                                    ├─ studio.<domain>                  ─▶ Supabase Studio (password)
                                                                    └─ everything else                  ─▶ Next.js app
```

## What runs

| Service | Image | Role |
| --- | --- | --- |
| `gateway` | nginx | The single entry point; routes requests to the app, the Supabase API or Studio |
| `web` | built from `Dockerfile` | The Next.js site |
| `migrate` | supabase/postgres | Applies `supabase/*.sql` on every start, then exits |
| `api-gw` | envoy | Supabase's API gateway: API key checks, routing, Studio password |
| `auth` | supabase/gotrue | Admin sign-in |
| `rest` | postgrest | Database API |
| `storage`, `imgproxy` | supabase/storage-api, imgproxy | Cover images |
| `db` | supabase/postgres 17 | The database |
| `meta`, `studio` | supabase/postgres-meta, supabase/studio | The database dashboard |

The Supabase services follow Supabase's [official self-hosting setup](https://supabase.com/docs/guides/self-hosting/docker). Realtime, Edge Functions, the Supavisor pooler and analytics are left out because the site doesn't use them. Only `gateway` publishes a port; the database is not reachable from outside.

## Requirements

- A Linux server (Ubuntu 22.04 or later recommended) with at least **2 vCPU and 4 GB RAM**, and 20 GB of disk.
- Docker Engine with the Compose plugin: https://docs.docker.com/engine/install/
- nginx and certbot on the host: `sudo apt install nginx certbot python3-certbot-nginx`
- DNS records pointing to the server's IP:

  | Type | Host | Value |
  | --- | --- | --- |
  | A | `@` | server IP |
  | A | `www` | server IP |
  | A | `studio` | server IP |

## 1. Configure

```bash
git clone https://github.com/iroxrist-lab/i-roi-ton-eidiseon.git
cd i-roi-ton-eidiseon/docker
cp .env.example .env
sh scripts/generate-keys.sh --update-env   # generates the database password, JWT secret and API keys
rm .env.old
nano .env                                  # check the URLs, set CONTACT_EMAIL
```

Keep `.env` private: it holds the database password and the service key. Back it up somewhere safe. If you lose `JWT_SECRET`, every API key and login stops working.

## 2. Start

```bash
docker compose up -d --build
docker compose ps
```

The first start downloads the images and builds the site, which takes a few minutes. `migrate` should show `exited (0)`, and every other service should be `healthy` or `running`. Check the stack from the server itself:

```bash
curl -I http://127.0.0.1:8080/
```

## 3. Create an admin account

```bash
sh scripts/create-admin.sh editor@iroimedia.com
```

The script asks for a password. Sign-up is turned off, so this script is the only way to create accounts. Running it for an existing account gives that account admin rights.

## 4. HTTPS with nginx and certbot

```bash
sudo cp host-nginx/iroimedia.conf /etc/nginx/sites-available/iroimedia.conf
sudo ln -s /etc/nginx/sites-available/iroimedia.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d iroimedia.com -d www.iroimedia.com -d studio.iroimedia.com --redirect
```

certbot adds the HTTPS blocks to the file and renews the certificates automatically. Then open:

- https://www.iroimedia.com: the site
- https://www.iroimedia.com/admin: the admin
- https://studio.iroimedia.com: Supabase Studio. Sign in with `DASHBOARD_USERNAME` and `DASHBOARD_PASSWORD` from `.env`.

Open only ports 80 and 443 in the firewall:

```bash
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

Port 8080 is bound to `127.0.0.1`, so it isn't reachable from outside even without a firewall.

## Updating

```bash
cd i-roi-ton-eidiseon && git pull
cd docker && docker compose up -d --build
```

`migrate` applies any new database changes on every start.

`NEXT_PUBLIC_*` values (site URL, Supabase URL, API key, contact email) are compiled into the site. After changing them in `.env`, rebuild with `docker compose up -d --build web`.

## Backups

Database, as a compressed dump:

```bash
docker compose exec -T db pg_dump -U postgres -Fc postgres > backup-$(date +%F).dump
```

Uploaded images, from the `storage-data` volume:

```bash
docker run --rm -v iroi_storage-data:/data -v "$PWD":/backup alpine tar czf /backup/storage-$(date +%F).tar.gz -C /data .
```

Copy both files off the server, for example with a daily cron job, and keep `.env` with them.

## Moving data from Supabase Cloud

The live site currently uses a Supabase Cloud project. To bring its articles, comments, admin accounts and images across:

1. Start this stack once, so `migrate` creates the schema.
2. In Supabase Cloud, go to **Project Settings → Database** and copy the connection string (session pooler).
3. Remove the categories the stack created on its first start. The cloud's categories have their own IDs, which the articles refer to:

   ```bash
   docker compose exec db psql -U postgres -c 'truncate public.categories cascade'
   ```

4. Dump the data only, since the schema already exists here, and load it. This runs `pg_dump` from the stack's database container, so nothing needs installing:

   ```bash
   docker compose exec -T db pg_dump "<cloud connection string>" --data-only \
     --table=auth.users --table=auth.identities \
     --table=public.categories --table=public.profiles --table=public.articles \
     --table=public.comments --table=public.comment_likes --table=public.stance_votes \
     --table=storage.objects > cloud-data.sql
   docker compose exec -T db psql -U postgres -v ON_ERROR_STOP=1 < cloud-data.sql
   ```

5. Copy the image files. In the `storage-data` volume, Storage keeps each file at `stub/stub/article-images/<name>/<version>`, where `<name>` and `<version>` are the columns of its `storage.objects` row (loaded in step 4). Download each file from the cloud bucket `article-images` and save it at that path. For example, for one file:

   ```bash
   docker compose exec -T db psql -U postgres -tA -c \
     "select name, version from storage.objects where bucket_id = 'article-images'"
   # For each "name|version" line:
   curl -o cover.jpg "https://<project>.supabase.co/storage/v1/object/public/article-images/<name>"
   docker compose exec storage mkdir -p "/var/lib/storage/stub/stub/article-images/<name>"
   docker compose cp cover.jpg "storage:/var/lib/storage/stub/stub/article-images/<name>/<version>"
   ```

6. The stored image links still point to `…supabase.co`. Update them to the new domain:

   ```sql
   update public.articles
   set cover_image_url = replace(cover_image_url, 'https://<project>.supabase.co', 'https://www.iroimedia.com')
   where cover_image_url like 'https://<project>.supabase.co%';
   ```

Test the move on staging before switching the live domain.

## Troubleshooting

- **`migrate` failed:** `docker compose logs migrate` shows the SQL error.
- **The site shows no posts:** check `docker compose logs web`, and that `ANON_KEY` in `.env` hasn't changed since the last build. Rebuild after changing it.
- **Admin login fails:** check that `SITE_URL` and `SUPABASE_PUBLIC_URL` match the address in the browser, and that the account has admin rights (run `create-admin.sh` again).
- **Images don't load on the site:** the site's server fetches cover images from the public domain to resize them. The server must be able to reach its own domain over HTTPS.

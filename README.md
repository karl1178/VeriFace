<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="frontend/src/assets/logo-white.png">
    <img src="frontend/src/assets/logo.jpg" width="200" alt="VeriFace">
  </picture>
</h1>

<p align="center"><em>Track employee attendance with face recognition on your own server.</em></p>

<p align="center">
  <a href="#install-with-docker-compose"><img src="https://img.shields.io/badge/Install-Docker_Compose-2496ED?style=flat-square&amp;logo=docker&amp;logoColor=white" alt="Install with Docker Compose"></a>
  <a href="#local-development"><img src="https://img.shields.io/badge/Run-Locally-367153?style=flat-square" alt="Local development"></a>
</p>

<p align="center"><img src="docs/images/image.png" width="1200" alt="VeriFace dashboard showing daily attendance totals and recent check-ins"></p>

## About VeriFace

VeriFace is a self-hosted attendance system. Register each employee with three webcam photos, then use the scanner to record check-ins and check-outs. The dashboard shows attendance history and performance, and you can export the day’s attendance as a CSV. Each workspace has its own start time and time zone.

Face detection and recognition run on your server using YuNet and SFace. PostgreSQL stores encrypted face references and attendance records. Admins sign in with a password and an authenticator app. After using a backup code, an admin scans a new QR code and confirms the setup to receive a new set of backup codes.

## Install with Docker Compose

The [Compose file](./docker-compose.yml) builds the React web app, Express API, and FastAPI face service from this repository. It also runs PostgreSQL and applies database migrations before starting the API. The web app and API share one public origin through Nginx. By default, the HTTP listener is `127.0.0.1:8080` on the server.

<details open>
<summary><strong>Build and run VeriFace</strong></summary>

1. Install Docker with Compose and get a copy of this repository on the server.
2. Create `.env.production` in the repository root with these settings.

   ```dotenv
   PUBLIC_URL=https://attendance.example.com
   POSTGRES_DB=veriface
   POSTGRES_USER=veriface
   POSTGRES_PASSWORD=replace-with-random-hex
   ENCRYPTION_KEY=replace-with-different-random-hex
   SESSION_SECRET=replace-with-different-random-hex
   ```

   Set `PUBLIC_URL` to the browser-facing HTTPS origin, without a trailing slash. Run `openssl rand -hex 32` separately for each of the three secret values. Keep `.env.production` private and save the original `ENCRYPTION_KEY` with your backups so VeriFace can decrypt existing face references.

3. Point an HTTPS reverse proxy at the web listener and have it forward the original scheme as `X-Forwarded-Proto: https`. Production sign-in uses secure session cookies. If the proxy runs on another host, set `WEB_BIND_IP` to a server address it can reach. Set `WEB_PORT` to change the default port.
4. Build and start the stack.

   ```sh
   docker compose --env-file .env.production up -d --build --wait
   docker compose --env-file .env.production ps -a
   ```

5. Open `/signup` on your HTTPS origin to create an admin account and workspace. Scan the authenticator QR code and save the backup codes. Use `/dashboard` to manage employees and `/scanner` to record attendance.

</details>

<details>
<summary><strong>Enable password recovery email</strong></summary>

Add `RESEND_API_KEY` and `RESEND_FROM` to `.env.production`, using a sender address verified in your Resend account. Apply the environment change with `docker compose --env-file .env.production up -d`. The **Lupa kata sandi?** link sends a recovery code by email. Completing the reset also clears the authenticator setup and backup codes, so the admin can enroll an authenticator again at the next sign-in.

</details>

<details>
<summary><strong>Update, back up, or restore</strong></summary>

**Update.** Take a backup, update the source checkout, and rerun the build and start command. Keep the same Compose project name, PostgreSQL volume, and environment settings. The migration service upgrades the database before the backend starts. Check its logs with `docker compose --env-file .env.production logs migrate`.

**Back up.** Run this from the repository root on the server. Store the database dump and the matching `.env.production` in protected storage. Use a fresh backup filename for each run.

```sh
umask 077
docker compose --env-file .env.production exec -T database sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > veriface.dump
```

**Restore.** Start with the release that created the backup, a fresh PostgreSQL volume, and the saved environment settings. Set `PUBLIC_URL` for the restore host if it changed. Start only PostgreSQL, then restore the dump over the schema created by the container.

```sh
docker compose --env-file .env.production up -d --wait database
docker compose --env-file .env.production exec -T database sh -c \
  'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --exit-on-error --single-transaction' \
  < veriface.dump
docker compose --env-file .env.production up -d --build --wait
```

**Upgrade from dlib.** In employee management, choose **Perbarui wajah** for each employee and capture the front, left, and right photos again. VeriFace keeps the employee ID and attendance history.

</details>

## Built With

### Frontend

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-087E8B?style=for-the-badge&logo=tailwindcss&logoColor=white)

### Backend and face recognition

![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-20232A?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169A0?style=for-the-badge&logo=postgresql&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)

### Infrastructure

![Docker](https://img.shields.io/badge/Docker-187DC5?style=for-the-badge&logo=docker&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-009639?style=for-the-badge&logo=nginx&logoColor=white)

## Local development

Use Node.js 22, Python 3.11 (64-bit), and PostgreSQL 15 or later. From the repository root on Windows, install dependencies and copy the example environment file.

```powershell
npm --prefix backend ci
npm --prefix frontend ci
py -3.11 -m venv venv
venv\Scripts\python.exe -m pip install -r ai-service\requirements.txt
Copy-Item .env.example .env
```

Create a local PostgreSQL database and configure its connection in `.env`. Use either `DATABASE_URL` or the `PG*` variables from [`.env.example`](./.env.example). Run this command twice to generate separate values for `ENCRYPTION_KEY` and `SESSION_SECRET`, then save them in `.env`.

```powershell
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Initialize or upgrade the local database.

```powershell
npm --prefix backend run migrate
```

Double-click [`mulai.bat`](./mulai.bat) to start all three services, or run these commands from the repository root in separate terminals.

```powershell
# Terminal 1 — AI service
venv\Scripts\python.exe -m uvicorn main:app --app-dir ai-service

# Terminal 2 — API
npm --prefix backend start

# Terminal 3 — Web app
npm --prefix frontend run dev
```

Open [the scanner](http://localhost:5173/scanner) or [the dashboard](http://localhost:5173/dashboard). To build the frontend, run `npm --prefix frontend run build`. Vite writes the build to `frontend/dist`.

The face models are bundled with the AI service under their respective licenses. [YuNet license](./ai-service/models/face_detection_yunet_2023mar-LICENSE) · [SFace license](./ai-service/models/face_recognition_sface_2021dec-LICENSE)

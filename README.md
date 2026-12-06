# Lost & Found QR

Lost & Found QR is a privacy-first lost-and-found app that gives each registered item a QR label. Finders can report an item without an account, and owners can receive notifications without exposing their personal details to the finder.

## Features

- Owner registration and sign-in.
- Item management with optional photos and active, lost, or recovered status.
- Server-generated QR codes and printable, downloadable labels.
- A public scan page for anonymous finders.
- Finder reports with optional contact details and approximate location.
- Plain-text email notifications for owners, with an Ethereal development preview or SMTP.
- An owner inbox with status filters, unread counts, pagination, and report management.
- A demo seed script with sample items and reports.

## Tech stack

- **Client:** React, React Router, Vite, plain CSS, and Oxlint.
- **Server:** Node.js, Express, Mongoose, MongoDB, Zod, and JavaScript ES modules.
- **Supporting packages:** bcryptjs, JSON Web Tokens, Multer, Nano ID, node-qrcode, Nodemailer, and express-rate-limit. The development database uses mongodb-memory-server.

## Who can see what

| Audience | Access |
| --- | --- |
| Owner | After signing in, can manage their own items and see reports for those items, including finder-supplied contact and location when provided. |
| Finder (anonymous) | Can open a tag's scan page and submit a report without signing in. The scan page does not show the owner's personal details or the private item description. |
| Public tag API | Returns exactly `name`, `type`, `status`, `photoUrl`, and `rewardNote`. A photo URL, when present, points to a publicly served upload. |

The report POST response contains only an `ok` flag. A QR tag is a link, so anyone who has it can open the public view; avoid putting sensitive information in public fields.

## Security design

- Item and report operations require a Bearer JWT and check ownership through the item; a non-matching resource returns 404.
- Public tag responses are built from an explicit field allowlist; public report responses do not include owner details.
- Tag IDs are generated on the server with Nano ID and are not accepted from item request bodies.
- Passwords are hashed with bcryptjs; Zod and Mongoose validate inputs, including report location and item status.
- Authentication and public endpoints have rate limits; public reports also have per-IP and per-tag limits, a honeypot field, and an unread-report cap.
- Helmet sets security headers, and CORS allows the origin configured by `CLIENT_URL`.
- Uploads use random filenames, a 2 MB limit, and matching MIME-type and extension checks for JPEG, PNG, and WebP. These checks do not inspect the image's contents.
- Notification emails are plain text. Finder messages and contact details are rendered as plain text in the inbox.
- The server handles termination signals by closing the HTTP server and database connection.

## Setup and run

The commands in this section are for Windows PowerShell.

### Prerequisites

Install Node.js and npm. The installed Vite dependency requires Node.js `^20.19.0` or `>=22.12.0`; the embedded database package requires Node.js `>=20.19.0`. Network access may be needed on first use to obtain the MongoDB binary and to create an Ethereal test account.

### Configuration

From the repository root, copy the examples if the destination files do not already exist. Do not overwrite an existing configuration you want to keep.

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Generate a random value for `JWT_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Put the generated value in `server/.env` before starting the server. Edit the local configuration copies as needed, and do not commit or share secrets.

Server variables:

| Name | Purpose |
| --- | --- |
| `PORT` | HTTP server port. |
| `MONGODB_URI` | MongoDB connection URI; leave empty for the embedded development database. |
| `CLIENT_URL` | Allowed client origin for CORS. |
| `PUBLIC_APP_URL` | Public base URL used in QR codes and notification emails; must be an HTTP(S) URL without a query or fragment. |
| `JWT_SECRET` | Secret used to sign and verify authentication tokens. |
| `JWT_EXPIRES_IN` | JWT expiry duration. |
| `MAIL_PROVIDER` | `ethereal` for test messages, or `smtp` for an SMTP service; empty defaults to Ethereal. |
| `SMTP_HOST` | SMTP server hostname when using SMTP. |
| `SMTP_PORT` | SMTP server port when using SMTP. |
| `SMTP_USER` | SMTP authentication username. |
| `SMTP_PASS` | SMTP authentication password. |
| `MAIL_FROM` | Sender address used for outgoing email. |

Client variable:

| Name | Purpose |
| --- | --- |
| `VITE_API_URL` | Base URL of the API server, also used for item photos. |

The default public URL uses localhost. To scan from another device, configure `PUBLIC_APP_URL` to an address that device can reach and restart the server. Ethereal creates a test account on the first notification and logs a preview link; it does not deliver real mail.

### Start the app

From the repository root, install and start the server:

```powershell
cd server
npm install
npm run dev
```

In a second terminal, from the repository root, install and start the client:

```powershell
cd client
npm install
npm run dev
```

Open http://localhost:5173. The client origin must match `CLIENT_URL` in `server/.env` because the server allows that origin for CORS. If Vite prints a different port, port 5173 is usually already in use; stop the process using it and restart the client. With an empty `MONGODB_URI`, the server starts an embedded MongoDB instance and persists its data in `server/.data/`; an external MongoDB can be used by setting the URI instead.

### Demo data

Stop the server before running the seed, because the embedded development database holds a lock. From the server directory, run:

```powershell
npm run seed
```

The script in `server/scripts/seed.js` refuses to run when `NODE_ENV` is `production`. It creates or resets the demo account `demo@lostandfound.test`, replaces only that account's items and reports, and prints the demo password and item URLs. It creates four items and six reports without sending email; tag IDs and relative dates are regenerated on each run. The demo credentials are for local development only; never run the seed script against a shared or public database.

### Client checks

From the client directory:

```powershell
npm run lint
npm run build
```

## Troubleshooting

### `DBPathInUse` or `mongod.lock` on server start

Another server or embedded database process may still be using the data directory, including after an unclean shutdown. Normally, stop the server with Ctrl+C in its terminal so its shutdown handler can close the database. In PowerShell, inspect processes whose command line contains this project's folder name:

```powershell
Get-CimInstance Win32_Process | Where-Object {
  ($_.Name -like 'mongod*' -or $_.Name -eq 'node.exe') -and
  $_.CommandLine -like '*Lost and found QR*'
} | Select-Object ProcessId, Name, CommandLine | Format-List
```

Review the full command line before stopping anything: the results can include the client as well as the server and database. A process started with a command line that does not contain the folder name will not appear. If a confirmed leftover process remains, enter its `ProcessId` to stop it, and repeat for any other confirmed leftovers:

```powershell
$projectProcessId = [int](Read-Host 'Enter the ProcessId to stop')
Stop-Process -Id $projectProcessId
```

Then restart the server. Do not delete the lock file while a database process is running.

### Browser says “Failed to fetch”

1. Check that the backend and its database are running:

   ```powershell
   curl.exe -s http://localhost:5000/api/health
   ```

   With the default server port, expect `{"status":"ok","database":"connected"}`.
2. Open the client at exactly http://localhost:5173, not `127.0.0.1` or another port. The origin must match `CLIENT_URL`.
3. Check that `VITE_API_URL` in `client/.env` matches the server's port. Restart the client after changing it.

### Port 5173 is already in use

Find the process listening on port 5173:

```powershell
Get-NetTCPConnection -LocalPort 5173 -State Listen | ForEach-Object { Get-CimInstance Win32_Process -Filter "ProcessId = $($_.OwningProcess)" | Select-Object ProcessId, Name, CommandLine } | Format-List
```

If the client is already running in another terminal, there is no need to start a second one. After confirming that a process is a leftover from this project, stop it with `Stop-Process -Id <id>`, replacing `<id>` with its `ProcessId`, and restart the client. If the command reports no matching connections, port 5173 is free and the cause is something else.

## Project structure

- `server/src/config/` — database connection.
- `server/src/controllers/`, `server/src/routes/`, and `server/src/middleware/` — request handling, API routes, authentication, validation, and uploads.
- `server/src/models/` and `server/src/utils/` — database models and shared server utilities.
- `client/src/api/` — API request helpers.
- `client/src/components/`, `client/src/context/`, and `client/src/pages/` — shared components, authentication context, and pages.

## API overview

Authenticated routes require an `Authorization: Bearer <token>` header.

| Method | Path | Auth required | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | No | Report database connection health. |
| POST | `/api/auth/register` | No | Create an owner account. |
| POST | `/api/auth/login` | No | Sign in and receive a token. |
| GET | `/api/auth/me` | Yes | Get the current owner. |
| POST | `/api/items` | Yes | Create an item, optionally with a multipart photo. |
| GET | `/api/items` | Yes | List the owner's items and their new-report counts. |
| GET | `/api/items/:id` | Yes | Get an owned item. |
| PATCH | `/api/items/:id` | Yes | Update an owned item and optionally replace its photo. |
| DELETE | `/api/items/:id` | Yes | Delete an owned item, its reports, and its photo. |
| GET | `/api/items/:id/qr` | Yes | Get an owned item's QR target URL and PNG data URL. |
| GET | `/api/public/tags/:tagId` | No | Get the public item fields for a tag. |
| POST | `/api/public/tags/:tagId/reports` | No | Submit a finder report. |
| GET | `/api/reports` | Yes | List reports for owned items; supports `status`, `limit`, and `before` filters. |
| GET | `/api/reports/unread-count` | Yes | Count new reports for owned items. |
| PATCH | `/api/reports/:id` | Yes | Change a report's status. |
| DELETE | `/api/reports/:id` | Yes | Delete a report for an owned item. |

## Known limitations and trade-offs

- The app is not deployed yet.
- Rate limits and email cooldowns are in memory and apply per server process. The unread-report cap also uses an in-process lock and is not a distributed guarantee.
- Item and report deletion is not transactional; concurrent submissions or failures can leave orphaned reports.
- The client stores its JWT in `localStorage`.
- Photos use local disk storage in `server/uploads/`. A production deployment needs durable object storage; the default Ethereal email provider is for development, so real delivery needs an SMTP or other email service.
- Notification failures do not fail report submission, and the five-minute per-item cooldown can suppress notification emails for later reports.
- There is no automated test suite; behavior has been verified with manual testing and scripted API checks.

## Screenshots

<img width="717" height="574" alt="image" src="https://github.com/user-attachments/assets/2bfcf42b-b2a0-4dbc-8efb-f0490841ef03" />
<img width="1245" height="573" alt="image" src="https://github.com/user-attachments/assets/6bb17e93-417d-4310-ac46-65cc3187110a" />
<img width="1242" height="561" alt="image" src="https://github.com/user-attachments/assets/940b9495-4b87-4055-a123-ee90a4777e0a" />



## Future improvements

- Ownership transfer.
- Regional language support.
- Deployment.

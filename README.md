# Shri Seth Ji Cab Services

A responsive cab showcase website with an owner-only dashboard. Customers can browse/search active cab listings, see per-kilometre rates and request availability by going to the contact section. The owner can manage vehicle models, rates, photos, descriptions, visibility, featured listings, welcome text, festival/hero image and contact details.

## Features

- Premium black / ivory / saffron visual identity using the supplied Shri Seth Ji logo (`public/logo.jpg`).
- Responsive customer homepage, fleet search, cab cards and contact section.
- Availability CTA scrolls to contact details; optional WhatsApp contact link.
- Owner dashboard at `/admin` with username, password and DOB verification.
- Add, edit, hide/show and delete cab listings; upload vehicle and homepage images.
- JSON data persistence and local image uploads. Deploy on a host with a persistent disk/volume.
- Password and DOB are stored as bcrypt hashes, not plaintext. Admin auth uses an HttpOnly, SameSite cookie and an eight-hour signed session.

## Requirements

- Node.js 20+
- npm

## Run locally

```bash
npm install
cp .env.example .env
```

Edit `.env` and set `INITIAL_ADMIN_PASSWORD` and `INITIAL_ADMIN_DOB` temporarily to the values you want to use. Keep `ADMIN_USERNAME=sethji80` if you want that username. Set `JWT_SECRET` to a random string of at least 32 characters. Then run:

```bash
npm run setup-admin
```

The setup script creates bcrypt hashes in `.env`. Remove the temporary `INITIAL_ADMIN_PASSWORD` and `INITIAL_ADMIN_DOB` entries from `.env` after running it. Never commit `.env`.

Start the website:

```bash
npm start
```

Open `http://localhost:3000` for customers and `http://localhost:3000/admin` for the owner.

## Deployment

1. Push this folder to a private or public GitHub repository. Do not commit `.env`, uploaded customer/owner images, or `data/store.json`.
2. Choose a Node.js host that supports a persistent disk (for example, a VPS or a persistent-volume app service). A fully ephemeral/serverless host is not suitable for this JSON/local-upload setup.
3. Build/install command: `npm install`; start command: `npm start`.
4. Configure environment variables on the host: `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `ADMIN_DOB_HASH`, `JWT_SECRET`, `NODE_ENV=production`, `COOKIE_SECURE=true`, `PORT` (if required), `DATA_FILE`, and `UPLOAD_DIR`.
5. Generate password and DOB hashes securely using `npm run setup-admin` in a trusted local environment, then copy only the resulting hashes to your host's environment settings. Do not place raw password or DOB in source code or GitHub.
6. Attach a persistent disk and set `DATA_FILE` and `UPLOAD_DIR` to locations on that disk. Back up both regularly.
7. Enable HTTPS before setting `COOKIE_SECURE=true`.

## Admin login details

- Username: `sethji80`
- Password: use the password you set locally in `.env` before running `npm run setup-admin`.
- DOB verification: use the date you set in `INITIAL_ADMIN_DOB`, in `DD/MM/YYYY` format.

For security, the password and DOB supplied in the chat are not hard-coded into this repository. Since a password was shared in a chat, change it to a fresh unique password before deploying. A date of birth is not a strong second factor; use an authenticator app or passkey for production-grade protection if available.

## Editing the initial content

The first launch creates `data/store.json` with example vehicles and editable sample rates. Replace sample data, prices, phone number and contact name in the owner dashboard before publishing. The sample prices and phone number are placeholders, not confirmed business rates or contact details. Upload your own cab photographs and festival banners through the dashboard.

## Notes

- The app stores data in a JSON file and uploaded images in `uploads/`; ensure both paths are on persistent storage and backed up.
- Only JPG, PNG and WebP uploads up to 5 MB are accepted.
- For production with multiple server instances, replace the JSON store with a shared database and object storage.
- Set a real public phone and WhatsApp number in the admin dashboard. If WhatsApp is left blank, the button is hidden.

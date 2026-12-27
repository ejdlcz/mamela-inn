<div align="center">

<img src="src/assets/logo.png" alt="Mamela's Inn logo" width="220">

# Mamela's Inn — Front Desk and Owner Console

**Property management system for Mamela's Inn, Kiamba, Sarangani**<br>
A web app for running the front desk, reservations and records of a small inn.

![React](https://img.shields.io/badge/Library-React-61DAFB) ![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6) ![Supabase](https://img.shields.io/badge/Database-Supabase-3ECF8E) ![Tailwind](https://img.shields.io/badge/Styling-Tailwind-06B6D4)

[Overview](#overview) · [Screenshots](#screenshots) · [Features](#features) · [Roles](#roles-and-access) · [Quick start](#quick-start)

</div>

## Overview

This app replaces a paper logbook at the front desk. Staff see every room at a glance, check guests in and out and take reservations. The owner also gets the ledger, reports and settings.

### Objectives

- Keep room status and guest stays in one searchable place.
- Make overdue stays and upcoming reservations easy to notice.
- Separate what front desk staff and the owner can do.

## Screenshots

| <img src="docs/screenshots/login.png" alt="Sign in"><br>**Sign in** | <img src="docs/screenshots/front-desk.png" alt="Front desk"><br>**Front desk** |
|:---:|:---:|
| <img src="docs/screenshots/ledger.png" alt="Master ledger"><br>**Master ledger** | <img src="docs/screenshots/settings.png" alt="Admin settings"><br>**Admin settings** |

## Features

| Module | Capabilities |
|---|---|
| Accounts | One sign-in page, owner and staff roles, owner-only account management |
| Front desk | Room grid with live countdowns, check-in and check-out |
| Reservations | Advance bookings, booking calendar, cancellations with reason and refund |
| Overstays | Grace period, overdue marking and automatic check-out |
| Records | Master ledger, reports and Excel export |
| Settings | Rooms, rates, grace period and report emails |
| Display | Day and night modes; works on phones, tablets and computers |

## Roles and access

| Action | Owner | Staff |
|---|:---:|:---:|
| Check in, check out and reserve | Yes | Yes |
| Ledger and reports | Yes | No |
| Admin settings | Yes | No |
| Manage user accounts | Yes | No |

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

**Local mode** (no database) saves data in your browser only. Demo accounts for local mode: `owner` / `123` and `staff` / `staff123`.

**With Supabase**, copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Apply the files in `supabase/migrations/` in order, deploy the `manage-users` function, and create your first owner account. Never commit keys or passwords.

```bash
npm test
npm run build
```

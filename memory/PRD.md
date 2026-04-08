# Livegood Fundraiser Enrollment System - PRD

## Problem Statement
Build a system for an affiliate direct selling business (Livegood) to enroll fundraisers from all walks of life who can generate funds for their causes by supporting and selling health supplements.

## User Personas
1. **Admin (Platform Owner)** - hello@alignedwellnessco.space - Manages fundraisers, approves registrations, tracks earnings
2. **Fundraiser** - Organizations/individuals raising funds for their causes

## Core Requirements

### Implemented ✅
- Fundraiser registration portal (free enrollment)
- Dashboard to track enrolled fundraisers and their causes
- Earnings/commission tracking for fundraisers
- Admin panel to manage all fundraisers
- Both admin and fundraiser self-service portals
- JWT-based authentication with email/password
- Google OAuth social login integration
- Email notifications (configured, requires Resend API key)
- **Referral tracking system** - Fundraisers earn $10 per approved referral

### Architecture
- **Backend**: FastAPI (Python) with MongoDB
- **Frontend**: React with Tailwind CSS, Shadcn UI, Framer Motion
- **Auth**: JWT tokens in httpOnly cookies + Google OAuth via Emergent Auth

### Referral System
- Each fundraiser gets a unique referral code (e.g., JOHN1A2B3C)
- Shareable link: /register?ref=CODE
- When referred user registers, they're linked to referrer
- When admin approves the referred user, referrer automatically earns $10 bonus
- Fundraisers can track referrals in their dashboard

### Key Endpoints
- POST /api/auth/register - Fundraiser registration (supports referral_code)
- POST /api/auth/login - Email/password login
- POST /api/auth/session - Google OAuth callback
- GET /api/fundraisers - List all fundraisers (admin)
- PUT /api/fundraisers/{id} - Update/approve fundraiser (triggers referral bonus)
- POST /api/earnings - Add earnings (admin)
- GET /api/stats/admin - Admin dashboard stats
- GET /api/referral-stats/{user_id} - Referral stats for fundraiser
- GET /api/referrals/{user_id} - List of referrals made

## What's Been Implemented (April 8, 2026)
- ✅ Landing page with hero, stats, how-it-works, benefits sections
- ✅ Fundraiser registration with organization and cause description
- ✅ Login page with email/password and Google OAuth options
- ✅ Admin dashboard with stats, pending approvals, earnings management
- ✅ Fundraiser dashboard with earnings history and profile management
- ✅ Approval workflow for fundraisers
- ✅ Commission/earning tracking system
- ✅ Referral tracking system with $10 bonus per approved referral
- ✅ Referral code sharing (copy code, share link)

## Prioritized Backlog

### P0 (Critical)
- All core features implemented

### P1 (Important)
- Configure Resend API key for live email notifications
- Add password reset flow UI

### P2 (Nice to Have)
- Email templates for notifications
- Bulk approval for fundraisers
- Export earnings to CSV
- Product catalog integration with Livegood

## Test Credentials
- Admin: hello@alignedwellnessco.space / Admin123!

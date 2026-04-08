# Livegood Fundraiser Enrollment System - PRD

## Problem Statement
Build a system for an affiliate direct selling business (Livegood) to enroll fundraisers from all walks of life who can generate funds for their causes by supporting and selling health supplements.

## User Personas
1. **Admin (Platform Owner)** - Manages fundraisers, approves registrations, tracks earnings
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

### Architecture
- **Backend**: FastAPI (Python) with MongoDB
- **Frontend**: React with Tailwind CSS, Shadcn UI, Framer Motion
- **Auth**: JWT tokens in httpOnly cookies + Google OAuth via Emergent Auth

### Key Endpoints
- POST /api/auth/register - Fundraiser registration
- POST /api/auth/login - Email/password login
- POST /api/auth/session - Google OAuth callback
- GET /api/fundraisers - List all fundraisers (admin)
- PUT /api/fundraisers/{id} - Update/approve fundraiser
- POST /api/earnings - Add earnings (admin)
- GET /api/stats/admin - Admin dashboard stats

## What's Been Implemented (April 8, 2026)
- ✅ Landing page with hero, stats, how-it-works, benefits sections
- ✅ Fundraiser registration with organization and cause description
- ✅ Login page with email/password and Google OAuth options
- ✅ Admin dashboard with stats, pending approvals, earnings management
- ✅ Fundraiser dashboard with earnings history and profile management
- ✅ Approval workflow for fundraisers
- ✅ Commission/earning tracking system

## Prioritized Backlog

### P0 (Critical)
- All core features implemented

### P1 (Important)
- Configure Resend API key for live email notifications
- Add password reset flow UI
- Fundraiser earnings withdrawal tracking

### P2 (Nice to Have)
- Email templates for notifications
- Bulk approval for fundraisers
- Export earnings to CSV
- Referral tracking between fundraisers
- Product catalog integration with Livegood

## Test Credentials
- Admin: admin@livegoodfundraisers.com / Admin123!

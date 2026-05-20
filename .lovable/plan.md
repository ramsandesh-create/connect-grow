
## Goal
A premium VC-feel platform where founders publish pitches and investors browse, signal interest, and leave structured feedback. End-to-end loop must work: profile → discover → mutual interest → feedback.

## V1 scope (lean, both sides)

**Auth & roles**
- Email/password + Google sign-in via Lovable Cloud
- Role chosen at signup: `FOUNDER` or `INVESTOR`
- Roles stored in a separate `user_roles` table (security best practice), checked via a `has_role()` SECURITY DEFINER function in RLS policies

**Founder side**
- Create/edit profile: company, sector, stage, ask amount, min check size
- Add pitch videos (URL-based for v1 — paste a Loom/YouTube/Vimeo link; native upload deferred)
- Each video has an access level: `PUBLIC` / `INVESTOR_ONLY` / `NDA_PROTECTED`
- Dashboard: see who viewed each pitch, view count, mutual matches

**Investor side**
- Create/edit profile: ticket size min/max, stage focus, sector focus
- Discover feed: list of founders, ranked by match score (the algorithm from your code: 40% stage / 30% check size / 20% sector / 10% reserved)
- Filter by sector & stage
- Pitch detail page: watch video (respecting access level), signal interest, leave structured feedback (tags + 0–100 rating)

**Shared**
- Mutual interest flow: when both sides signal interest → status flips to `MUTUAL_INTEREST` and a "Matches" tab unlocks
- Video views logged to an audit table with IP + timestamp + watermark string
- Feedback metrics page masks aggregates until ≥5 unique views (anti-ghosting threshold from your spec)

## Tech mapping (Express+Prisma → Lovable stack)

| Your code | Lovable equivalent |
|---|---|
| Express routes | TanStack Start server functions (`createServerFn`) under `src/lib/*.functions.ts` |
| `authenticateJWT` middleware | `requireSupabaseAuth` middleware (built in) |
| Prisma schema | Postgres tables via Lovable Cloud migrations |
| `Role` enum on User | Separate `user_roles` table + `app_role` enum |
| `MatchStatus`, `AccessLevel` enums | Postgres enums |
| `calculateMatchScore` | Pure TS util in `src/lib/matching.ts`, called in a server fn |
| Webhook hook ("match.created") | Out of scope for v1 — can layer in later |
| `req.ip` watermark | Read via `getRequest()` in server fn |

## Database tables (Lovable Cloud / Postgres)

- `profiles` (id = auth.users.id, email, display_name, created_at)
- `user_roles` (user_id, role: 'founder' | 'investor' | 'admin')
- `founder_profiles` (user_id, company_name, sector, stage, ask_amount, min_check_size)
- `investor_profiles` (user_id, ticket_size_min, ticket_size_max, stages_focus[], sectors_focus[])
- `pitch_videos` (id, founder_id, title, video_url, access_level, created_at)
- `video_audit_logs` (id, video_id, viewer_id, ip_address, timestamp)
- `match_signals` (id, sender_id, receiver_id, status, timestamps, unique(sender, receiver))
- `structured_feedback` (id, video_id, reviewer_id, tags[], rating 0–100, created_at)

All tables get RLS:
- Profiles: read by anyone authenticated, write only by owner
- Founder/investor profiles: read by authenticated, write only by owner
- Pitch videos: read filtered by access_level + role; write only by owning founder
- Audit logs: insert by viewer, read only by the video's founder
- Match signals: read/write only if you're sender or receiver
- Feedback: insert by investor; aggregated read only after 5+ unique views

## Routes / pages

```
src/routes/
  index.tsx                          public landing (hero, "How it works", role-pick CTA)
  login.tsx                          email/password + Google
  signup.tsx                         role selection during signup
  _authenticated.tsx                 auth guard layout
  _authenticated/onboarding.tsx      complete founder OR investor profile
  _authenticated/dashboard.tsx       redirects to role-specific dashboard
  _authenticated/founder/index.tsx   founder dashboard (pitches, viewers, matches)
  _authenticated/founder/pitch.new.tsx
  _authenticated/founder/pitch.$id.tsx (metrics + feedback aggregates)
  _authenticated/investor/index.tsx  discover feed with match scores
  _authenticated/investor/founder.$id.tsx (founder + pitches detail)
  _authenticated/matches.tsx         mutual-interest list (shared)
  _authenticated/settings.tsx        edit profile
```

## Design direction (Noir & Gold)

- Background `#0d0d0d`, surfaces `#1a1a1a`, gold accent `#c9a84c`, soft gold `#f0d78c`
- Display font: **Cormorant Garamond** (editorial gold-leaf feel) for headings
- Body: **Inter** for UI density
- Subtle gold gradients on hero CTAs and match-score badges
- Thin gold hairlines as dividers, very restrained motion (slow fade-in on cards, no bouncy effects)
- Match score shown as a circular gold meter on each founder card

## Out of scope for v1 (will note in code, layer in later)
- Native video upload / transcoding (use URL embeds)
- Real NDA flow (gate is placeholder)
- Webhooks / notifications
- Geographic profiling (the remaining 10% in the score)
- Admin role + tools
- Real-time chat after mutual match

## Build order
1. Enable Lovable Cloud
2. Migrations: enums, tables, RLS policies, `has_role()` function
3. Design system (Noir & Gold tokens, fonts) + landing page
4. Auth (login/signup with role selection) + onboarding
5. Founder dashboard + pitch CRUD
6. Investor discover feed + match scoring + founder detail + interest signal
7. Pitch detail view: gated video, audit logging, feedback form, masked metrics
8. Mutual matches page
9. Polish + SEO meta per route

This is a substantial v1 — I'll do it in one pass but flag in the response what's working end-to-end vs what's stubbed.

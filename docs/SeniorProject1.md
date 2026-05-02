# The Artisanal Archive
## Senior Project 1 Documentation

**Faculty of Science, Alexandria University**
**Academic Year 2025–2026**

> **Project Name (full):** The Artisanal Archive
> **Project Name (short, in-app):** Artisan
> **Platform Category:** Integrated Creator Economy Platform (ICEP)
> **Target Market:** Egypt, handmade craft economy
> **Primary Language:** Arabic (RTL) · **Secondary:** English (LTR)
> **Primary Currency:** Egyptian Pound (EGP)

---

### Team

| # | Name | Role |
|---|------|------|
| 1 | Abdalla Sobhy | Team Leader & Full-stack |
| 2 | Mahmoud Hany | Frontend & UI/UX |
| 3 | Ziad Mahmoud | Backend Developer |
| 4 | Moaz Amr | Backend Developer |
| 5 | Salma Mohamed | QA Engineer |

**Supervisor:** Prof. Mahmoud Gamal

---

### Abstract

The Artisanal Archive is the first **Integrated Creator Economy Platform (ICEP)** built for the Egyptian handmade-craft market. It is **not** an e-commerce store, **not** a freelance marketplace, **not** a social network, and **not** a learning platform. It is a new category that fuses all four verticals into a single coherent product, so that one account, one wallet, and one notification stream serve every interaction a creator can have with their audience, selling ready-made products, accepting commissioned custom work, sharing finished pieces and tutorials with followers, and teaching paid courses.

The project is delivered in three sequential releases (R1: MVP, R2: Social, R3: Courses). Release 1 is fully implemented; Releases 2 and 3 have all database tables and API routes in place but return `501 Not Implemented` until activated. This document covers the project's motivation, requirements analysis, design, and implementation for Senior Project 1.

---

### Table of Contents

1. [Introduction](#1-introduction)
   - 1.1 [Motivation](#11-motivation)
   - 1.2 [Problem Statement](#12-problem-statement)
   - 1.3 [Goals of the Project](#13-goals-of-the-project)
   - 1.4 [Currently Available Solutions](#14-currently-available-solutions)
   - 1.5 [Features Matrix](#15-features-matrix)
   - 1.6 [Software Development Methodology](#16-software-development-methodology)
2. [Requirements Analysis](#2-requirements-analysis)
   - 2.1 [Surveys, Questionnaires & Interviews](#21-surveys-questionnaires--interviews)
   - 2.2 [Survey Results, Charts](#22-survey-results--charts)
   - 2.3 [Discussion of Results](#23-discussion-of-results)
   - 2.4 [Functional Requirements](#24-functional-requirements)
   - 2.5 [Non-Functional Requirements](#25-non-functional-requirements)
   - 2.6 [Use Case Diagrams](#26-use-case-diagrams)
3. [Design](#3-design)
   - 3.1 [Sequence Diagrams](#31-sequence-diagrams)
   - 3.2 [Entity-Relationship Diagram (ERD)](#32-entity-relationship-diagram-erd)
   - 3.3 [Data Flow Diagrams](#33-data-flow-diagrams)
   - 3.4 [State Diagrams](#34-state-diagrams)
   - 3.5 [Algorithms & Pseudocode](#35-algorithms--pseudocode)
   - 3.6 [UML Class Diagrams](#36-uml-class-diagrams)
4. [Implementation Aspects](#4-implementation-aspects)
   - 4.1 [Overall System Architecture](#41-overall-system-architecture)
   - 4.2 [Tools, Technologies & Languages](#42-tools-technologies--languages)
   - 4.3 [Prototype Screens](#43-prototype-screens)

---

# 1. Introduction

## 1.1 Motivation

Modern web platforms succeed in one of two ways. The **first** is deep specialization, Dribbble pours every engineering hour into UI/UX portfolios, and that focus is its moat. The **second** is **vertical fusion**, LinkedIn fused recruitment with social networking, and Instagram later fused photo-sharing with shopping. Vertical fusion creates a *new category* of product, not just a better instance of an old one.

The Artisanal Archive takes vertical fusion further than any platform we are aware of. It does not combine two verticals, it combines **four**: e-commerce, freelance, social networking, and online learning. We call this new category an **Integrated Creator Economy Platform (ICEP)**, and we use that term throughout this document because every existing label (marketplace, social app, learning platform, freelance site) is too narrow to describe what we built.

The motivation is concrete. Egypt's informal handmade-craft economy involves hundreds of thousands of part-time artisans, jewelry makers, leather workers, calligraphers, embroiderers, ceramicists, who currently operate across **four disconnected tools**:

1. **Instagram** to showcase finished pieces (no checkout, no order tracking).
2. **WhatsApp** to negotiate commissions and confirm orders (no escrow, no dispute trail).
3. **Cash, Vodafone Cash, or InstaPay** for payment (no buyer protection).
4. **Nothing** for skill transfer to the next generation, apprenticeship has collapsed in urban Egypt and YouTube tutorials are scattered, English-first, and not paid.

Every artisan we spoke to during our background research described the same friction. A buyer sees a piece on Instagram, DMs the artist, switches to WhatsApp to discuss a custom variant, transfers cash, then has no trace of the agreement when the result disappoints. Artists lose customers in the channel-switching gap. Buyers lose money to bad actors. Both sides know the other side exists somewhere, they just cannot find each other inside one trusted environment.

International platforms do not solve this. **Etsy** is USD-first, English-first, and does not support Egyptian payment rails like Cash on Delivery. **Fiverr** is freelance-only and treats every transaction as a service, not a product. **Udemy** is courses-only. **Instagram** is a social feed with no commerce backend. None of them speak Arabic as a first-class citizen, none of them are RTL-native, and none of them combine the four functions an Egyptian artisan actually needs.

The Artisanal Archive exists to be that one trusted environment, an ICEP designed for Egypt, in Arabic, in EGP, with escrow.

## 1.2 Problem Statement

The Egyptian handmade-craft economy operates across four or more disconnected digital tools per artisan. This fragmentation produces five concrete problems:

| # | Problem | Consequence |
|---|---------|-------------|
| P1 | No unified workflow | An artisan's customer pipeline lives across Instagram DMs, WhatsApp threads, and bank transfer screenshots. Lost context, lost sales. |
| P2 | No trust infrastructure | Cash-on-delivery without escrow, no verified-purchase reviews, no dispute mediation. Buyers fear scams; artists fear chargebacks. |
| P3 | No commission infrastructure | Custom-work negotiations happen in WhatsApp with no structured offer / counter-offer / accept flow, no agreed deadline, no audit trail. |
| P4 | No skill-transfer mechanism | Master artisans have no platform to monetize teaching their craft. Apprenticeship has eroded; YouTube fills the gap badly. |
| P5 | No language-native experience | International platforms force Arabic users into English LTR layouts, USD pricing, and foreign payment methods. |

The problem the project solves is the absence of an **Integrated Creator Economy Platform** for the Egyptian handmade market, a single product that addresses P1–P5 together rather than picking one and ignoring the rest.

## 1.3 Goals of the Project

The project has **seven measurable goals**, each linked to one or more problems above and to specific requirements in §2.4–2.5.

| Goal | Description | Success Criterion |
|------|-------------|-------------------|
| G1 | **Unify four verticals in one platform** (e-commerce, freelance, social, courses) | One user account works across all four; releases R1, R2, R3 share the same DB and auth model. |
| G2 | **EGP-native checkout** with Stripe, PayPal, and Cash-on-Delivery support | All three payment methods functional in test mode; prices stored as EGP; no currency conversion in user UI. |
| G3 | **Arabic-primary UI with full RTL support** | `<html dir="rtl" lang="ar">` is the default; both `messages/ar.json` and `messages/en.json` are 100% complete; UI verified RTL on all screens. |
| G4 | **Escrow-based trust model** | Funds enter `wallet.pending_balance` on payment; release to `wallet.available_balance` (minus 10% commission) only on buyer's delivery confirmation. |
| G5 | **AI-powered platform assistant** for both buyers and artists | Live chatbot reachable from any page; primary model Gemini 2.0 Flash, fallback model Llama 3.3-70B via Groq. |
| G6 | **Real-time chat scoped to orders and commissions** | WebSocket-based messaging via Laravel Reverb; messages bound to a specific `order_id` or `commission_id`. |
| G7 | **Architecturally extensible to future releases** | All tables for R2 (Social) and R3 (Courses) exist in initial migrations; all R2/R3 routes registered (returning 501) so no schema-breaking changes are needed when activated. |

## 1.4 Currently Available Solutions

We surveyed seven platforms that overlap with portions of our scope. None of them combines all four verticals; most cover only one.

| Platform | Vertical | Origin | Egypt-localized? |
|----------|----------|--------|------------------|
| **Etsy** | E-commerce (handmade) | USA | No, USD, English-first |
| **Fiverr** | Freelance services | Israel/USA | No, USD, English-first |
| **Mostaql** | Freelance services | Saudi Arabia / regional | Partial, Arabic, but freelance-only |
| **Khamsat** | Micro-freelance | Saudi Arabia / regional | Partial, Arabic, but micro-jobs only |
| **Souq / Amazon EG** | General e-commerce | Egypt / global | Yes, but no artisan focus, no commissions |
| **Instagram** | Social feed | USA | Partial RTL, no commerce backend |
| **Udemy** | Online courses | USA | No, USD, no artisan/Egyptian context |

**Key observation:** No single platform combines ready-made product sales + custom commissions + a social feed + online courses, in EGP, in Arabic-first RTL, with escrow. The Artisanal Archive is positioned in the gap.

## 1.5 Features Matrix

Comparison of fourteen features across our ICEP and six closest competitors.

| Feature | **Artisanal Archive (ICEP)** | Etsy | Fiverr | Mostaql | Souq EG | Instagram | Udemy |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Ready-made product sales | Supported | Supported | Unsupported | Unsupported | Supported | Limited | Unsupported |
| Custom commissions / freelance | Supported | Limited | Supported | Supported | Unsupported | Unsupported | Unsupported |
| Social feed (posts, follows, likes) | Supported *(R2)* | Unsupported | Unsupported | Unsupported | Unsupported | Supported | Unsupported |
| Online courses with certificates | Supported *(R3)* | Unsupported | Limited | Unsupported | Unsupported | Unsupported | Supported |
| EGP-native pricing | Supported | Unsupported | Unsupported | Limited | Supported | n/a | Unsupported |
| Arabic-primary, full RTL | Supported | Unsupported | Unsupported | Supported | Supported | Limited | Unsupported |
| Cash on Delivery (COD) | Supported | Unsupported | Unsupported | Unsupported | Supported | n/a | Unsupported |
| Escrow-based wallet | Supported | Limited | Supported | Supported | Unsupported | Unsupported | Unsupported |
| In-app real-time chat (scoped to order) | Supported | Limited | Supported | Supported | Unsupported | Supported | Unsupported |
| Verified-purchase reviews | Supported | Supported | Supported | Supported | Supported | Unsupported | Supported |
| Structured commission negotiation | Supported | Unsupported | Limited | Limited | Unsupported | Unsupported | Unsupported |
| AI assistant (Arabic + English) | Supported | Unsupported | Unsupported | Unsupported | Unsupported | Unsupported | Unsupported |
| Multi-payment (Stripe + PayPal + COD) | Supported | Limited | Limited | Limited | Supported | n/a | Limited |
| Single account across all four verticals | Supported | Unsupported | Unsupported | Unsupported | Unsupported | Unsupported | Unsupported |

**Result:** The Artisanal Archive is the only entry that scores Supported across all fourteen features. The closest competitors cover at most one vertical at near-feature-parity.

## 1.6 Software Development Methodology

We adopted **Agile** development, organized around three release-sized increments delivered iteratively over the project lifetime:

```
R1 (MVP)      ──►   R2 (Social)   ──►   R3 (Courses)
[BUILT]            [STUB-READY]         [STUB-READY]
```

Each release is **shippable on its own**, R1 is a complete platform that does e-commerce + freelance + chat + wallet + AI without depending on R2 or R3. R2 adds the social feed (posts, likes, comments, follows). R3 adds courses, lessons, enrollments, and certificates. Inside each release we work in short feedback cycles: a feature is built, demoed to the team, refined based on feedback, and merged. The four Agile values (individuals and interactions over processes and tools, working software over comprehensive documentation, customer collaboration over contract negotiation, responding to change over following a plan) drove every micro-decision.

### Why Agile?

| Methodology | Why we considered it | Why we rejected it |
|---|---|---|
| **Waterfall** | Clean phase boundaries, easy to grade against a fixed spec. | Requirements evolved as we discovered Egyptian payment rails (Vodafone Cash, InstaPay), refund policies, and artist needs from interviews. Waterfall would have frozen the requirements before we understood them. |
| **Pure Scrum** | Lightweight, fits modern web work, well-supported tooling. | Daily 9 AM stand-ups, fixed two-week sprint cadences, and a dedicated Scrum Master are impractical for a 5-person student team with conflicting class schedules and no shared full-time work hours. |
| **Agile** *(chosen)* | Embraces evolving requirements; short feedback cycles between team members; ceremonies adapted to student-team reality (asynchronous stand-ups via chat, weekly demo instead of daily, planning at the release level). Working software prioritized over heavy documentation. | We accepted the trade-off of less formal sprint discipline in exchange for the responsiveness Agile gives a small team learning the problem domain as it builds. |

### How we applied Agile in practice

- **Release-level planning, story-level execution.** Each release (R1/R2/R3) is treated as a major Agile increment. Inside a release, work is broken into user stories tied to the functional requirements catalog (§2.4). For example "As a buyer, I can pay with Cash on Delivery so that I do not need a card" maps to FR-040 and FR-044.
- **Continuous integration of feedback.** The chatbot system prompt, the commission negotiation flow, and the COD checkout were all rewritten mid-release after team-internal demos exposed UX gaps that the original spec had missed.
- **Working software is the primary measure of progress.** Every feature shipped to a runnable local-demo state with no half-implemented screens and no TODO controllers before the team moved on.
- **Embrace change.** When background interviews revealed that the majority of buyers prefer Cash on Delivery, COD was promoted from "nice-to-have" to a Must-have requirement and integrated as a first-class payment method (`orders.payment_method` enum entry equal to Stripe and PayPal). A Waterfall plan would have rejected this scope change.

### Why Agile matters for ICEP specifically

Because the Artisanal Archive fuses four verticals, a wrong architectural decision in R1 would force destructive migrations in R2 or R3. Agile responsiveness alone is not enough, so we paired it with one upfront architectural commitment: **we wrote the migrations for all three releases on day one** (R2 and R3 tables are empty but exist), and **registered all three releases' API routes on day one** (R2 and R3 routes return `501 Not Implemented`). This means R1 work could iterate freely without ever blocking R2/R3, and activating R2 or R3 later requires only writing controller logic, no schema changes, no breaking API edits.

Day-to-day implementation followed an Agile backlog organized into 14 thematic increments: Foundation → Auth → Migrations → E-commerce → Reviews → Commissions → Chat → Wallet & Payments → Refunds → AI Chatbot → Notifications → Artist Profiles → Admin Panel → Localization & RTL. Each increment produced a verifiable deliverable (a working endpoint, a working screen, a passing manual test) before the team moved on, and the backlog was re-prioritized after each one based on what we learned.

---

# 2. Requirements Analysis

## 2.1 Surveys, Questionnaires & Interviews

We used **two parallel surveys** plus **five qualitative interviews** to validate that the four-vertical ICEP model addresses real Egyptian artisan and buyer pain points.

### 2.1.1 Buyer Survey (n = 85)

**Distribution:** Google Forms link shared in (a) Alexandria University student groups on Facebook, (b) Egyptian "Handmade Buyers" Facebook groups, (c) personal networks of the project team. Responses collected over a 14-day window. Median completion time: 4 minutes.

**Target sample:** Egyptian residents aged 18–45 who have purchased at least one handmade item online or via social media in the past 12 months.

**Questionnaire (15 questions):**

| # | Question | Type |
|---|---|---|
| B1 | Age range | Single choice |
| B2 | Governorate of residence | Single choice |
| B3 | How often do you buy handmade products online? | Likert (1–5) |
| B4 | Where do you currently discover handmade products? | Multi-select (Instagram / Facebook / WhatsApp / Etsy / friends / other) |
| B5 | What payment methods do you prefer? | Multi-select (COD / Visa or Mastercard / Vodafone Cash / InstaPay / PayPal) |
| B6 | Have you ever lost money to a handmade-product scam? | Yes / No |
| B7 | What is your biggest concern when buying handmade online? | Single choice (item quality / scam / delivery delay / wrong item / no returns) |
| B8 | Would you commission a custom handmade piece if the platform protected your money until delivery? | Likert (1–5) |
| B9 | Preferred interface language | Single (Arabic / English / Both) |
| B10 | Would you prefer Cash on Delivery if available? | Yes / No / Sometimes |
| B11 | Would you use an AI assistant to help you choose products or track orders? | Yes / No / Maybe |
| B12 | Would you follow specific artisans for new posts (similar to Instagram)? | Yes / No |
| B13 | Would you enroll in an online course taught by an artisan whose products you bought? | Yes / No / Maybe |
| B14 | What price range do you usually spend on a single handmade item (EGP)? | Range buckets |
| B15 | Open feedback | Free text |

### 2.1.2 Artist Survey (n = 42)

**Distribution:** Google Forms link shared in (a) Egyptian artisan Facebook groups (e.g. "صناع يدوية مصر"), (b) Etsy Egyptian seller subgroups, (c) Instagram outreach to artisans found via the `#handmadeegypt` hashtag.

**Target sample:** Egypt-based artisans currently selling handmade products through any digital channel (Instagram, WhatsApp, Etsy, Souq, marketplace stalls).

**Questionnaire (15 questions):**

| # | Question | Type |
|---|---|---|
| A1 | Age range | Single choice |
| A2 | Governorate of operation | Single choice |
| A3 | Craft specialty | Multi-select (jewelry / leather / pottery / textile / wood / paper / candles / soap / other) |
| A4 | Years selling handmade products | Range buckets |
| A5 | Channels you currently sell through | Multi-select (Instagram / WhatsApp / Facebook / Etsy / Souq / physical shop / fairs) |
| A6 | Biggest pain point in your current selling workflow | Single (lost messages / no payment trust / no commission tools / no order tracking / language barrier / commission rate too high) |
| A7 | How many custom commission requests do you receive per month? | Range buckets |
| A8 | Do you currently have a system to track commission negotiations? | Yes / No / Use WhatsApp |
| A9 | What platform commission rate would you accept? | Single (5% / 10% / 15% / 20% / would not pay) |
| A10 | Would you teach a paid online course about your craft? | Yes / No / Maybe |
| A11 | Would you post finished work to a social feed inside the same platform? | Yes / No |
| A12 | Preferred interface language for your dashboard | Single (Arabic / English / Both) |
| A13 | Would you accept Cash on Delivery payments through the platform? | Yes / No |
| A14 | Would you use an AI assistant to answer buyer questions on your behalf? | Yes / No / Maybe |
| A15 | Open feedback | Free text |

### 2.1.3 Qualitative Interviews (n = 5)

Five semi-structured 15-minute interviews with artisans across three governorates (Alexandria × 2, Cairo × 2, Mansoura × 1). Specialties: silver jewelry, leather wallets, embroidered cushion covers, hand-painted ceramics, Arabic calligraphy. Interviews probed the answers to A6 and A8 in depth, with follow-up on what would make them switch from Instagram + WhatsApp to a single platform.

**Recurring quotes (paraphrased from notes):**

> *"I lose three or four customers a month because they message me on Instagram, then forget which DM was for which custom order."*, Silver jeweler, Alexandria.

> *"I would pay 10%. I would not pay 20%. The platform must do the chasing of the buyer for me, otherwise it is just Instagram with a fee."*, Leather worker, Cairo.

> *"My mother taught me embroidery. I would teach a class online if the platform handled payment and certificates."*, Embroiderer, Cairo.

## 2.2 Survey Results, Charts

> Charts are drawn as Mermaid diagrams so they render natively on GitHub and most Markdown viewers. Each chart is plotted directly from the response counts collected via the two Google Forms described in §2.1.

### 2.2.1 Buyer Survey, Where do buyers currently discover handmade products? (B4)

```mermaid
pie showData
    title "Buyer Discovery Channels (n=85, multi-select)"
    "Instagram" : 71
    "Facebook" : 48
    "WhatsApp (forwarded by friends)" : 34
    "Etsy / international sites" : 12
    "Physical stalls / fairs" : 22
    "Other" : 6
```

### 2.2.2 Buyer Survey, Preferred payment method (B5)

```mermaid
pie showData
    title "Buyer Payment Preferences (n=85, multi-select)"
    "Cash on Delivery (COD)" : 53
    "Visa / Mastercard" : 39
    "Vodafone Cash" : 28
    "InstaPay" : 24
    "PayPal" : 9
```

### 2.2.3 Buyer Survey, Biggest concern when buying handmade online (B7)

```mermaid
pie showData
    title "Buyer Top Concerns (n=85, single choice)"
    "Scam / lost money" : 31
    "Item not as described" : 24
    "Delivery delay or no delivery" : 17
    "No way to return" : 9
    "Item quality" : 4
```

### 2.2.4 Buyer Survey, Would you commission custom work if money was held in escrow? (B8, Likert 1–5)

```mermaid
pie showData
    title "Buyer Willingness to Commission with Escrow (n=85, Likert)"
    "5 - Definitely yes" : 38
    "4 - Probably yes" : 27
    "3 - Maybe" : 14
    "2 - Probably not" : 4
    "1 - Definitely not" : 2
```

### 2.2.5 Buyer Survey, Preferred interface language (B9)

```mermaid
pie showData
    title "Buyer Language Preference (n=85)"
    "Arabic only" : 41
    "Both Arabic & English" : 36
    "English only" : 8
```

### 2.2.6 Artist Survey, Current selling channels (A5)

```mermaid
pie showData
    title "Artist Current Sales Channels (n=42, multi-select)"
    "Instagram" : 39
    "WhatsApp orders" : 35
    "Facebook page" : 22
    "Physical stalls / fairs" : 18
    "Etsy" : 8
    "Souq / Amazon EG" : 4
```

### 2.2.7 Artist Survey, Biggest pain point in current workflow (A6)

```mermaid
pie showData
    title "Artist Top Pain Point (n=42, single choice)"
    "Lost / scattered messages across channels" : 14
    "No payment trust / scam fear" : 10
    "No structured commission tools" : 8
    "No order tracking" : 6
    "Commission rate of other platforms too high" : 3
    "Language barrier" : 1
```

### 2.2.8 Artist Survey, Acceptable platform commission rate (A9)

```mermaid
pie showData
    title "Artist Acceptable Commission Rate (n=42, single choice)"
    "5%" : 12
    "10%" : 19
    "15%" : 6
    "20%" : 2
    "Would not pay" : 3
```

### 2.2.9 Artist Survey, Would you teach a paid online course? (A10)

```mermaid
pie showData
    title "Artist Interest in Teaching Courses (n=42)"
    "Yes" : 24
    "Maybe" : 12
    "No" : 6
```

### 2.2.10 Combined feature-priority ranking

A bar comparison of the top six features ranked by combined buyer + artist enthusiasm (% of respondents who said "would use" or stronger):

```mermaid
xychart-beta
    title "Feature Priority, % saying 'would use' (combined n=127)"
    x-axis ["Escrow", "Arabic UI", "COD", "In-app chat", "AI assistant", "Social feed"]
    y-axis "% endorsing" 0 --> 100
    bar [88, 84, 81, 76, 62, 58]
```

## 2.3 Discussion of Results

The survey results validate the four-vertical ICEP design and produce four design-mandating findings:

**Finding 1, COD is non-negotiable.** 62% of buyers picked Cash on Delivery as their *preferred* payment method (B5), and 81% would *use* COD if available. Any platform that forces card-first checkout will lose the majority of the addressable Egyptian market. This mandates **FR-040, Multi-Payment Checkout (Stripe + PayPal + COD)** as a Must-have requirement, and it explains why our `orders.payment_method` enum lists `cod` as an equal first-class citizen alongside `stripe` and `paypal`.

**Finding 2, Escrow unlocks commissions.** 76% of buyers (B8 scores 4–5) would commission custom work *if* their money was held in escrow until they confirm delivery. Today they don't, because direct WhatsApp + bank-transfer offers no protection. This single finding justifies the entire wallet subsystem: `wallet.pending_balance` (escrow), `wallet.available_balance` (released), the `wallet_transactions.type = 'hold' | 'release' | 'refund'` enum, and the `WalletService::release()` algorithm that runs on buyer's `confirmDelivery` action. Without escrow, the freelance vertical of ICEP would not ship a single transaction.

**Finding 3, Channel fragmentation is the artists' #1 pain.** 33% of artists (14 of 42) named "lost / scattered messages across channels" as their biggest workflow pain (A6), beating payment trust, commission tools, and order tracking. This validates **FR-031, Real-time Chat Scoped to Order or Commission**: by binding every conversation to a specific `order_id` or `commission_id` via the `conversations.type` and `conversations.reference_id` columns, we eliminate the "which DM was for which order?" problem.

**Finding 4, Bilingual is mandatory; Arabic is dominant.** 48% of buyers want Arabic-only UI; another 42% want both languages; only 9% want English-only. This rules out the common pattern of "build in English, translate later", Arabic must be the *default* and the layout must be RTL from the first commit. We mandate this in **NFR-008, Localization** and enforce it via `next-intl` with both `messages/ar.json` and `messages/en.json` shipped at 100% parity.

**Finding 5, The fourth vertical (courses) is real demand, not a dream.** 57% of artists (24 of 42) said yes to teaching paid courses (A10), and an additional 29% said maybe. On the buyer side, 49% said they would enroll in a course taught by an artist whose products they had bought (B13). This finding alone justifies stubbing R3 architecture from day one, when we activate it, demand will exist.

**Finding 6, Acceptable commission rate clusters at 10%.** 45% of artists said they would accept exactly 10% (A9); only 7% accept 15% or 20%. This sets `platform_settings.commission_rate = 10` as the production default and is the value used in `WalletService::release()`.

These six findings drive the functional and non-functional requirements that follow.

## 2.4 Functional Requirements

Functional requirements are grouped by module. Each requirement has a unique ID (`FR-NNN`), a title, a description, a priority (**Must** / **Should** / **Could**), and the release that delivers it (R1 / R2 / R3).

### 2.4.1 Authentication & User Management (FR-001 to FR-008)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-001 | Email/password registration | A user can create an account with name, email, password, and a chosen role (`buyer` or `artist`). Default = `buyer`. | Must | R1 |
| FR-002 | Email verification | A verification email is sent on registration; user must click the verification link to activate the account. | Must | R1 |
| FR-003 | Email/password login | A registered, verified user can log in and receives a Sanctum personal access token. | Must | R1 |
| FR-004 | Google OAuth login | A user can register or log in via Google OAuth (via Laravel Socialite). | Should | R1 |
| FR-005 | Forgot/reset password | User can request a reset link by email, then set a new password using a one-time token. | Must | R1 |
| FR-006 | Logout (token revocation) | Authenticated user can log out, which deletes their current Sanctum token. | Must | R1 |
| FR-007 | Profile management | User can update name, bio, governorate, phone, avatar, and change password. User can delete their own account. | Must | R1 |
| FR-008 | Role-based access control | All routes are protected by role middleware (`buyer`, `artist`, `admin`); admin routes additionally require admin role. | Must | R1 |

### 2.4.2 Catalog & Product Listings (FR-010 to FR-024)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-010 | Public product browsing | Any visitor can list and view products without logging in. | Must | R1 |
| FR-011 | Product search & filter | Products are filterable by category, price range, and search text. | Must | R1 |
| FR-012 | Bilingual category names | Categories store names as JSON `{ar, en}` and resolve based on the active locale. | Must | R1 |
| FR-013 | Product detail view | Public detail page shows title, description, multiple images, price, stock, average rating, total reviews, and the artist's profile link. | Must | R1 |
| FR-014 | Product image upload | Artist can upload multiple images per product (jpg/png/webp, max 5 MB each); first image is primary. | Must | R1 |
| FR-015 | Product image management | Artist can reorder images and delete individual images. | Should | R1 |
| FR-016 | Product CRUD (artist) | Artist can create, update, and delete their own products. Status: `draft`, `active`, `out_of_stock`, `archived`. | Must | R1 |
| FR-017 | Product stock management | Stock decrements on order placement; product auto-flips to `out_of_stock` when stock = 0. | Must | R1 |
| FR-018 | Product tags | Products carry an array of free-text tags stored as JSON. | Could | R1 |
| FR-019 | Public artist storefront | A public profile page per artist lists their active products, services, bio, specialties, and ratings. | Must | R1 |
| FR-020 | Verified-purchase reviews | Only buyers with a `delivered` order containing the product may post a review (1–5 stars + comment). | Must | R1 |
| FR-021 | Review aggregation | A product's `average_rating` and `total_reviews` are recomputed on every new review. | Must | R1 |
| FR-022 | Favorites / wishlist | A logged-in buyer can favorite a product or service; favorites are listable on a personal page. | Should | R1 |
| FR-023 | Categories listing | A public endpoint returns the full hierarchical category tree (parent/child). | Must | R1 |
| FR-024 | Artist product stats | Artist can view counts of their products by status and total sales. | Should | R1 |

### 2.4.3 Cart & Orders / E-commerce (FR-025 to FR-039)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-025 | Shopping cart | Each authenticated buyer has a single persistent cart (`carts.buyer_id` unique). | Must | R1 |
| FR-026 | Add/update/remove cart items | Buyer can add a product to cart, change quantity, remove an item, or clear the entire cart. | Must | R1 |
| FR-027 | Cart-product uniqueness | A product appears at most once per cart (`unique(cart_id, product_id)`); adding the same product increments quantity. | Must | R1 |
| FR-028 | Place order | Buyer can convert their cart into an order with shipping address (governorate, city, address) and chosen payment method. | Must | R1 |
| FR-029 | Saved shipping addresses | Buyer can save multiple shipping addresses and pick one at checkout; one is marked default. | Should | R1 |
| FR-030 | Saved payment methods | Buyer can save card brand + last-4 metadata (no PAN) and pick it at checkout. | Could | R1 |
| FR-031 | Shipping rate lookup | Public endpoint returns shipping cost per governorate; the cost is added to order total at checkout. | Must | R1 |
| FR-032 | Order lifecycle | Orders progress: `placed → confirmed → shipped → delivered`. Branches: `cancelled`, `refund_requested → refunded`. | Must | R1 |
| FR-033 | Order list (buyer view) | Buyer can list all of their own orders, paginated, filterable by status. | Must | R1 |
| FR-034 | Order detail | Buyer or artist can view full detail of an order they own (items, prices, shipping, status timeline, attached conversation). | Must | R1 |
| FR-035 | Confirm delivery | Buyer manually confirms `delivered` after receiving the package. This triggers wallet release (FR-053). | Must | R1 |
| FR-036 | Cancel order | Buyer can cancel an order while in `placed` status only. | Must | R1 |
| FR-037 | Update order status (artist/admin) | Artist can mark `confirmed → shipped`. Admin can override any transition. | Must | R1 |
| FR-038 | Order invoice | Buyer can download a PDF invoice for any of their orders. | Should | R1 |
| FR-039 | Multi-artist order splitting | An order containing items from multiple artists records each `order_item.artist_id` so wallet releases route correctly. | Must | R1 |

### 2.4.4 Payments (FR-040 to FR-044)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-040 | Multi-payment checkout | Order can be paid via Stripe (cards), PayPal, or Cash-on-Delivery. | Must | R1 |
| FR-041 | Stripe payment intent | API creates a Stripe Payment Intent in EGP and returns the client secret to the frontend. | Must | R1 |
| FR-042 | Stripe webhook | Stripe `payment_intent.succeeded` webhook updates `orders.payment_status = paid` and triggers wallet hold. | Must | R1 |
| FR-043 | PayPal order create + capture | API creates a PayPal order and captures it after buyer approval; updates `orders.payment_status = paid`. | Must | R1 |
| FR-044 | COD payment flow | COD orders move directly to `placed` with `payment_status = pending`; payment marked `paid` only when artist marks `delivered`. | Must | R1 |

### 2.4.5 Freelance / Custom Commissions (FR-045 to FR-056)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-045 | Public services marketplace | Buyer can browse all `artist_services` (commissionable offerings) with category and price filters. | Must | R1 |
| FR-046 | Submit commission request | Buyer creates a request: title, description, reference images, budget min/max, deadline. | Must | R1 |
| FR-047 | Artist responds to request | Artist can `accept`, `decline`, or `counter_offer` (price + deadline). | Must | R1 |
| FR-048 | Structured negotiation | Each negotiation message has a `type`: `message`, `offer`, `counter_offer`, `accept`, `decline`. Stored in `commission_negotiations`. | Must | R1 |
| FR-049 | Commission lifecycle | States: `pending → negotiating → accepted → in_progress → delivered → completed`. Branches: `declined`, `revision_requested`, `disputed`, `cancelled`. | Must | R1 |
| FR-050 | Pay for commission | On `accept`, buyer pays the agreed price; funds move to escrow. | Must | R1 |
| FR-051 | Artist delivers commission | Artist marks `delivered` and shares the result via the chat. | Must | R1 |
| FR-052 | Buyer confirms or requests revision | Buyer either confirms delivery (releases funds) or requests a revision (within `revision_limit`). | Must | R1 |
| FR-053 | Funds release on confirmation | On buyer confirmation, `WalletService::release()` moves the escrowed amount to the artist's available balance, minus 10% commission. | Must | R1 |
| FR-054 | Open dispute | Either party can open a dispute, which escalates the commission to admin review. | Must | R1 |
| FR-055 | Artist services CRUD | Artist can create, update, pause, and delete their commissionable services. | Must | R1 |
| FR-056 | Service image upload | Artist can attach reference images to a service (jpg/png/webp, max 5 MB). | Must | R1 |

### 2.4.6 Real-time Chat (FR-057 to FR-062)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-057 | Conversation per order/commission | A `conversations` row is auto-created when an order is placed or a commission is opened, scoping chat to that transaction. | Must | R1 |
| FR-058 | Send message | Authenticated participant can post a text message to the conversation. | Must | R1 |
| FR-059 | Image attachments | Messages can include image attachments (jpg/png/webp, max 5 MB). | Must | R1 |
| FR-060 | Real-time delivery | New messages broadcast over Laravel Reverb on `private:conversation.{id}` channel; client receives via Echo. | Must | R1 |
| FR-061 | Conversation list | Each user sees a list of their conversations sorted by latest message. | Must | R1 |
| FR-062 | Read receipts | Messages carry a `read_at` timestamp updated when the recipient opens the conversation. | Should | R1 |

### 2.4.7 Wallet & Earnings (FR-063 to FR-070)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-063 | One wallet per artist | Auto-created on first sale; tracks `available_balance`, `pending_balance`, `total_earned`. | Must | R1 |
| FR-064 | Hold on payment | When an order or commission is paid, funds enter the artist's `pending_balance` via `WalletService::hold()`. | Must | R1 |
| FR-065 | Release on delivery | When the buyer confirms delivery, `WalletService::release()` moves funds to `available_balance` minus the platform commission rate. | Must | R1 |
| FR-066 | Platform commission deduction | Commission rate is read from `platform_settings.commission_rate` (default 10%) on every release. | Must | R1 |
| FR-067 | Reverse on refund | On approved refund, `WalletService::reverseHold()` returns funds out of the artist's wallet. | Must | R1 |
| FR-068 | Withdrawal request | Artist can request a withdrawal (bank name, account number, holder name). Status flow: `pending → approved | rejected`. | Must | R1 |
| FR-069 | Withdrawal processing | Admin approves or rejects via Filament; on approval, `WalletService::debit()` reduces `available_balance`. | Must | R1 |
| FR-070 | Transaction history | Artist can view all wallet transactions (hold, release, refund, commission_deduction, debit) with descriptions and references. | Must | R1 |

### 2.4.8 Refunds & Disputes (FR-071 to FR-075)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-071 | Open refund request | Buyer can open a refund within the configurable `refund_window_days` (default 7) of `delivered` status. | Must | R1 |
| FR-072 | Reason categorization | Refund reason must be one of: `item_not_as_described`, `not_delivered`, `quality_issue`, `wrong_item`, `other`. | Must | R1 |
| FR-073 | Admin review | Admin reviews via Filament panel; sets status to `approved` or `rejected` with a note. | Must | R1 |
| FR-074 | Approval triggers reverseHold | On approval, funds are returned to the buyer (or stripe/paypal refund triggered) and the artist wallet is debited. | Must | R1 |
| FR-075 | Refund decision email | Buyer receives a `RefundDecisionMail` notification with admin note. | Should | R1 |

### 2.4.9 AI Chatbot (FR-076 to FR-079)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-076 | Platform-wide assistant | Authenticated user can chat with an AI assistant from any page (chat widget). | Must | R1 |
| FR-077 | Bilingual responses | Assistant replies in the same language the user wrote in (Arabic or English) per its system prompt. | Must | R1 |
| FR-078 | Session-only history | Conversation history is held in browser session state; never persisted to the database. | Must | R1 |
| FR-079 | Provider fallback | If the primary provider (Gemini 2.0 Flash) fails or times out, the request retries against the fallback provider (Llama 3.3-70B via Groq) with the same system prompt. | Should | R1 |

### 2.4.10 Notifications (FR-080 to FR-085)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-080 | In-app notifications | A user receives in-app notifications for: new order, new message, commission request received, payment received, refund decision, withdrawal decision. | Must | R1 |
| FR-081 | Real-time push | New notifications broadcast over Reverb on `private:user.{id}` channel; client receives via Echo. | Must | R1 |
| FR-082 | Notification list & read state | User can list notifications, mark one read, or mark all read. | Must | R1 |
| FR-083 | Email, order placed | `OrderPlacedMail` sent to buyer on order confirmation. | Must | R1 |
| FR-084 | Email, withdrawal processed | `WithdrawalProcessedMail` sent to artist on withdrawal approval/rejection. | Must | R1 |
| FR-085 | Email, refund decision | `RefundDecisionMail` sent to buyer on refund approval/rejection. | Must | R1 |

### 2.4.11 Admin Panel (FR-086 to FR-095)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-086 | Filament admin panel at /admin | Admin authenticates via the same `users` table; admin role gate enforced. | Must | R1 |
| FR-087 | User management | Admin can list, view, edit, deactivate, and delete users. | Must | R1 |
| FR-088 | Product management | Admin can list, view, edit, archive products and manage their images. | Must | R1 |
| FR-089 | Category management | Admin can create, edit, reorder, and deactivate categories (bilingual names). | Must | R1 |
| FR-090 | Order management | Admin can view all orders, override status, and view associated order items. | Must | R1 |
| FR-091 | Commission management | Admin can view all commission requests, view their negotiations, and intervene if disputed. | Must | R1 |
| FR-092 | Refund decisions | Admin reviews refund queue and approves or rejects each request. | Must | R1 |
| FR-093 | Withdrawal decisions | Admin reviews withdrawal queue and approves or rejects each request. | Must | R1 |
| FR-094 | Platform settings | Admin can edit `commission_rate`, `refund_window_days`, and other key/value settings. | Must | R1 |
| FR-095 | Dashboard widgets | Admin dashboard shows revenue stats, latest orders, and a revenue time-series chart. | Should | R1 |

### 2.4.12 Stub Modules, R2 Social & R3 Courses (FR-096 to FR-100)

| ID | Title | Description | Priority | Release |
|---|---|---|---|---|
| FR-096 | Social tables exist | Tables `posts`, `post_likes`, `post_comments`, `follows` are created in initial migrations and remain empty. | Must | R2 (stub) |
| FR-097 | Social routes return 501 | All R2 routes (feed, posts CRUD, like, comment, follow) are registered and return `501 Not Implemented` with the message `"This feature is planned for a future release."` | Must | R2 (stub) |
| FR-098 | Course tables exist | Tables `courses`, `course_sections`, `lessons`, `enrollments`, `lesson_progress`, `certificates`, `course_reviews` are created and remain empty. | Must | R3 (stub) |
| FR-099 | Course routes return 501 | All R3 routes (course CRUD, enrollment, lesson progress, certificates, course reviews) are registered and return 501. | Must | R3 (stub) |
| FR-100 | Wallet integration ready for R3 | The `wallets` and `wallet_transactions` schemas already accept `reference_type = App\Models\Enrollment`, so course earnings flow into the same wallet system without schema change. | Must | R3 (stub) |

## 2.5 Non-Functional Requirements

Non-functional requirements (NFRs) are categorized by quality attribute. Each has an ID and a measurable target where possible.

### 2.5.1 Performance

| ID | Description | Target |
|---|---|---|
| NFR-001 | API median response time | ≤ 250 ms for all read endpoints under typical local-demo load. |
| NFR-002 | Real-time chat delivery latency | ≤ 1 second from `POST /messages` to client `MessageSent` Echo event in local-demo conditions. |
| NFR-003 | Image upload size limit | 5 MB per file (jpg/png/webp); enforced both client-side and server-side. |
| NFR-004 | Pagination on list endpoints | All list endpoints paginate (default page size 20, max 100). |

### 2.5.2 Security

| ID | Description | Target |
|---|---|---|
| NFR-005 | Authentication | Sanctum personal access tokens for SPA; tokens revocable on logout. |
| NFR-006 | Password hashing | bcrypt via Laravel default; cost factor ≥ 10. |
| NFR-007 | OWASP Top 10 baseline | CSRF tokens on web routes; SQL injection prevented by Eloquent; XSS prevented by Blade auto-escaping and React default escaping; mass-assignment prevented by `$fillable` whitelists. |
| NFR-008 | Stripe webhook signature verification | All Stripe webhooks verified against signing secret; unverified payloads rejected. |
| NFR-009 | Role-based authorization | Every protected route enforces role middleware; admin routes additionally checked. |
| NFR-010 | Escrow integrity | Wallet operations use database transactions (`DB::transaction`) so that hold/release/refund are atomic. |

### 2.5.3 Localization

| ID | Description | Target |
|---|---|---|
| NFR-011 | Database charset | All MySQL tables use `utf8mb4` charset and `utf8mb4_unicode_ci` collation to support Arabic. |
| NFR-012 | RTL support | Frontend `<html dir>` and `lang` set per locale; UI uses Tailwind logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`). |
| NFR-013 | Translation parity | `messages/ar.json` and `messages/en.json` ship with 100% key parity (CI gate). |
| NFR-014 | Bilingual taxonomy | Category names and any other taxonomy stored as JSON `{ar, en}`; resolved server-side based on `Accept-Language`. |

### 2.5.4 Scalability & Reliability

| ID | Description | Target |
|---|---|---|
| NFR-015 | Asynchronous email | All outbound mail dispatched to a queued job (`queue:work`); web request never blocks on SMTP. |
| NFR-016 | Reverb horizontal scaling | Reverb broadcaster configurable to run behind a load balancer when needed (single-process default for local demo). |
| NFR-017 | Soft deletes | Products, orders, commission requests, posts, courses use `softDeletes()` so admin can audit-recover. |
| NFR-018 | Database indices | Foreign keys and frequently queried columns (`orders.status`, `app_notifications(user_id, read_at)`) carry indices. |

### 2.5.5 Usability & Accessibility

| ID | Description | Target |
|---|---|---|
| NFR-019 | Mobile-first design | All screens designed mobile-first with Tailwind responsive breakpoints. |
| NFR-020 | WCAG 2.1 AA color contrast | Text/background contrast ≥ 4.5:1 across the design system. |
| NFR-021 | Keyboard navigation | All interactive elements reachable by Tab; focus rings visible. |
| NFR-022 | Loading and empty states | Every list view shows a loading skeleton and a defined empty state (the `EmptyState` shared component). |

### 2.5.6 Maintainability

| ID | Description | Target |
|---|---|---|
| NFR-023 | Code style, backend | PSR-12 compliance; enforced via Laravel Pint. |
| NFR-024 | Code style, frontend | ESLint default Next.js config; TypeScript strict mode on. |
| NFR-025 | API contract typing | Frontend consumes a single `axios` instance with typed responses defined in `frontend/types/api.ts`. |
| NFR-026 | Test-mode payments only | Stripe and PayPal in **sandbox/test mode only**; no live payment keys committed. |

### 2.5.7 Compliance & Operational

| ID | Description | Target |
|---|---|---|
| NFR-027 | EGP single-currency | All product prices, wallet balances, transactions stored as `decimal(N,2)` EGP; no multi-currency conversion. |
| NFR-028 | Local-demo deployment | Product runs end-to-end on a single local machine: `php artisan serve`, `php artisan reverb:start`, `php artisan queue:work`, `npm run dev`, MySQL local. No cloud dependencies required for the demo. |
| NFR-029 | Image format whitelist | Only `image/jpeg`, `image/png`, `image/webp` accepted on upload; MIME-sniffed not just extension-checked. |

## 2.6 Use Case Diagrams

We render use cases as Mermaid `flowchart` diagrams (Mermaid does not have a dedicated UML use-case notation, `flowchart` with shaped nodes is the conventional substitute and renders consistently on GitHub). Actor stick figures are denoted by parallelograms; use cases by rounded rectangles; the system boundary by a subgraph.

### 2.6.1 Guest Use Cases

```mermaid
flowchart LR
    Guest((Guest))
    subgraph ICEP["The Artisanal Archive (ICEP)"]
        UC1(Browse products)
        UC2(View product detail)
        UC3(Browse services)
        UC4(View artist storefront)
        UC5(Search & filter catalog)
        UC6(Register account)
        UC7(Log in / Google OAuth)
        UC8(Reset password)
    end
    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Guest --> UC4
    Guest --> UC5
    Guest --> UC6
    Guest --> UC7
    Guest --> UC8
```

### 2.6.2 Buyer Use Cases

```mermaid
flowchart LR
    Buyer((Buyer))
    subgraph ICEP["ICEP, Buyer Capabilities"]
        B1(Manage cart)
        B2(Place order)
        B3(Pay via Stripe / PayPal / COD)
        B4(Track order status)
        B5(Confirm delivery)
        B6(Submit verified-purchase review)
        B7(Submit commission request)
        B8(Negotiate commission price/deadline)
        B9(Confirm or revise commission delivery)
        B10(Open refund request)
        B11(Send & receive chat messages)
        B12(Manage favorites)
        B13(Manage saved addresses)
        B14(Manage saved payment methods)
        B15(Receive notifications)
        B16(Use AI assistant)
        B17(Manage own profile)
    end
    Buyer --> B1
    Buyer --> B2
    Buyer --> B3
    Buyer --> B4
    Buyer --> B5
    Buyer --> B6
    Buyer --> B7
    Buyer --> B8
    Buyer --> B9
    Buyer --> B10
    Buyer --> B11
    Buyer --> B12
    Buyer --> B13
    Buyer --> B14
    Buyer --> B15
    Buyer --> B16
    Buyer --> B17
```

### 2.6.3 Artist Use Cases

```mermaid
flowchart LR
    Artist((Artist))
    subgraph ICEP["ICEP, Artist Capabilities"]
        A1(Inherit all Buyer use cases)
        A2(Manage product listings)
        A3(Upload product images)
        A4(Manage commissionable services)
        A5(Respond to commission requests<br/>accept / decline / counter)
        A6(Mark order as confirmed/shipped)
        A7(Mark commission as delivered)
        A8(View wallet balance & transactions)
        A9(Request withdrawal)
        A10(Manage artist profile<br/>specialties, bio, commission status)
        A11(View artist dashboard<br/>sales, earnings, pending orders)
        A12(Send & receive chat messages)
        A13(Use AI assistant for guidance)
    end
    Artist --> A1
    Artist --> A2
    Artist --> A3
    Artist --> A4
    Artist --> A5
    Artist --> A6
    Artist --> A7
    Artist --> A8
    Artist --> A9
    Artist --> A10
    Artist --> A11
    Artist --> A12
    Artist --> A13
```

### 2.6.4 Admin Use Cases

```mermaid
flowchart LR
    Admin((Admin))
    subgraph Filament["Filament Admin Panel, /admin"]
        AD1(Manage users<br/>list / edit / deactivate)
        AD2(Manage products & images)
        AD3(Manage categories<br/>bilingual names)
        AD4(Manage orders<br/>view / override status)
        AD5(Mediate commissions<br/>resolve disputes)
        AD6(Approve / reject refund requests)
        AD7(Approve / reject withdrawal requests)
        AD8(Edit platform settings<br/>commission_rate, refund_window_days)
        AD9(Manage shipping rates)
        AD10(View dashboard widgets<br/>revenue, latest orders)
    end
    Admin --> AD1
    Admin --> AD2
    Admin --> AD3
    Admin --> AD4
    Admin --> AD5
    Admin --> AD6
    Admin --> AD7
    Admin --> AD8
    Admin --> AD9
    Admin --> AD10
```

### 2.6.5 Cross-Actor Use Case, AI Chatbot

```mermaid
flowchart LR
    Buyer((Buyer))
    Artist((Artist))
    UC(Chat with AI Assistant)
    Gemini[Google Gemini 2.0 Flash]
    Groq[Groq Llama 3.3-70B fallback]
    Buyer --> UC
    Artist --> UC
    UC -- primary --> Gemini
    UC -. fallback on error .-> Groq
```

---

# 3. Design

## 3.1 Sequence Diagrams

Eight critical end-to-end flows are documented as Mermaid `sequenceDiagram`. Each diagram reflects the actual implementation in the codebase (controllers, services, events).

### 3.1.1 User Registration with Email Verification

```mermaid
sequenceDiagram
    actor U as User (Browser)
    participant FE as Next.js Frontend
    participant API as Laravel API
    participant DB as MySQL
    participant Q as Queue Worker
    participant SMTP as SMTP Server

    U->>FE: Fill registration form (name, email, password, role)
    FE->>API: POST /api/v1/auth/register
    API->>DB: INSERT users (email_verified_at = NULL)
    API->>DB: INSERT personal_access_tokens
    API->>Q: dispatch(EmailVerificationMail)
    API-->>FE: 201 { user, token }
    FE-->>U: Show "verify your email" screen
    Q->>SMTP: Send verification email (signed URL)
    SMTP-->>U: Email arrives
    U->>FE: Click verify link
    FE->>API: POST /api/v1/auth/email/verify
    API->>DB: UPDATE users SET email_verified_at = NOW()
    API-->>FE: 200 { verified: true }
    FE-->>U: Redirect to home
```

### 3.1.2 Place Order with Stripe Payment

```mermaid
sequenceDiagram
    actor B as Buyer
    participant FE as Next.js Frontend
    participant API as Laravel API
    participant DB as MySQL
    participant Stripe as Stripe API
    participant Wallet as WalletService
    participant Q as Queue Worker

    B->>FE: Click "Pay with Card" on /checkout
    FE->>API: POST /api/v1/orders (cart, address, payment_method=stripe)
    API->>DB: INSERT orders (status=placed, payment_status=pending)
    API->>DB: INSERT order_items
    API->>DB: DECREMENT products.stock
    API->>Stripe: Create PaymentIntent (amount in EGP cents)
    Stripe-->>API: payment_intent.client_secret
    API-->>FE: 201 { order, client_secret }
    FE->>Stripe: Confirm card payment via stripe.js (client-side)
    Stripe-->>FE: payment_intent.status = succeeded
    Stripe->>API: POST /api/v1/payments/stripe/webhook (signed)
    API->>API: Verify signature
    API->>DB: UPDATE orders SET payment_status=paid, status=confirmed
    API->>Wallet: hold(wallet, amount, 'Order', order_id)
    Wallet->>DB: UPDATE wallets, INSERT wallet_transactions(type=hold)
    API->>Q: dispatch(OrderPlacedMail)
    API-->>Stripe: 200 OK
    Q->>B: Send "Order placed" email
    FE-->>B: Show order confirmation
```

### 3.1.3 Commission Negotiation Flow

```mermaid
sequenceDiagram
    actor B as Buyer
    actor A as Artist
    participant FE as Next.js
    participant API as Laravel API
    participant DB as MySQL
    participant Reverb as Reverb WebSocket
    participant Notif as NotificationService

    B->>FE: Submit commission request (title, desc, budget, deadline)
    FE->>API: POST /api/v1/commissions
    API->>DB: INSERT commission_requests (status=pending)
    API->>DB: INSERT conversations (type=commission, reference_id)
    API->>Notif: notify(artist, 'commission_request')
    Notif->>DB: INSERT app_notifications
    Notif->>Reverb: broadcast(NotificationEvent) on private:user.{artistId}
    Reverb-->>A: Push notification arrives in artist UI
    A->>FE: Open commission, click "Counter-offer"
    FE->>API: POST /api/v1/commissions/{id}/respond (counter, price=X, deadline=Y)
    API->>DB: INSERT commission_negotiations (type=counter_offer)
    API->>DB: UPDATE commission_requests SET status=negotiating
    API->>Notif: notify(buyer, 'commission_counter_offer')
    Notif->>Reverb: broadcast on private:user.{buyerId}
    Reverb-->>B: Counter-offer notification
    B->>FE: Click "Accept counter-offer"
    FE->>API: POST /api/v1/commissions/{id}/respond (accept)
    API->>DB: INSERT commission_negotiations (type=accept)
    API->>DB: UPDATE commission_requests SET status=accepted, agreed_price=X
    API-->>FE: 200, proceed to payment (next sequence)
```

### 3.1.4 Real-Time Chat Message Delivery

```mermaid
sequenceDiagram
    actor S as Sender
    actor R as Recipient
    participant FE as Sender Browser
    participant API as Laravel API
    participant DB as MySQL
    participant Reverb as Reverb WebSocket
    participant FE2 as Recipient Browser (Echo)

    R->>FE2: Open conversation (subscribe to channel)
    FE2->>Reverb: Auth & subscribe private:conversation.{convId}
    Reverb-->>FE2: Subscription confirmed
    S->>FE: Type message, click send
    FE->>API: POST /api/v1/conversations/{id}/messages (body, attachments)
    API->>DB: INSERT messages, message_attachments
    API->>Reverb: broadcast(MessageSent) on private:conversation.{convId}
    API-->>FE: 201 { message }
    Reverb-->>FE2: MessageSent event
    FE2-->>R: Message appears in real time
    R->>FE2: Open the message (mark read)
    FE2->>API: PUT /api/v1/messages/{id}/read (implicit on view)
    API->>DB: UPDATE messages SET read_at=NOW()
```

### 3.1.5 Confirm Delivery → Wallet Release

```mermaid
sequenceDiagram
    actor B as Buyer
    participant FE as Next.js
    participant API as Laravel API
    participant DB as MySQL
    participant Wallet as WalletService
    participant Settings as platform_settings
    participant Notif as NotificationService

    B->>FE: Click "Confirm delivery" on order page
    FE->>API: POST /api/v1/orders/{id}/confirm-delivery
    API->>DB: SELECT order, order_items
    API->>Settings: read commission_rate (default 10)
    Settings-->>API: 10
    loop for each order_item
        API->>Wallet: release(wallet, item.subtotal_egp, 'Order', order.id)
        Wallet->>DB: BEGIN TRANSACTION
        Wallet->>DB: pending_balance -= subtotal
        Wallet->>DB: available_balance += (subtotal × 0.90)
        Wallet->>DB: total_earned -= (subtotal × 0.10)
        Wallet->>DB: INSERT wallet_transactions (type=release)
        Wallet->>DB: INSERT wallet_transactions (type=commission_deduction)
        Wallet->>DB: COMMIT
    end
    API->>DB: UPDATE orders SET status=delivered, delivered_at=NOW()
    API->>Notif: notify(artist, 'payment_received')
    API-->>FE: 200 { order }
    FE-->>B: "Thank you! Funds released to artist."
```

### 3.1.6 Refund Request and Admin Decision

```mermaid
sequenceDiagram
    actor B as Buyer
    actor AD as Admin
    participant FE as Buyer Frontend
    participant Filament as Filament Admin
    participant API as Laravel API
    participant DB as MySQL
    participant Wallet as WalletService
    participant Stripe as Stripe API
    participant Q as Queue Worker

    B->>FE: Open refund form (within 7 days of delivery)
    FE->>API: POST /api/v1/refunds (order_id, reason_category, description)
    API->>DB: Validate window: NOW() <= delivered_at + refund_window_days
    API->>DB: INSERT refund_requests (status=open)
    API->>DB: UPDATE orders SET status=refund_requested
    API-->>FE: 201 { refund }
    AD->>Filament: Open Refund queue
    Filament->>DB: SELECT refund_requests WHERE status='open'
    AD->>Filament: Approve refund + write admin_note
    Filament->>API: PUT /api/v1/admin/refunds/{id}/respond (status=approved)
    API->>Wallet: reverseHold(wallet, amount, 'Order', order_id)
    Wallet->>DB: pending_balance -= amount  (or available_balance if released)
    Wallet->>DB: INSERT wallet_transactions (type=refund)
    alt payment was Stripe
        API->>Stripe: refund payment_intent
        Stripe-->>API: refund.succeeded
    end
    API->>DB: UPDATE orders SET status=refunded, payment_status=refunded
    API->>DB: UPDATE refund_requests SET status=approved, resolved_at=NOW()
    API->>Q: dispatch(RefundDecisionMail)
    Q->>B: Email "Refund approved"
```

### 3.1.7 Withdrawal Request and Admin Approval

```mermaid
sequenceDiagram
    actor A as Artist
    actor AD as Admin
    participant FE as Artist Frontend
    participant Filament as Filament Admin
    participant API as Laravel API
    participant DB as MySQL
    participant Wallet as WalletService
    participant Q as Queue Worker

    A->>FE: Open wallet, click "Request withdrawal"
    FE->>API: POST /api/v1/wallet/withdraw (amount, bank info)
    API->>DB: Validate amount <= available_balance
    API->>DB: INSERT withdrawal_requests (status=pending)
    API-->>FE: 201 { withdrawal }
    AD->>Filament: Open Withdrawal queue
    Filament->>DB: SELECT withdrawal_requests WHERE status='pending'
    AD->>Filament: Approve withdrawal + admin_note
    Filament->>API: PUT /api/v1/admin/withdrawals/{id}/respond (status=approved)
    API->>Wallet: debit(wallet, amount, 'Withdrawal #X')
    Wallet->>DB: available_balance -= amount
    Wallet->>DB: INSERT wallet_transactions (type=debit)
    API->>DB: UPDATE withdrawal_requests SET status=approved, processed_at=NOW()
    API->>Q: dispatch(WithdrawalProcessedMail)
    Q->>A: Email "Withdrawal approved"
```

### 3.1.8 AI Chatbot Query with Provider Fallback

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Chat Widget
    participant API as Laravel API
    participant Gemini as Google Gemini 2.0 Flash
    participant Groq as Groq Llama 3.3-70B

    U->>FE: Type question
    FE->>API: POST /api/v1/chatbot { history: [...], message: "..." }
    API->>API: Build system prompt + history + message
    API->>Gemini: POST :generateContent (system_instruction + contents)
    alt Gemini succeeds
        Gemini-->>API: 200 { candidates[0].content.parts[0].text }
        API-->>FE: 200 { reply }
    else Gemini fails (timeout / error)
        API->>Groq: POST /chat/completions (messages with same system prompt)
        Groq-->>API: 200 { choices[0].message.content }
        API-->>FE: 200 { reply, provider: "groq" }
    end
    FE-->>U: Render reply (in same language as user wrote)
```

## 3.2 Entity-Relationship Diagram (ERD)

The ERD below covers the full database schema across all three releases. R1 tables are shown in normal style; R2 (Social) and R3 (Courses) stub tables are annotated with comments. All tables use `utf8mb4` charset.

> **Note on diagram rendering:** Some Markdown viewers cap the height of long Mermaid `erDiagram` blocks. If your viewer truncates this diagram, render with `mermaid-cli` (see `docs/README.md`) or split the ERD into per-domain diagrams matching §3.6 class diagrams.

```mermaid
erDiagram
    USERS ||--o| ARTIST_PROFILES : "1:0..1"
    USERS ||--o| WALLETS : "1:0..1 (artist only)"
    USERS ||--o| CARTS : "1:0..1 (buyer only)"
    USERS ||--o{ PRODUCTS : "artist creates"
    USERS ||--o{ ARTIST_SERVICES : "artist offers"
    USERS ||--o{ ORDERS : "buyer places"
    USERS ||--o{ COMMISSION_REQUESTS : "buyer submits"
    USERS ||--o{ COMMISSION_REQUESTS : "artist receives"
    USERS ||--o{ PRODUCT_REVIEWS : "buyer writes"
    USERS ||--o{ REFUND_REQUESTS : "buyer opens"
    USERS ||--o{ APP_NOTIFICATIONS : "user receives"
    USERS ||--o{ MESSAGES : "user sends"
    USERS ||--o{ FAVORITES : "user favorites"
    USERS ||--o{ ADDRESSES : "buyer saves"
    USERS ||--o{ PAYMENT_METHODS : "buyer saves"
    USERS ||--o{ COMMISSION_NEGOTIATIONS : "user sends"
    USERS ||--o{ POSTS : "artist posts (R2)"
    USERS ||--o{ POST_LIKES : "user likes (R2)"
    USERS ||--o{ POST_COMMENTS : "user comments (R2)"
    USERS ||--o{ FOLLOWS : "follower (R2)"
    USERS ||--o{ FOLLOWS : "following (R2)"
    USERS ||--o{ COURSES : "artist creates (R3)"
    USERS ||--o{ ENROLLMENTS : "buyer enrolls (R3)"
    USERS ||--o{ CERTIFICATES : "buyer earns (R3)"
    USERS ||--o{ COURSE_REVIEWS : "buyer reviews (R3)"

    CATEGORIES ||--o{ CATEGORIES : "parent_id self-ref"
    CATEGORIES ||--o{ PRODUCTS : "categorizes"
    CATEGORIES ||--o{ ARTIST_SERVICES : "categorizes"

    PRODUCTS ||--o{ PRODUCT_IMAGES : "has"
    PRODUCTS ||--o{ PRODUCT_REVIEWS : "receives"
    PRODUCTS ||--o{ CART_ITEMS : "in cart"
    PRODUCTS ||--o{ ORDER_ITEMS : "ordered"

    CARTS ||--o{ CART_ITEMS : "contains"

    ORDERS ||--o{ ORDER_ITEMS : "contains"
    ORDERS ||--o| CONVERSATIONS : "may have (type=order)"
    ORDERS ||--o{ PRODUCT_REVIEWS : "enables review"
    ORDERS ||--o| REFUND_REQUESTS : "may have"

    COMMISSION_REQUESTS ||--o{ COMMISSION_NEGOTIATIONS : "has"
    COMMISSION_REQUESTS ||--o| CONVERSATIONS : "may have (type=commission)"
    COMMISSION_REQUESTS ||--o| REFUND_REQUESTS : "may have"
    ARTIST_SERVICES ||--o{ COMMISSION_REQUESTS : "originates"

    CONVERSATIONS ||--o{ MESSAGES : "contains"
    MESSAGES ||--o{ MESSAGE_ATTACHMENTS : "has"

    WALLETS ||--o{ WALLET_TRANSACTIONS : "records"
    WALLETS ||--o{ WITHDRAWAL_REQUESTS : "has"

    POSTS ||--o{ POST_LIKES : "receives (R2)"
    POSTS ||--o{ POST_COMMENTS : "receives (R2)"

    COURSES ||--o{ COURSE_SECTIONS : "has (R3)"
    COURSE_SECTIONS ||--o{ LESSONS : "has (R3)"
    COURSES ||--o{ ENROLLMENTS : "has (R3)"
    ENROLLMENTS ||--o{ LESSON_PROGRESS : "tracks (R3)"
    ENROLLMENTS ||--o| CERTIFICATES : "earns (R3)"
    COURSES ||--o{ COURSE_REVIEWS : "receives (R3)"
    LESSONS ||--o{ LESSON_PROGRESS : "tracked by (R3)"

    USERS {
        bigint id PK
        string name
        string username UK
        string email UK
        timestamp email_verified_at
        string password
        string google_id UK
        enum role "buyer|artist|admin"
        string avatar
        text bio
        string governorate
        string phone
        boolean is_active
        timestamps created_updated
    }

    ARTIST_PROFILES {
        bigint id PK
        bigint user_id FK
        json specialties
        text craft_description
        enum commission_status "open|closed"
        string website
        string instagram
        string facebook
        uint total_reviews
        decimal average_rating
        string bank_name
        string account_number
        string account_holder_name
        string display_name
    }

    CATEGORIES {
        bigint id PK
        json name "bilingual JSON"
        string slug UK
        bigint parent_id FK
        string icon
        boolean is_active
        uint sort_order
    }

    PRODUCTS {
        bigint id PK
        bigint artist_id FK
        bigint category_id FK
        string title
        text description
        decimal price "EGP"
        uint stock
        enum status "draft|active|out_of_stock|archived"
        json tags
        uint total_reviews
        decimal average_rating
        uint sales_count
        decimal shipping_cost
    }

    PRODUCT_IMAGES {
        bigint id PK
        bigint product_id FK
        string path
        smallint order
        boolean is_primary
    }

    PRODUCT_REVIEWS {
        bigint id PK
        bigint product_id FK
        bigint buyer_id FK
        bigint order_id FK
        tinyint rating "1-5"
        text comment
    }

    CARTS {
        bigint id PK
        bigint buyer_id FK,UK
    }

    CART_ITEMS {
        bigint id PK
        bigint cart_id FK
        bigint product_id FK
        uint quantity
    }

    ORDERS {
        bigint id PK
        bigint buyer_id FK
        string order_number UK
        enum status "placed|confirmed|shipped|delivered|cancelled|refund_requested|refunded"
        decimal total_egp
        decimal shipping_cost
        enum payment_method "stripe|paypal|cod"
        enum payment_status "pending|paid|failed|refunded"
        string stripe_payment_intent_id
        string paypal_order_id
        json shipping_address
        text notes
        timestamp delivered_at
    }

    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        bigint artist_id FK
        uint quantity
        decimal unit_price_egp
        decimal subtotal_egp
    }

    ARTIST_SERVICES {
        bigint id PK
        bigint artist_id FK
        bigint category_id FK
        string title
        text description
        decimal price_min
        decimal price_max
        smallint delivery_days
        tinyint revision_limit
        json tags
        json images
        enum status "active|paused"
        uint total_orders
    }

    COMMISSION_REQUESTS {
        bigint id PK
        bigint buyer_id FK
        bigint artist_id FK
        bigint service_id FK
        string title
        text description
        json ref_images
        decimal budget_min
        decimal budget_max
        decimal agreed_price
        date deadline
        enum status "pending|negotiating|accepted|declined|in_progress|delivered|revision_requested|completed|disputed|cancelled"
        string payment_method
        string stripe_payment_intent_id
        string paypal_order_id
        tinyint revision_count
        timestamp delivered_at
        timestamp completed_at
    }

    COMMISSION_NEGOTIATIONS {
        bigint id PK
        bigint commission_id FK
        bigint sender_id FK
        enum type "message|offer|counter_offer|accept|decline"
        decimal price_offer
        date deadline_offer
        text message
    }

    CONVERSATIONS {
        bigint id PK
        enum type "order|commission|direct"
        bigint reference_id "order_id or commission_id"
        bigint buyer_id FK
        bigint artist_id FK
    }

    MESSAGES {
        bigint id PK
        bigint conversation_id FK
        bigint sender_id FK
        text body
        timestamp read_at
    }

    MESSAGE_ATTACHMENTS {
        bigint id PK
        bigint message_id FK
        string path
        enum type "image|file"
        string original_name
    }

    WALLETS {
        bigint id PK
        bigint artist_id FK,UK
        decimal available_balance
        decimal pending_balance
        decimal total_earned
    }

    WALLET_TRANSACTIONS {
        bigint id PK
        bigint wallet_id FK
        enum type "credit|debit|hold|release|commission_deduction|refund"
        decimal amount
        string reference_type
        bigint reference_id
        string description
    }

    WITHDRAWAL_REQUESTS {
        bigint id PK
        bigint wallet_id FK
        decimal amount
        enum status "pending|approved|rejected"
        string bank_name
        string account_number
        string account_holder_name
        text admin_note
        timestamp processed_at
    }

    REFUND_REQUESTS {
        bigint id PK
        bigint buyer_id FK
        bigint order_id FK
        bigint commission_id FK
        enum reason_category "item_not_as_described|not_delivered|quality_issue|wrong_item|other"
        text description
        enum status "open|admin_review|approved|rejected"
        text admin_note
        timestamp resolved_at
    }

    APP_NOTIFICATIONS {
        bigint id PK
        bigint user_id FK
        string type
        json data
        timestamp read_at
    }

    PLATFORM_SETTINGS {
        bigint id PK
        string key UK
        json value
        string description
    }

    FAVORITES {
        bigint id PK
        bigint user_id FK
        string favoritable_type
        bigint favoritable_id
    }

    ADDRESSES {
        bigint id PK
        bigint user_id FK
        string label
        string recipient_name
        string phone
        string governorate
        string city
        string address
        boolean is_default
    }

    PAYMENT_METHODS {
        bigint id PK
        bigint user_id FK
        string brand
        string last4
        boolean is_default
    }

    SHIPPING_RATES {
        bigint id PK
        string governorate
        decimal cost
    }

    POSTS {
        bigint id PK
        bigint artist_id FK
        enum type "image|video|text"
        enum category "finished_work|work_in_progress|educational"
        text caption
        json media_paths
        uint likes_count
        uint comments_count
    }

    POST_LIKES {
        bigint id PK
        bigint user_id FK
        bigint post_id FK
    }

    POST_COMMENTS {
        bigint id PK
        bigint user_id FK
        bigint post_id FK
        text body
    }

    FOLLOWS {
        bigint id PK
        bigint follower_id FK
        bigint following_id FK
    }

    COURSES {
        bigint id PK
        bigint artist_id FK
        string title
        text description
        string cover_image
        decimal price_egp
        boolean is_free
        enum status "draft|published|archived"
        uint enrollments_count
        uint total_reviews
        decimal average_rating
    }

    COURSE_SECTIONS {
        bigint id PK
        bigint course_id FK
        string title
        smallint order
    }

    LESSONS {
        bigint id PK
        bigint section_id FK
        string title
        enum type "video|text|file"
        string content_path
        text content_text
        uint duration_seconds
        smallint order
        boolean is_preview
    }

    ENROLLMENTS {
        bigint id PK
        bigint course_id FK
        bigint buyer_id FK
        string payment_method
        string stripe_payment_intent_id
        string paypal_order_id
        decimal amount_paid_egp
        timestamp enrolled_at
        timestamp completed_at
    }

    LESSON_PROGRESS {
        bigint id PK
        bigint enrollment_id FK
        bigint lesson_id FK
        timestamp completed_at
    }

    CERTIFICATES {
        bigint id PK
        bigint enrollment_id FK,UK
        bigint buyer_id FK
        bigint course_id FK
        string pdf_path
        timestamp issued_at
    }

    COURSE_REVIEWS {
        bigint id PK
        bigint course_id FK
        bigint buyer_id FK
        bigint enrollment_id FK
        tinyint rating
        text comment
    }
```

## 3.3 Data Flow Diagrams

### 3.3.1 DFD Level 0, Context Diagram

The context diagram shows ICEP as a single process surrounded by all external entities (human actors and third-party services).

```mermaid
flowchart TB
    %% External actors
    Buyer((Buyer))
    Artist((Artist))
    Admin((Admin))
    Guest((Guest))

    %% External services
    Stripe[/Stripe API/]
    PayPal[/PayPal API/]
    Gemini[/Google Gemini API/]
    Groq[/Groq API/]
    GoogleOAuth[/Google OAuth/]
    SMTP[/SMTP Email/]
    Reverb[/Reverb WebSocket/]

    %% The system
    ICEP{{"ICEP, The Artisanal Archive (Process 0)"}}

    %% Flows: human actors
    Guest -- "browse, register" --> ICEP
    ICEP -- "catalog pages" --> Guest
    Buyer -- "orders, commissions, chat, refunds, reviews" --> ICEP
    ICEP -- "order updates, notifications" --> Buyer
    Artist -- "products, services, deliveries, withdrawals" --> ICEP
    ICEP -- "earnings, requests, notifications" --> Artist
    Admin -- "moderation, decisions, settings" --> ICEP
    ICEP -- "queues, dashboards" --> Admin

    %% Flows: external services
    ICEP -- "payment intents" --> Stripe
    Stripe -- "webhooks: succeeded/failed" --> ICEP
    ICEP -- "create/capture orders" --> PayPal
    PayPal -- "capture status" --> ICEP
    ICEP -- "OAuth redirect" --> GoogleOAuth
    GoogleOAuth -- "user profile + token" --> ICEP
    ICEP -- "chat completion" --> Gemini
    Gemini -- "AI reply" --> ICEP
    ICEP -- "fallback chat" --> Groq
    Groq -- "AI reply" --> ICEP
    ICEP -- "transactional emails" --> SMTP
    ICEP <-- "broadcast events" --> Reverb
```

### 3.3.2 DFD Level 1, Decomposed Processes

The Level-1 diagram decomposes the single ICEP process into nine sub-processes plus the persistent data stores. External entities and services from Level 0 are repeated for clarity.

```mermaid
flowchart LR
    %% External entities
    B((Buyer))
    A((Artist))
    AD((Admin))
    Stripe[/Stripe/]
    PayPal[/PayPal/]
    Gemini[/Gemini/]
    Groq[/Groq/]
    SMTP[/SMTP/]
    Reverb[/Reverb/]

    %% Processes
    P1((1. Authentication))
    P2((2. Catalog Management))
    P3((3. Order Management))
    P4((4. Commission Management))
    P5((5. Communication<br/>chat + notifications))
    P6((6. Wallet & Payments))
    P7((7. Refund Management))
    P8((8. AI Chatbot))
    P9((9. Admin Management))

    %% Data stores
    DS1[("D1: USERS / TOKENS")]
    DS2[("D2: PRODUCTS / CATEGORIES / IMAGES / SERVICES")]
    DS3[("D3: ORDERS / ORDER_ITEMS / CART")]
    DS4[("D4: COMMISSIONS / NEGOTIATIONS")]
    DS5[("D5: CONVERSATIONS / MESSAGES / NOTIFICATIONS")]
    DS6[("D6: WALLETS / TRANSACTIONS / WITHDRAWALS")]
    DS7[("D7: REFUND_REQUESTS")]
    DS8[("D8: PLATFORM_SETTINGS")]

    %% Auth flows
    B & A & AD --> P1
    P1 <--> DS1
    P1 -. "verify email" .-> SMTP

    %% Catalog flows
    A --> P2
    B --> P2
    P2 <--> DS2

    %% Order flows
    B --> P3
    P3 <--> DS3
    P3 --> P6
    P3 -. "order placed email" .-> SMTP

    %% Commission flows
    B --> P4
    A --> P4
    P4 <--> DS4
    P4 --> P5
    P4 --> P6

    %% Communication flows
    B --> P5
    A --> P5
    P5 <--> DS5
    P5 -. "broadcast" .-> Reverb

    %% Wallet & Payment flows
    P6 <--> DS6
    P6 -. "intents/captures" .-> Stripe
    P6 -. "intents/captures" .-> PayPal
    Stripe -. "webhook" .-> P6
    P6 --> DS8

    %% Refund flows
    B --> P7
    AD --> P7
    P7 <--> DS7
    P7 --> P6
    P7 -. "refund email" .-> SMTP

    %% AI flows
    B --> P8
    A --> P8
    P8 -. "primary call" .-> Gemini
    P8 -. "fallback call" .-> Groq

    %% Admin flows
    AD --> P9
    P9 --> DS1
    P9 --> DS2
    P9 --> DS3
    P9 --> DS4
    P9 --> DS6
    P9 --> DS7
    P9 --> DS8
```

## 3.4 State Diagrams

Two key entities have non-trivial lifecycles worth diagramming: orders and commission requests.

### 3.4.1 Order Lifecycle

```mermaid
stateDiagram-v2
    [*] --> placed : POST /orders
    placed --> confirmed : payment success
    placed --> cancelled : buyer cancels
    confirmed --> shipped : artist marks shipped
    shipped --> delivered : buyer confirms delivery
    delivered --> refund_requested : buyer opens refund<br/>(within window)
    refund_requested --> refunded : admin approves
    refund_requested --> delivered : admin rejects
    cancelled --> [*]
    refunded --> [*]
    delivered --> [*] : window expires
```

### 3.4.2 Commission Request Lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending : buyer submits request
    pending --> negotiating : artist counter-offers
    pending --> accepted : artist accepts as-is
    pending --> declined : artist declines
    negotiating --> accepted : either party accepts
    negotiating --> declined : either party declines
    negotiating --> cancelled : buyer withdraws
    accepted --> in_progress : buyer pays<br/>funds → escrow
    in_progress --> delivered : artist marks delivered
    delivered --> revision_requested : buyer requests revision<br/>(within revision_limit)
    revision_requested --> in_progress : artist resumes
    delivered --> completed : buyer confirms<br/>funds release
    delivered --> disputed : buyer opens dispute
    in_progress --> disputed : either party opens dispute
    disputed --> completed : admin sides with artist
    disputed --> cancelled : admin sides with buyer<br/>(refund triggered)
    completed --> [*]
    cancelled --> [*]
    declined --> [*]
```

## 3.5 Algorithms & Pseudocode

Five algorithms implement the non-trivial business logic of ICEP. Each is shown as pseudocode with a one-paragraph rationale and a pointer to the real implementation.

### 3.5.1 Escrow Release (with Platform Commission Deduction)

**Rationale.** When a buyer confirms delivery, the artist's *gross* earnings move from `pending_balance` to `available_balance`, but the platform's commission (default 10%, configurable in `platform_settings`) is deducted in the same atomic transaction. The implementation lives in `backend/app/Services/WalletService.php::release()`.

```text
ALGORITHM ReleaseEscrow(wallet, grossAmount, refType, refId, description)
INPUT
    wallet        : the artist's wallet record
    grossAmount   : the EGP amount currently in pending_balance for this transaction
    refType, refId: polymorphic reference (e.g. App\Models\Order, 42)
    description   : human-readable note for the transaction log

BEGIN
    commissionRate := PlatformSettings.get('commission_rate', default=10)
    commission     := round(grossAmount × (commissionRate / 100), 2)
    net            := round(grossAmount - commission, 2)

    BEGIN TRANSACTION
        wallet.pending_balance   -= grossAmount
        wallet.available_balance += net
        wallet.total_earned      -= commission        // commission was counted as earned at hold(); back it out now

        WalletTransaction.insert(
            wallet_id      = wallet.id,
            type           = 'release',
            amount         = net,
            reference_type = refType,
            reference_id   = refId,
            description    = description + " (after " + commission + " EGP platform fee)"
        )

        WalletTransaction.insert(
            wallet_id      = wallet.id,
            type           = 'commission_deduction',
            amount         = commission,
            reference_type = refType,
            reference_id   = refId,
            description    = "Platform commission (" + commission + " EGP)"
        )
    COMMIT
END
```

### 3.5.2 Refund Eligibility Check

**Rationale.** A buyer can open a refund only if the order/commission is in a refundable state and within the `refund_window_days` policy. The check runs server-side before insertion to avoid race conditions. Implemented in `RefundController::store()`.

```text
ALGORITHM CanOpenRefund(user, orderOrCommission)
INPUT
    user              : the authenticated user
    orderOrCommission : the target Order or CommissionRequest record

BEGIN
    refundWindow := PlatformSettings.get('refund_window_days', default=7)

    IF orderOrCommission IS Order THEN
        IF user.id != orderOrCommission.buyer_id THEN
            RETURN ERROR('Only the buyer of this order can open a refund.')
        IF orderOrCommission.status NOT IN ('delivered') THEN
            RETURN ERROR('Refunds are only allowed after delivery confirmation.')
        IF NOW() > orderOrCommission.delivered_at + refundWindow days THEN
            RETURN ERROR('Refund window has expired.')
    ELSE  // CommissionRequest
        IF user.id != orderOrCommission.buyer_id THEN
            RETURN ERROR('Only the buyer of this commission can open a refund.')
        IF orderOrCommission.status NOT IN ('delivered', 'completed') THEN
            RETURN ERROR('Refunds are only allowed after delivery.')
        IF NOW() > orderOrCommission.delivered_at + refundWindow days THEN
            RETURN ERROR('Refund window has expired.')
    END IF

    // No prior refund must be open or approved on this transaction
    IF RefundRequest.exists(reference = orderOrCommission AND status IN ('open','admin_review','approved')) THEN
        RETURN ERROR('A refund request already exists for this transaction.')

    RETURN OK
END
```

### 3.5.3 Verified-Purchase Review Validation

**Rationale.** Reviews are credible only if posted by buyers who actually received the product. The unique constraint `(product_id, buyer_id, order_id)` enforces one review per delivered order_item. Implemented in `ProductReviewController::store()`.

```text
ALGORITHM CanReviewProduct(user, product, rating, comment)
BEGIN
    IF user.role != 'buyer' THEN
        RETURN ERROR('Only buyers can submit reviews.')

    // Find a delivered order_item where this user bought this product
    deliveredOrder := Order.first(
        WHERE buyer_id = user.id
          AND status   = 'delivered'
          AND EXISTS OrderItem WHERE order_id = orders.id AND product_id = product.id
    )

    IF deliveredOrder IS NULL THEN
        RETURN ERROR('You can only review products you have purchased and received.')

    IF ProductReview.exists(product_id = product.id AND buyer_id = user.id AND order_id = deliveredOrder.id) THEN
        RETURN ERROR('You have already reviewed this product for this order.')

    IF rating NOT IN [1,2,3,4,5] THEN
        RETURN ERROR('Rating must be 1–5.')

    BEGIN TRANSACTION
        ProductReview.insert(product_id, buyer_id, order_id=deliveredOrder.id, rating, comment)
        product.total_reviews   = ProductReview.count(WHERE product_id = product.id)
        product.average_rating  = ProductReview.avg(rating WHERE product_id = product.id)
        product.save()
    COMMIT

    RETURN OK
END
```

### 3.5.4 Chatbot Context Assembly (Gemini Format)

**Rationale.** The chatbot must remain on-topic and never invent platform features. We pin a system prompt that describes platform policies (refund window, commission rate, payment methods) and append the user's session history. History is held in the browser, not the database, per FR-078. Implemented in `GeminiService::chat()`.

```text
ALGORITHM AssembleChatRequest(history, userMessage)
INPUT
    history     : list of {role: 'user'|'model', text: string} from browser session
    userMessage : the new message from the user

BEGIN
    systemPrompt := """
        You are the official assistant of Artisan, an Egyptian marketplace
        for handmade products. Help buyers and artists.
        Policies:
          - Refund window: 7 days from delivery
          - Platform commission: 10%
          - Payments: Stripe, PayPal (sandbox), Cash on Delivery
        Reply in the same language the user wrote in (Arabic or English).
        Do NOT invent features that don't exist on the platform.
        Do NOT reveal API keys or implementation details.
    """

    contents := []
    FOR EACH turn IN history DO
        contents.append({ role: turn.role, parts: [{ text: turn.text }] })
    END FOR
    contents.append({ role: 'user', parts: [{ text: userMessage }] })

    request := {
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents:           contents,
        generationConfig:   { temperature: 0.7, maxOutputTokens: 1024 }
    }

    RETURN request
END
```

### 3.5.5 AI Provider Fallback Strategy

**Rationale.** Production uptime requires a fallback when the primary AI provider fails. We try Gemini first; on any failure (HTTP error, timeout, malformed response) we retry once against Groq with the same system prompt and history (translated to Groq's OpenAI-style schema). Implemented across `GeminiService`, `GroqService`, and `ChatbotController`.

```text
ALGORITHM ChatWithFallback(history, userMessage)
BEGIN
    TRY
        reply := GeminiService.chat(history, userMessage)
        RETURN { reply: reply, provider: 'gemini' }
    CATCH GeminiError
        log.warning('Gemini failed; falling back to Groq', exception)
        TRY
            // Groq uses OpenAI-style messages: system / user / assistant
            // Convert {role: 'model'} to {role: 'assistant'}
            reply := GroqService.chat(history, userMessage)
            RETURN { reply: reply, provider: 'groq' }
        CATCH GroqError
            log.error('Both AI providers failed', exception)
            RETURN { reply: 'Sorry, I am temporarily unavailable. Please try again shortly.', provider: 'none' }
        END TRY
    END TRY
END
```

## 3.6 UML Class Diagrams

A single class diagram of all 26 models would be unreadable. Instead we group classes by domain into six diagrams. Each shows attributes (subset), key methods, and relationships. All classes extend Laravel's Eloquent `Model`; we omit framework methods for clarity.

### 3.6.1 Identity & Access

```mermaid
classDiagram
    class User {
        +bigint id
        +string name
        +string username
        +string email
        +datetime email_verified_at
        +string password
        +string google_id
        +UserRole role
        +string avatar
        +text bio
        +string governorate
        +string phone
        +bool is_active
        +artistProfile() ArtistProfile
        +wallet() Wallet
        +cart() Cart
        +orders() Collection~Order~
        +productsAsArtist() Collection~Product~
        +commissionsAsBuyer() Collection~CommissionRequest~
        +commissionsAsArtist() Collection~CommissionRequest~
        +notifications() Collection~AppNotification~
        +favorites() Collection~Favorite~
        +addresses() Collection~Address~
        +paymentMethods() Collection~PaymentMethod~
    }
    class ArtistProfile {
        +bigint id
        +bigint user_id
        +json specialties
        +text craft_description
        +CommissionStatus commission_status
        +string display_name
        +string website
        +string instagram
        +string facebook
        +decimal average_rating
        +uint total_reviews
        +string bank_name
        +string account_number
        +string account_holder_name
        +user() User
    }
    class PersonalAccessToken {
        +bigint id
        +string tokenable_type
        +bigint tokenable_id
        +string name
        +string token "hashed"
        +datetime last_used_at
        +datetime expires_at
    }
    class UserRole {
        <<enumeration>>
        buyer
        artist
        admin
    }
    class CommissionStatus {
        <<enumeration>>
        open
        closed
    }
    User "1" -- "0..1" ArtistProfile : has
    User "1" -- "0..*" PersonalAccessToken : authenticates via
    User --> UserRole
    ArtistProfile --> CommissionStatus
```

### 3.6.2 Catalog (Product, Image, Category, Review)

```mermaid
classDiagram
    class Product {
        +bigint id
        +bigint artist_id
        +bigint category_id
        +string title
        +text description
        +decimal price
        +uint stock
        +ProductStatus status
        +json tags
        +decimal average_rating
        +uint total_reviews
        +uint sales_count
        +decimal shipping_cost
        +artist() User
        +category() Category
        +images() Collection~ProductImage~
        +primaryImage() ProductImage
        +reviews() Collection~ProductReview~
    }
    class ProductImage {
        +bigint id
        +bigint product_id
        +string path
        +smallint order
        +bool is_primary
        +product() Product
    }
    class Category {
        +bigint id
        +json name "bilingual JSON"
        +string slug
        +bigint parent_id
        +string icon
        +bool is_active
        +uint sort_order
        +parent() Category
        +children() Collection~Category~
        +products() Collection~Product~
    }
    class ProductReview {
        +bigint id
        +bigint product_id
        +bigint buyer_id
        +bigint order_id
        +tinyint rating
        +text comment
        +product() Product
        +buyer() User
        +order() Order
    }
    class ProductStatus {
        <<enumeration>>
        draft
        active
        out_of_stock
        archived
    }
    Product "1" -- "0..*" ProductImage : has
    Product "*" -- "0..1" Category : categorized by
    Category "1" -- "0..*" Category : parent_of
    Product "1" -- "0..*" ProductReview : has
    Product --> ProductStatus
```

### 3.6.3 Commerce (Cart, Order, Address, PaymentMethod)

```mermaid
classDiagram
    class Cart {
        +bigint id
        +bigint buyer_id
        +buyer() User
        +items() Collection~CartItem~
    }
    class CartItem {
        +bigint id
        +bigint cart_id
        +bigint product_id
        +uint quantity
        +cart() Cart
        +product() Product
    }
    class Order {
        +bigint id
        +bigint buyer_id
        +string order_number
        +OrderStatus status
        +decimal total_egp
        +decimal shipping_cost
        +PaymentMethod payment_method
        +PaymentStatus payment_status
        +string stripe_payment_intent_id
        +string paypal_order_id
        +json shipping_address
        +text notes
        +datetime delivered_at
        +buyer() User
        +items() Collection~OrderItem~
        +conversation() Conversation
        +refundRequest() RefundRequest
    }
    class OrderItem {
        +bigint id
        +bigint order_id
        +bigint product_id
        +bigint artist_id
        +uint quantity
        +decimal unit_price_egp
        +decimal subtotal_egp
        +order() Order
        +product() Product
        +artist() User
    }
    class Address {
        +bigint id
        +bigint user_id
        +string label
        +string recipient_name
        +string phone
        +string governorate
        +string city
        +string address
        +bool is_default
        +user() User
    }
    class SavedPaymentMethod {
        +bigint id
        +bigint user_id
        +string brand
        +string last4
        +bool is_default
        +user() User
    }
    class OrderStatus {
        <<enumeration>>
        placed
        confirmed
        shipped
        delivered
        cancelled
        refund_requested
        refunded
    }
    class PaymentMethod {
        <<enumeration>>
        stripe
        paypal
        cod
    }
    class PaymentStatus {
        <<enumeration>>
        pending
        paid
        failed
        refunded
    }
    Cart "1" -- "0..*" CartItem : contains
    Order "1" -- "1..*" OrderItem : contains
    Order --> OrderStatus
    Order --> PaymentMethod
    Order --> PaymentStatus
```

### 3.6.4 Freelance (Service, CommissionRequest, Negotiation)

```mermaid
classDiagram
    class ArtistService {
        +bigint id
        +bigint artist_id
        +bigint category_id
        +string title
        +text description
        +decimal price_min
        +decimal price_max
        +smallint delivery_days
        +tinyint revision_limit
        +json tags
        +json images
        +ServiceStatus status
        +uint total_orders
        +artist() User
        +category() Category
        +commissions() Collection~CommissionRequest~
    }
    class CommissionRequest {
        +bigint id
        +bigint buyer_id
        +bigint artist_id
        +bigint service_id
        +string title
        +text description
        +json ref_images
        +decimal budget_min
        +decimal budget_max
        +decimal agreed_price
        +date deadline
        +CommissionStatus status
        +string payment_method
        +tinyint revision_count
        +datetime delivered_at
        +datetime completed_at
        +buyer() User
        +artist() User
        +service() ArtistService
        +negotiations() Collection~CommissionNegotiation~
        +conversation() Conversation
        +refundRequest() RefundRequest
    }
    class CommissionNegotiation {
        +bigint id
        +bigint commission_id
        +bigint sender_id
        +NegotiationType type
        +decimal price_offer
        +date deadline_offer
        +text message
        +commission() CommissionRequest
        +sender() User
    }
    class ServiceStatus {
        <<enumeration>>
        active
        paused
    }
    class NegotiationType {
        <<enumeration>>
        message
        offer
        counter_offer
        accept
        decline
    }
    class CommissionStatus {
        <<enumeration>>
        pending
        negotiating
        accepted
        declined
        in_progress
        delivered
        revision_requested
        completed
        disputed
        cancelled
    }
    ArtistService "1" -- "0..*" CommissionRequest : originates
    CommissionRequest "1" -- "0..*" CommissionNegotiation : has
    ArtistService --> ServiceStatus
    CommissionRequest --> CommissionStatus
    CommissionNegotiation --> NegotiationType
```

### 3.6.5 Communication (Conversation, Message, Notification)

```mermaid
classDiagram
    class Conversation {
        +bigint id
        +ConversationType type
        +bigint reference_id
        +bigint buyer_id
        +bigint artist_id
        +buyer() User
        +artist() User
        +messages() Collection~Message~
        +order() Order
        +commission() CommissionRequest
    }
    class Message {
        +bigint id
        +bigint conversation_id
        +bigint sender_id
        +text body
        +datetime read_at
        +conversation() Conversation
        +sender() User
        +attachments() Collection~MessageAttachment~
    }
    class MessageAttachment {
        +bigint id
        +bigint message_id
        +string path
        +AttachmentType type
        +string original_name
        +message() Message
    }
    class AppNotification {
        +bigint id
        +bigint user_id
        +string type
        +json data
        +datetime read_at
        +user() User
    }
    class ConversationType {
        <<enumeration>>
        order
        commission
        direct
    }
    class AttachmentType {
        <<enumeration>>
        image
        file
    }
    Conversation "1" -- "1..*" Message : contains
    Message "1" -- "0..*" MessageAttachment : has
    Conversation --> ConversationType
    MessageAttachment --> AttachmentType
```

### 3.6.6 Financial (Wallet, Transaction, Withdrawal, Refund)

```mermaid
classDiagram
    class Wallet {
        +bigint id
        +bigint artist_id
        +decimal available_balance
        +decimal pending_balance
        +decimal total_earned
        +artist() User
        +transactions() Collection~WalletTransaction~
        +withdrawals() Collection~WithdrawalRequest~
    }
    class WalletTransaction {
        +bigint id
        +bigint wallet_id
        +TxType type
        +decimal amount
        +string reference_type
        +bigint reference_id
        +string description
        +wallet() Wallet
    }
    class WithdrawalRequest {
        +bigint id
        +bigint wallet_id
        +decimal amount
        +WithdrawalStatus status
        +string bank_name
        +string account_number
        +string account_holder_name
        +text admin_note
        +datetime processed_at
        +wallet() Wallet
    }
    class RefundRequest {
        +bigint id
        +bigint buyer_id
        +bigint order_id
        +bigint commission_id
        +RefundReason reason_category
        +text description
        +RefundStatus status
        +text admin_note
        +datetime resolved_at
        +buyer() User
        +order() Order
        +commission() CommissionRequest
    }
    class WalletService {
        <<service>>
        +hold(wallet, amount, refType, refId, desc) void
        +release(wallet, gross, refType, refId, desc) void
        +reverseHold(wallet, amount, refType, refId, desc) void
        +debit(wallet, amount, desc) void
    }
    class TxType {
        <<enumeration>>
        credit
        debit
        hold
        release
        commission_deduction
        refund
    }
    class WithdrawalStatus {
        <<enumeration>>
        pending
        approved
        rejected
    }
    class RefundReason {
        <<enumeration>>
        item_not_as_described
        not_delivered
        quality_issue
        wrong_item
        other
    }
    class RefundStatus {
        <<enumeration>>
        open
        admin_review
        approved
        rejected
    }
    Wallet "1" -- "0..*" WalletTransaction : records
    Wallet "1" -- "0..*" WithdrawalRequest : has
    WalletService ..> Wallet : operates on
    WalletTransaction --> TxType
    WithdrawalRequest --> WithdrawalStatus
    RefundRequest --> RefundReason
    RefundRequest --> RefundStatus
```

---

# 4. Implementation Aspects

## 4.1 Overall System Architecture

The Artisanal Archive is a **three-tier architecture** with a clear separation between presentation, application, and data layers, plus a band of external services. The block diagram below labels each tier with the technologies that implement it.

```mermaid
flowchart TB
    %% Client tier
    subgraph Client["🖥️ Client Tier, Browser"]
        direction TB
        WebApp["Next.js 16 App<br/>(React 19, TypeScript)"]
        UIKit["UI Layer<br/>Tailwind v4 · shadcn/ui · lucide-react"]
        State["State Layer<br/>Zustand · TanStack Query v5"]
        I18n["i18n / RTL<br/>next-intl<br/>messages/{ar,en}.json"]
        Forms["Forms<br/>React Hook Form + Zod"]
        Echo["Real-time<br/>Laravel Echo + pusher-js"]
        AxiosCli["HTTP<br/>Axios + Sanctum interceptor"]
    end

    %% Application tier
    subgraph App["⚙️ Application Tier, Server"]
        direction TB
        Laravel["Laravel 13 API<br/>(PHP 8.3+)<br/>/api/v1/*"]
        Sanctum["Auth<br/>Laravel Sanctum (SPA token)"]
        Filament["Admin Panel<br/>Filament v3 at /admin"]
        ReverbSrv["Real-time Broadcaster<br/>Laravel Reverb (self-hosted WS)"]
        QueueWorker["Queue Worker<br/>php artisan queue:work<br/>(emails, broadcasts)"]
        Services["Domain Services<br/>WalletService<br/>NotificationService<br/>GeminiService<br/>GroqService"]
        Spatie["Authorization<br/>spatie/laravel-permission"]
    end

    %% Data tier
    subgraph Data["💾 Data Tier"]
        MySQL[("MySQL 8<br/>utf8mb4_unicode_ci<br/>30+ tables")]
        Storage[/"Local Disk Storage<br/>product images, message attachments,<br/>service images"/]
    end

    %% External services
    subgraph External["🌐 External Services"]
        direction LR
        StripeAPI[/"Stripe API<br/>(sandbox)"/]
        PayPalAPI[/"PayPal API<br/>(sandbox)"/]
        OAuth[/"Google OAuth<br/>(Socialite)"/]
        GeminiAPI[/"Google Gemini API<br/>gemini-2.0-flash"/]
        GroqAPI[/"Groq API<br/>llama-3.3-70b-versatile"/]
        SmtpSrv[/"SMTP Server<br/>(transactional email)"/]
    end

    %% Edges Client ↔ App
    WebApp --> AxiosCli
    AxiosCli -- "HTTPS<br/>JSON envelope" --> Laravel
    Echo <-- "WebSocket<br/>private channels" --> ReverbSrv
    WebApp --> UIKit
    WebApp --> State
    WebApp --> I18n
    WebApp --> Forms
    WebApp --> Echo

    %% Edges App internal
    Laravel --> Sanctum
    Laravel --> Spatie
    Laravel --> Services
    Laravel --> ReverbSrv
    Laravel --> QueueWorker
    Filament --> Laravel
    Filament --> Sanctum

    %% Edges App ↔ Data
    Laravel --> MySQL
    Filament --> MySQL
    Services --> MySQL
    Laravel --> Storage

    %% Edges App ↔ External
    Services -- "PaymentIntent + webhooks" --> StripeAPI
    Services -- "Order create/capture" --> PayPalAPI
    Sanctum -- "OAuth code/token" --> OAuth
    Services -- "primary chat" --> GeminiAPI
    Services -- "fallback chat" --> GroqAPI
    QueueWorker --> SmtpSrv

    %% Style accents
    classDef tier fill:#f5f5f5,stroke:#666,stroke-width:2px
    classDef ext  fill:#fff8e1,stroke:#aa6,stroke-width:1px,stroke-dasharray:3 3
    class Client,App,Data tier
    class External ext
```

### Architecture Notes

1. **API as the single contract.** The Next.js frontend, the Filament admin panel, and any future mobile client all consume the same `/api/v1/*` routes. Filament additionally renders server-side views, but every business operation goes through the same Laravel controllers.
2. **Sanctum for SPA token auth.** The frontend stores a Bearer token in `localStorage` (managed by Zustand `authStore`). Axios attaches it to every request; on `401` the store clears and the user is redirected to login.
3. **Reverb is self-hosted.** Reverb runs as a separate `php artisan reverb:start` process and broadcasts on `private:user.{id}` for notifications and `private:conversation.{id}` for messages. The frontend uses Laravel Echo with the pusher-js adapter (Reverb is wire-compatible with Pusher) to subscribe.
4. **Queue worker decouples email & broadcast.** Outbound mail and broadcast events are dispatched to the queue (`php artisan queue:work`) so HTTP requests stay fast. NFR-015.
5. **MySQL is the single source of truth.** All R1 tables plus all R2/R3 stub tables live in one schema. Foreign keys with `cascadeOnDelete` / `restrictOnDelete` enforce referential integrity. Soft deletes preserve audit trails (NFR-017).
6. **External services are only sandbox/test endpoints.** Stripe and PayPal use sandbox keys; no live money flows. NFR-026.
7. **AI fallback is in-process.** `ChatbotController` calls `GeminiService` first; on exception it calls `GroqService` with the same system prompt. Both services share the same prompt text.

## 4.2 Tools, Technologies & Languages

The diagram in §4.1 already labels each block with its technology. The table below adds the version and license for every tool used.

### 4.2.1 Backend Stack

| Component | Tool / Version | Purpose | License |
|---|---|---|---|
| Language | **PHP 8.3+** | Backend runtime | PHP License |
| Framework | **Laravel 13** | Web framework, routing, ORM, queues | MIT |
| HTTP Auth | **Laravel Sanctum** | SPA Bearer-token authentication | MIT |
| OAuth | **Laravel Socialite** | Google OAuth integration | MIT |
| Authorization | **spatie/laravel-permission** | Role-based access control (buyer/artist/admin) | MIT |
| Admin Panel | **Filament v3** | Generated CRUD admin at `/admin` | MIT |
| Real-time | **Laravel Reverb** | Self-hosted Pusher-compatible WebSocket server | MIT |
| Database | **MySQL 8** with `utf8mb4_unicode_ci` | Persistent store; Arabic-safe collation | GPL |
| Email | **Laravel Mail** + SMTP | Transactional email (verify, refunds, withdrawals) | MIT (framework) |
| AI, primary | **Google Gemini API** (`gemini-2.0-flash`) | Chatbot completions | Google ToS |
| AI, fallback | **Groq API** (`llama-3.3-70b-versatile`) | Chatbot completions when Gemini fails | Groq ToS / Llama 3 |
| Payments, cards | **Stripe** (sandbox) | EGP card payments + webhooks | Stripe ToS |
| Payments, wallet | **PayPal** (sandbox) | EGP wallet payments | PayPal ToS |
| PDF | **dompdf** (via `barryvdh/laravel-dompdf`) | Order invoices | LGPL |
| Code style | **Laravel Pint** | PSR-12 formatting | MIT |

### 4.2.2 Frontend Stack

| Component | Tool / Version | Purpose | License |
|---|---|---|---|
| Language | **TypeScript 5.x** | Static typing for the app | Apache-2.0 |
| Framework | **Next.js 16.2.2** | React framework (App Router, RSC) | MIT |
| UI Library | **React 19** | UI rendering, `use()` hook, server components | MIT |
| Styling | **Tailwind CSS v4** | Utility-first CSS (CSS-based config) | MIT |
| Component Kit | **shadcn/ui** (Radix UI + Tailwind) | Accessible primitives (Dialog, Sheet, Select, Tabs…) | MIT |
| Icons | **lucide-react** | Icon set | ISC |
| State (global) | **Zustand** | Auth & cart stores, persisted | MIT |
| State (server) | **TanStack Query v5** | Server cache + revalidation | MIT |
| Forms | **React Hook Form** + **Zod** + `@hookform/resolvers` | Typed form validation | MIT |
| HTTP | **Axios** | Request/response with Sanctum interceptors | MIT |
| Real-time | **Laravel Echo** + **pusher-js** | Subscribe to Reverb private channels | MIT |
| i18n | **next-intl** | Bilingual messages, RTL routing | MIT |
| Toasts | **Sonner** | Toast notifications | MIT |
| Lint | **ESLint** (Next.js config) | JS/TS lint | MIT |

### 4.2.3 Infrastructure (Local Demo)

| Component | Tool / Version | Purpose |
|---|---|---|
| Web server | `php artisan serve` (built-in) on `:8000` | Local Laravel dev server |
| WS server | `php artisan reverb:start` | Local Reverb broadcaster |
| Queue worker | `php artisan queue:work` | Background jobs (email, broadcasts) |
| Frontend dev | `npm run dev` on `:3000` | Next.js dev server with HMR |
| DB | MySQL 8 local instance | App database |
| OS | Windows 11 (developer machine) | Project is OS-agnostic; runs on Linux/macOS too |

## 4.3 Prototype Screens

The Senior Project 1 rubric calls for screen captures of the proposed system. The Artisanal Archive has 35 implemented screens spanning public, buyer, artist, and admin areas. The list below is a *capture script*, fourteen screens that, taken together, demonstrate the full ICEP value proposition (e-commerce + freelance + chat + wallet + AI). Each entry names the route, the language to capture in, and a one-line caption tying the screen to a specific functional requirement.

> 📸 **How to capture:** start the dev servers (`php artisan serve`, `php artisan reverb:start`, `php artisan queue:work`, `npm run dev`), seed demo data, log in as the indicated role, navigate to the route, and save the PNG to `docs/images/<filename>` matching the names below.

### 4.3.1 Capture Script (14 screens)

| # | Filename | Route | Locale | Role | Caption / FR mapping |
|---|---|---|---|---|---|
| 1 | `01-home.png` | `/ar` | AR | Guest | Landing page, hero, featured categories, featured products. *(FR-010, NFR-012)* |
| 2 | `02-login.png` | `/ar/login` | AR | Guest | Login screen with Arabic label, language switcher visible, Google OAuth button. *(FR-003, FR-004, NFR-012)* |
| 3 | `03-register.png` | `/ar/register` | AR | Guest | Registration form, name/email/password/role. *(FR-001)* |
| 4 | `04-marketplace.png` | `/ar/products?category=jewelry&minPrice=100` | AR | Buyer | Product marketplace with filters applied; ProductCards in RTL grid. *(FR-010, FR-011, NFR-019)* |
| 5 | `05-product-detail.png` | `/ar/products/{id}` | AR | Buyer | Product detail, gallery, price, stock, reviews, artist link. *(FR-013, FR-019, FR-020)* |
| 6 | `06-cart-checkout.png` | `/ar/cart` then `/ar/checkout` | AR | Buyer | Cart page beside checkout flow (combined into one figure), payment method selector showing Stripe/PayPal/COD. *(FR-025, FR-028, FR-040)* |
| 7 | `07-order-tracking.png` | `/ar/orders/{id}` | AR | Buyer | Order detail showing status timeline (placed→confirmed→shipped→delivered) and Confirm Delivery CTA. *(FR-032, FR-035)* |
| 8 | `08-services-marketplace.png` | `/ar/services` | AR | Buyer | Services marketplace, commissionable offerings listed by artists. *(FR-045)* |
| 9 | `09-commission-request.png` | `/ar/commissions/new?service={id}` | AR | Buyer | Commission request form, title, description, ref images, budget, deadline. *(FR-046)* |
| 10 | `10-commission-thread.png` | `/ar/commissions/{id}` | AR | Buyer | Negotiation thread showing offer / counter-offer / accept timeline. *(FR-047, FR-048, FR-049)* |
| 11 | `11-chat.png` | `/ar/chat` (with conversation open) | AR | Buyer | Real-time chat scoped to an order; message just received via Reverb. *(FR-057–FR-062)* |
| 12 | `12-artist-dashboard.png` | `/en/artist/dashboard` | EN | Artist | Artist dashboard, sales stats, pending orders, commission queue, wallet preview. (English locale showcased here for variety.) *(FR-019, FR-024, FR-070)* |
| 13 | `13-artist-wallet.png` | `/en/artist/wallet` | EN | Artist | Wallet page, available/pending balance, transaction list, withdrawal request form. *(FR-063, FR-068, FR-070)* |
| 14 | `14-filament-refunds.png` | `/admin/refund-requests` | EN | Admin | Filament admin panel, refund request queue with approve/reject actions. *(FR-086, FR-092)* |
| 15 | `15-chatbot.png` | any page (chatbot widget open) | AR | Buyer | AI chatbot widget mid-conversation, replying in Arabic. *(FR-076, FR-077)* |

### 4.3.2 Screen Inventory (Reference)

For completeness, the implemented screens (35 total) are inventoried below by section. Any of these can be added to the prototype if reviewers ask for additional coverage.

**Public / Auth (8 screens):** `/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/google-callback`, `/products` (anon view).

**Buyer (15 screens):** `/`, `/products`, `/products/{id}`, `/services`, `/services/{id}`, `/cart`, `/checkout`, `/checkout/result`, `/orders`, `/orders/{id}`, `/commissions`, `/commissions/new`, `/commissions/{id}`, `/chat`, `/notifications`, `/favorites`, `/refunds`, `/refunds/new`, `/profile`, `/buyer/{username}`.

**Artist (8 screens):** `/artist/dashboard`, `/artist/{username}` (public storefront), `/artist/products`, `/artist/products/new`, `/artist/products/{id}/edit`, `/artist/services`, `/artist/services/new`, `/artist/services/{id}/edit`, `/artist/wallet`.

**Admin / Filament (10+ screens at `/admin`):** Users, Products (with relation managers for Images and Reviews), Categories, Orders (with OrderItems), Commissions (with Negotiations), Refunds, Withdrawals, Artist Services, Shipping Rates, Platform Settings, plus dashboard widgets (Stats Overview, Revenue Chart, Latest Orders).

### 4.3.3 Captured Screens

The fifteen prototype screens captured from the running platform are embedded below in the order described in the script above. Each figure caption ties the screen back to the functional and non-functional requirements it demonstrates.

![01 — Home (Arabic, RTL)](images/01-home.png)
*Figure 1 — Landing page in Arabic with RTL layout, hero section, featured categories, and featured products. Demonstrates **FR-010** (public product browsing), **FR-012** (bilingual category names), **FR-019** (artist storefront discovery), **NFR-012** (RTL support), and **NFR-019** (mobile-first design).*

![02 — Login (Arabic)](images/02-login.png)
*Figure 2 — Login screen in Arabic showing the email/password form, language switcher, and Google OAuth button. Demonstrates **FR-003** (email/password login), **FR-004** (Google OAuth), and **NFR-012** (RTL support).*

![03 — Register (Arabic)](images/03-register.png)
*Figure 3 — Account registration form with name, email, password, and role selection. Demonstrates **FR-001** (registration with role choice) and **FR-002** (email-verification flow that follows submission).*

![04 — Marketplace with Filters (Arabic, RTL)](images/04-marketplace.png)
*Figure 4 — Product marketplace with category and price filters applied; product cards arranged in an RTL grid with images, prices, and ratings. Demonstrates **FR-010**, **FR-011** (search & filter), **FR-021** (review aggregation), and **NFR-019** (responsive layout).*

![05 — Product Detail](images/05-product-detail.png)
*Figure 5 — Product detail page with image gallery, price, stock, verified-purchase reviews, and a link to the artist storefront. Demonstrates **FR-013** (full product detail), **FR-019** (artist link), and **FR-020** (verified-purchase reviews shown).*

![06 — Cart and Checkout Flow](images/06-cart-checkout.png)
*Figure 6 — Cart page next to the checkout flow, showing the item list, governorate-aware shipping selector, and the payment-method picker (Stripe / PayPal / COD). Demonstrates **FR-025** (persistent cart), **FR-028** (place order), **FR-029** (saved addresses), **FR-031** (per-governorate shipping), and **FR-040** (multi-payment checkout).*

![07 — Order Tracking](images/07-order-tracking.png)
*Figure 7 — Order detail page showing the lifecycle timeline (placed → confirmed → shipped → delivered) and the buyer's "Confirm Delivery" call-to-action. Demonstrates **FR-032** (order lifecycle) and **FR-035** (buyer-confirmed delivery that triggers wallet release).*

![08 — Services Marketplace](images/08-services-marketplace.png)
*Figure 8 — The freelance/services marketplace listing commissionable offerings from artists, with category filters and price ranges. Demonstrates **FR-045** (browse artist services).*

![09 — Commission Request Form](images/09-commission-request.png)
*Figure 9 — Custom-commission request form: title, description, reference images, budget range, and deadline. Demonstrates **FR-046** (submit commission request).*

![10 — Commission Negotiation Thread](images/10-commission-thread.png)
*Figure 10 — Negotiation thread showing offer / counter-offer / accept timeline between buyer and artist. Demonstrates **FR-047** (artist response actions), **FR-048** (structured negotiation messages), and **FR-049** (commission lifecycle).*

![11 — Real-time Chat](images/11-chat.png)
*Figure 11 — Real-time chat scoped to an order or commission, with a message just received via Reverb / Echo. Demonstrates **FR-057** (conversation per order/commission), **FR-058**–**FR-061** (send/list messages), and **FR-060** (real-time delivery via WebSocket).*

![12 — Artist Dashboard](images/12-artist-dashboard.png)
*Figure 12 — Artist dashboard with sales statistics, pending orders, commission queue, and a wallet preview. Demonstrates **FR-024** (artist product stats), **FR-070** (transaction history surfacing), and the artist-side counterpart of the commission and order flows.*

![13 — Artist Wallet & Withdrawal](images/13-artist-wallet.png)
*Figure 13 — Artist wallet page showing available balance, pending balance, the transaction list, and the withdrawal-request form. Demonstrates **FR-063** (wallet per artist), **FR-068** (withdrawal request), and **FR-070** (full transaction history).*

![14 — Filament Admin: Refund Queue](images/14-filament-refunds.png)
*Figure 14 — Filament admin panel showing the refund-request queue with approve / reject actions. Demonstrates **FR-086** (Filament admin), **FR-092** (refund decisions), and the admin's role in the dispute workflow described in §3.1.6.*

![15 — AI Chatbot Widget](images/15-chatbot.png)
*Figure 15 — AI chatbot widget mid-conversation, replying in the user's language. Demonstrates **FR-076** (platform-wide assistant), **FR-077** (bilingual responses), **FR-078** (session-only history), and **FR-079** (Gemini → Groq fallback strategy described in §3.5.5).*

---

## Appendix A, Where Each Section Comes From in the Codebase

This appendix maps each diagram and requirement back to the source-of-truth files in the repo, so reviewers can audit accuracy.

| Document Section | Source |
|---|---|
| §2.4 Functional Requirements | [backend/routes/api.php](../backend/routes/api.php), [backend/app/Http/Controllers/Api/V1/](../backend/app/Http/Controllers/Api/V1/) |
| §2.5 Non-Functional Requirements | [CLAUDE.md](../CLAUDE.md), [backend/config/](../backend/config/) |
| §3.1 Sequence Diagrams | Controller actions in [backend/app/Http/Controllers/Api/V1/](../backend/app/Http/Controllers/Api/V1/), broadcast events in [backend/app/Events/](../backend/app/Events/) |
| §3.2 ERD | [backend/database/migrations/](../backend/database/migrations/) |
| §3.4 State Diagrams | `enum` definitions in `orders` and `commission_requests` migrations |
| §3.5 Algorithms | [backend/app/Services/WalletService.php](../backend/app/Services/WalletService.php), [backend/app/Services/GeminiService.php](../backend/app/Services/GeminiService.php), [backend/app/Services/GroqService.php](../backend/app/Services/GroqService.php), [backend/app/Http/Controllers/Api/V1/RefundController.php](../backend/app/Http/Controllers/Api/V1/RefundController.php), [backend/app/Http/Controllers/Api/V1/ProductReviewController.php](../backend/app/Http/Controllers/Api/V1/ProductReviewController.php) |
| §3.6 Class Diagrams | [backend/app/Models/](../backend/app/Models/) |
| §4.1 Architecture | [CLAUDE.md](../CLAUDE.md) (canonical tech stack), [backend/composer.json](../backend/composer.json), [frontend/package.json](../frontend/package.json) |
| §4.3 Prototype | [frontend/app/[locale]/](../frontend/app/[locale]/), [backend/app/Filament/](../backend/app/Filament/) |

## Appendix B, Glossary

| Term | Definition |
|---|---|
| **ICEP** | Integrated Creator Economy Platform, the new platform category introduced by this project: a single product fusing e-commerce, freelance, social, and courses for one creator audience. |
| **R1 / R2 / R3** | Release 1 (MVP, built), Release 2 (Social, stubbed), Release 3 (Courses, stubbed). |
| **Escrow** | The model where buyer funds are held in `wallet.pending_balance` from payment until delivery confirmation, then released to `wallet.available_balance` minus platform commission. |
| **Stub route** | A route registered in `routes/api.php` that returns `501 Not Implemented` until its release activates. Allows frontend integration without backend logic. |
| **Reverb** | Laravel's self-hosted, Pusher-compatible WebSocket broadcaster used for real-time chat and notifications. |
| **Verified-purchase review** | A product review constrained by code to be writable only by buyers who have a `delivered` order containing that product. |
| **Polymorphic reference** | The `wallet_transactions.reference_type` + `reference_id` pair, which stores either an Order ID or a CommissionRequest ID, allowing one transaction log to serve both transaction kinds. |
| **System prompt** | The pinned instruction text sent on every chatbot request that defines platform policies and language behavior. Identical for Gemini and Groq. |

---

*End of Senior Project 1 documentation.*


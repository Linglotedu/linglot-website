# Linglot website: design and architecture

Date: 18 Dec 2026 · Status: owner answers folded in; v1 built from it on `build/site-v1`, changes since recorded in `docs/decisions.md`

This document says what the linglot.vn website is for, what goes on it, how it looks, how it is built
and hosted, and how it leaves room for the internal control panel. Every decision carries its reason.
Decisions marked **(Tri)** were made by Tri. Items once marked open are settled in section 17
(section 17). Everything else is a recommendation that Tri can overturn.

The research behind this document covered competitors, parent conversion, bilingual design, visual
design, content and SEO, Vietnamese law, and tech. Seven researchers worked on it, a skeptic
cross-checked each one, and a final reviewer looked for gaps. Key sources are listed in section 18.
The legal notes in section 13 record how the site meets current Vietnamese rules.

---

## 1. Intent

Linglot Academy teaches English (Cambridge levels A2–C1, IELTS, provincial HSG, thi chuyên) and Maths
(grades 6–12: small groups, the vào-10 and chuyên exams, the grade-12 graduation exam, HSG) to
secondary and high-school students. It teaches online and in person, and **online is the priority now
(Tri)**. It already has real, specific results: students at IELTS 8.0 (one with Reading 9.0), 4
provincial HSG English prizes and 12 provincial HSG Maths prizes. Today it has no website, only a
Facebook page with about 430 followers, two hotlines and Zalo.

The website has one job: **turn a parent who has just heard of Linglot into a Zalo conversation with
the centre**, and make that conversation start from trust rather than doubt. Everything else is
secondary: showing the centre, the teachers, the results and the contact details.

Why now: the December HSG results are fresh. Grade-9 parents choose vào-10 and chuyên preparation
between January and April. Tết 2027 falls on 6 Feb. A good-enough site live before Tết is worth more
than a perfect one in June.

## 2. What we know

- **Audience.** Parents decide and pay. They browse on phones and mostly arrive from Facebook or Zalo
  links, which means inside in-app browsers. Students are 11–18 and influence the choice.
- **Decided by Tri:**
  - bilingual Vietnamese/English;
  - fees are not published ("contact for the actual fee");
  - parents have given permission for everything already posted on Facebook;
  - linglot.vn is the main domain;
  - free hosting preferred;
  - online classes come first;
  - Tri delegates design and architecture decisions to the build team;
  - "we can be better than them", meaning don't copy the chains.
- **Domain.** linglot.vn is registered at P.A Việt Nam until 2031-06-08. Also owned until 2027-06-08:
  linglot.io.vn, .xyz, .cloud, .store and .online.
  - The P.A "Khởi Đầu" shared hosting expired on 2026-12-08.
  - On 2026-12-18, linglot.vn did not resolve: P.A's nameservers answered REFUSED, and there is no DS
    record. The site needs DNS fixed before anything else.
- **The control panel.** Linglot-Automated's admin page runs on the bot PC at `127.0.0.1:<port>`.
  - Access is protected by a shared token and a Host-header check.
  - Its cookies `lgl_admin` and `lgl_csrf` are host-only, with Path=/.
  - Remote access is planned "later".
- **Competition.** Online, Linglot is up against national platforms, all of which hide fees:
  - Prep and HOCMAI;
  - Clevai, with groups of 5–12;
  - Langmaster, with groups of 8–10;
  - VietJack recorded courses from 199k/month.

  Locally, the small centres' websites in Vinh are mostly broken: dead domains, expired SSL, template
  filler and numbers that contradict each other.

## 3. Goals, non-goals, anti-goals

**Goals**

1. Within 60 seconds on a phone, a parent understands three things: who Linglot teaches, why it gets
   results, and how to talk to someone.
2. Starting a Zalo chat, calling or leaving a number takes one tap from any page.
3. Every claim on the site can be checked: a year, an exam, a person, and the original post.
4. Non-technical staff can add a result, a teacher or a schedule change in Vietnamese in under five
   minutes, from a phone.
5. Pages load fast on a mid-range Android phone inside the Facebook or Zalo browser, on Vietnamese
   networks.
6. The site complies with Vietnamese law from day one (section 13).
7. `app.linglot.vn` is reserved for the control panel and nothing on the site blocks it.

**Non-goals (for now)**

- online payment or enrolment contracts on the site;
- student accounts, logins or a learning platform;
- a blog or news feed;
- a separate kids' site;
- building the control panel itself.

**Anti-goals: ways the site fails even if it works**

- Nobody links to it. Traffic depends on Facebook posts, the page button, the Zalo OA and class groups
  all pointing at it.
- Leads sit unanswered, or the site promises a reply time staff can't keep.
- Content goes stale: last year's schedule, a dead Zalo link, numbers that disagree between pages.
- It looks like every chain: a slogan hero, three icon boxes, "số 1", a countdown timer, stock
  Western children.
- It exposes children or teachers: unconsented data, certificate scans showing dates of birth, or a
  public-school teacher shown next to students from their own school.

## 4. Positioning: how Linglot beats the chains instead of copying them

The research found the chains' common formula: big totals ("500,000 học viên"), "top 1%" teachers,
outcome guarantees with heavy conditions, fake scarcity, one "Tư vấn ngay" form repeated everywhere,
and no real lesson ever shown. None of them can credibly offer what Linglot actually has. So the site
does the opposite of the formula, on purpose:

| The chains do | Linglot does |
|---|---|
| Large totals that can't be checked | Small, dated, named results, each linked to its original Facebook post |
| "Top 1% teachers", anonymous | Named teachers with their own scores and prizes, photos, and the classes they actually teach |
| Groups of 8–12 sold as "small" | The real group size, stated per programme (Maths 3–5) |
| No look inside the lesson | Real screenshots and a 60–90 s clip of an online class |
| A "sổ liên lạc" promise | A real (anonymised) example of the after-class Zalo note to parents |
| "Tư vấn ngay" and silence | A named person, a reply-time promise staff can keep, Zalo first |
| Hidden fees and surprise charges | Fees on request, but the site explains what fees depend on and what is never charged extra |

**Master positioning (recommended):**

> **Lớp online 3–5 học sinh. Một thầy cô theo con suốt khóa. Kết quả thật, tên thật.**
> ("Online classes of 3–5 students. One teacher stays with your child all course. Real results, real
> names.")

The proof that backs it up is **parent visibility**: "Học online mà thầy cô vẫn biết con đang ở đâu"
("Online, but the teacher still knows where your child is"), shown through the after-class Zalo note.

Why this one:

- Platforms can't copy small groups and named teachers without wrecking their unit economics.
- Parent visibility answers parents' documented fears about online classes: not focusing, and not
  knowing what the child actually learned.
- Local results (Phan Bội Châu, HSG Nghệ An) appear as **proof**, not as a catchment area, so the
  site still works for families nationwide.

The exam-specialist angle ("chuyên luyện thi chuyên, HSG, IELTS") goes on the programme landing pages,
not on the brand, because it would shut out ordinary grade 6–12 Maths and Cambridge students.

The "3–5" figure is confirmed for Maths. The hero uses it for every subject once the centre confirms
Tri confirms that English groups are the same size. Otherwise the hero says "lớp nhỏ" and each
programme states its own size.

**Brand architecture.** Maths and English are equal programmes inside "Linglot Academy". Maths is not
a sub-brand. Reason: 12 of the 16 provincial prizes are in Maths, so hiding Maths behind a
language-sounding name would waste the strongest proof. The descriptor is "Tiếng Anh & Toán · lớp
6–12".

## 5. Who visits, and their path

1. **The parent from Facebook or Zalo (most visitors).** Taps a shared post and lands on the home page
   or a programme page inside the in-app browser. Needs: what is this, does it work, can I trust it,
   how do I ask. Exit: a Zalo chat, a call or the form.
2. **The parent from Google**, searching "luyện thi chuyên anh online", "học toán online lớp 9 nhóm
   nhỏ" and similar. Lands on a programme page. Needs the same as path 1, plus specifics.
3. **The student (11–18)**, sent by a friend or a parent. Wants to know what a lesson is like, how hard
   it is, and who else is in the class. Exit: the "Gửi trang này cho bố mẹ" button ("send this page to
   your parents"), which shares the page.
4. **The English reader:** a bilingual or overseas Vietnamese family, a student practising English, or
   a future teacher. Needs the English core pages with the same Zalo and phone options.

## 6. Site map

Vietnamese is at the root and English under `/en/`. The slugs below are the design; the builder may
adjust them.

| Page | Vietnamese URL | English URL (launch?) | Purpose |
|---|---|---|---|
| Home | `/` | `/en/` (yes) | Section 7 |
| Online learning | `/hoc-online` | `/en/online-classes` (yes) | How a lesson works, a real clip, the parent note, tech needs, child safety |
| English by level | `/tieng-anh` | `/en/english` (yes, one combined English page) | Cambridge A2–C1, the exam programmes (no class codes, D-057) |
| Chuyên & HSG English | `/tieng-anh/thi-chuyen-hsg` | covered by `/en/english` | vào 10 chuyên Anh, HSG tỉnh |
| IELTS | `/tieng-anh/ielts` | covered by `/en/english` | Teen IELTS, with score breakdowns |
| Maths 6–12 | `/toan` | `/en/maths` (yes) | Sections for THCS, vào 10 & chuyên, THPT graduation exam, HSG |
| Teachers | `/doi-ngu` and `/doi-ngu/<ten>` | `/en/teachers` (yes) | Section 8.3 |
| Results | `/thanh-tich` | `/en/results` (yes) | "Thành tích nổi bật": selected results, grouped by exam (D-058) |
| About | `/ve-linglot` | `/en/about` (yes) | What Linglot is, how it teaches (small groups, one teacher per class), the team, real photos |
| Schedule & sign-up | `/lich-hoc` | VI only | Schedule, format, how fees work, the free level check |
| FAQ | `/hoi-dap` | VI only at launch | Shared FAQ, also reused in Zalo replies |
| Contact | `/lien-he` | `/en/contact` (yes) | Zalo, phones, Messenger, form, address of the offline premises |
| Privacy | `/chinh-sach-bao-mat` | `/en/privacy` (yes) | Section 13 |
| Legal info | `/thong-tin-phap-ly` | VI only | Operator identity, terms, complaints |

**Main navigation**, at most five items: Chương trình (Tiếng Anh, Toán, Học online) · Giáo viên ·
Thành tích nổi bật · Lịch học và đăng ký · Liên hệ. Until a teacher's profile is published, Giới thiệu
takes the place of Giáo viên (D-057). There is no "Học phí" item, because fees are not published
(Tri). On mobile, a "Menu" button sits top-left. The language link and a Zalo button sit outside the
menu, in the top bar.

**After launch (phase 2):**

- "Góc học sinh", the student corner: tips, student stories in their own words, a level quiz;
- 2–3 exam pages with teacher commentary on official papers, linked to the originals, never copied;
- English versions of the remaining pages;
- a Google Business Profile, if the offline premises qualify (section 17).

## 7. Home page, top to bottom (mobile)

There are eight sections, chosen to answer a parent's questions in the order they ask them. The FAQ
lives on its own page.

1. **Hero.** A one-sentence promise naming who, what and how:
   - for example: "Tiếng Anh & Toán lớp 6–12 · lớp online nhóm nhỏ · thầy cô có tên tuổi"
     ("English & Maths, grades 6–12 · small online groups · named teachers");
   - a real photo or still from a Linglot online class (never stock);
   - primary button "Kiểm tra trình độ miễn phí" (free level check), which leads to the form, and
     the line "Kết quả gửi qua Zalo" (results sent on Zalo);
   - secondary button "Nhắn Zalo".
2. **Proof strip.** 3–4 dated facts Tri has confirmed, for example "12 giải HSG Toán cấp tỉnh · năm
   học 2025–26", "IELTS 8.0 · Reading 9.0 · 2026". There are no animated counters.
3. **"Con đang học lớp mấy, mục tiêu gì?"** ("What grade is your child in, and what's the goal?") A
   grade × goal chooser built from chips, which routes to the right programme page. It works as plain
   links without JavaScript.
4. **Results wall preview.** 6 cards, with one parent or student quote inside the section, and a link
   to `/thanh-tich`.
5. **Teachers.** 3–4 cards, with a link to `/doi-ngu`.
6. **How online learning works.** Three steps with real screenshots, then the sample parent Zalo note.
   This is the section no competitor has.
7. **Practical facts.** Evening and weekend slots, group size, the free level check, and "Học phí:
   tùy chương trình và số buổi/tuần — nhắn Zalo để nhận báo phí trong ngày" ("Fees depend on the
   programme and sessions per week — message us on Zalo for a quote the same day"), plus what is never
   charged extra (8.6).
8. **Short form and contact.** Zalo, call, and the form, all visible together.

## 8. Conversion system

### 8.1 Calls to action

- **Offer.** The free level check: about 30–45 minutes over Zoom, run by a named teacher, with a level
  and a recommended class sent on Zalo afterwards. A trial lesson is offered only where a class has
  room, and the page says so **(open: Tri confirms capacity)**.
- **Sticky bottom bar on mobile.** Three equal labelled buttons: **Zalo | Gọi | Đăng ký**. It appears
  once the hero's buttons have scrolled away.
  - Visitors arriving from Facebook (referrer or `FBAN/FBAV` user-agent) see Messenger in the third
    slot, since they are already in Messenger's world. This is measured (8.5).
- **Desktop.** The header shows the phone number and Zalo. The contact block shows a Zalo QR code.
- **Colour rule.** Primary actions are Linglot blue with white text. Amber is never a button; it marks
  achievements and emphasis (section 10).
- **Links.** All contact links are plain HTML:
  - `https://zalo.me/<OA id or number>`;
  - `tel:+84…`;
  - `https://m.me/linglotacademy`.

  There are no SDK widgets and no `zalo://` schemes. Reason: these keep working in in-app browsers
  even when scripts are slow or blocked.

### 8.2 The form

- **Fields.** Three required:
  1. "Số điện thoại / Zalo của phụ huynh" (parent's phone/Zalo number): `type=tel`,
     `autocomplete=tel`, accepting spaces and +84;
  2. "Tên phụ huynh" (parent's name);
  3. "Con đang học lớp" (child's grade): tap chips for 6–12.

  Optional: subject chips (Tiếng Anh, IELTS, Toán, Chưa rõ) and a short note. The form never asks for
  the child's name, school or date of birth.
- **Consent.** One required, unticked box for the call-back. A separate optional, unticked box for
  course news. Both link to the privacy page (section 13).
- **Technique.** A plain `<form method=post>` to the site's own `/api/lead`. It works with JavaScript
  off; JavaScript only adds inline checks.
- **No CAPTCHA.** In-app WebViews break Turnstile, reCAPTCHA and hCaptcha, which would silently lose
  real parents. Spam defence is a honeypot field, a minimum fill time and a per-IP rate limit. A
  suspicious submission is stored with a "suspect" flag, never dropped.
- **After submitting.** An inline confirmation names who will reply and within what window, with big
  "Nhắn Zalo luôn" ("Message us on Zalo now") and "Gọi ngay" ("Call now") buttons. The phone and Zalo
  are also always printed next to the form, so if the form fails the parent still has a way in.

### 8.3 Teacher profiles

Each profile has:

- a real portrait, from one shoot with the same light and background for everyone;
- name and role;
- the classes they actually teach;
- verifiable credentials with years (IELTS overall and sub-scores, degree, their own HSG prizes);
- years teaching this age group;
- 2–3 student results from their classes, linked to the results wall;
- 2–3 sentences in their own voice about how they teach;
- a short intro video where the teacher is willing.

Rules from section 13:

- Each teacher approves their own profile in writing.
- A teacher who also works at a public school is shown only after confirming they comply with
  Circular 29. They are never shown next to results from their own school.
- The director is not a public-school teacher.

### 8.4 Results ("Thành tích nổi bật")

Each card shows:

- student (full name, or first name plus initial, as consent allows);
- school;
- exam;
- year;
- exact result (e.g. "IELTS 8.0 · L 8.5 R 9.0 W 7.0 S 7.0");
- starting point where known;
- teacher;
- a "Xem bài đăng gốc" link to the original Facebook post.

The page shows a selection, and its name says so. A total is a figure the centre itself announced, never
a count of the results listed (D-058). Totals always state their scope and period, and the same number
appears everywhere. Each entry in the CMS carries a "consent on file" flag, and the site will not publish an entry without it (section 13).
Certificate scans are shown only with the date of birth and candidate numbers redacted.

### 8.5 Measurement

- Cloudflare Web Analytics (cookieless) for pageviews.
- A first-party beacon of about 1 KB to the site's own Worker, logging `cta_click` (where and which
  channel), `form_start`, `form_submit`, `lang_switch`, UTM tags and an in-app-browser flag into D1.
- No Meta Pixel or GA4 at launch, so no cookie banner is needed (section 13). If Tri starts paid
  Facebook ads, the pixel comes later, behind a real opt-in.
- Most conversations start straight on Zalo or the phone and never reach the form. Version 1 does not
  try to log those. Instead, staff ask every new family "Anh/chị biết Linglot qua đâu?" ("How did you
  hear about Linglot?") and record the answer when they enrol. The monthly count combines form leads
  (with status from `/staff/leads`) and those answers. The Linglot Assistant bot can log Zalo leads
  automatically later.
- The number that matters is **leads → enrolments per month**, not form fills. Traffic will be a few
  hundred visits a month, so no A/B tests: change one thing per month and compare.

### 8.6 Fees, kept hidden but handled honestly

Fees stay off the site (Tri). To stop parents leaving over it, each programme page and the "Lịch học"
page:

- explain what the fee depends on: programme, sessions per week, online or in person;
- state the payment model: per month or per course;
- state the make-up and refund rules;
- state what is never charged extra;
- invite the parent to message on Zalo for a quote the same day.

The legal side of fee disclosure is in section 13. Revisit after three months of lead data: if many
leads go quiet after the price is revealed, test a "từ … đ/tháng" ("from … VND per month") floor.

### 8.7 Behind the site: speed to lead

The site only starts conversations. Enrolment depends on the reply. Before launch, the centre runs (Tri: Zalo number and Messenger, replies within 1–2 hours daily):

- who answers Zalo and form leads, on a rota;
- a reply window staff can actually keep (for example within 2 working hours, 8:00–21:00);
- an out-of-hours auto-reply;
- a reply template: level check → recommendation → schedule;
- a follow-up rule of three touches.

The site supports this with:

- an instant email alert for every lead;
- a morning digest of leads with no recorded reply;
- later, the Linglot Assistant bot posting leads into the staff Zalo group (section 12).

### 8.8 Getting traffic

- Every Facebook post that announces a result links to its card on `/thanh-tich`, with UTM tags.
- The Facebook page's CTA button and the Zalo OA menu point to the site.
- Each page has an Open Graph image: 1200×630, with the Vietnamese title on a real photo. Facebook and
  Zalo cache these previews, so the refresh steps are documented for staff.

## 9. Two languages

- **URLs.** Vietnamese at the root, English under `/en/`. There is no `/vi/` prefix and no redirect on
  `/`. Reason: the bare domain is the most-shared link, and a redirect costs a round trip on slow
  phones.
- **No automatic switching.** The site never redirects by IP or browser language; the URL decides the
  language.
- **Switcher.** A text link with the other language's own name, "English" or "Tiếng Việt", that goes
  to the equivalent page, not the home page. It sits in the top bar and the footer. No flags and no
  "VI/EN" codes.
- **hreflang.** Reciprocal vi/en tags plus `x-default` set to vi, generated from one typed route map
  that also drives the switcher and the sitemap. Vietnamese-only pages emit no hreflang.
- **Vietnamese is the master.** It is written first, by a native writer, and never translated from
  English. English is written as natural English and is itself a sample of the centre's English
  quality. Tri, or a named strong English user, signs off every English page. English pages never
  make claims the Vietnamese page doesn't. Reason: the Advertising Law expects Vietnamese as the
  complete default.
- **Bilingual at launch (Tri).** English launches with the pages marked "yes" in section 6. The CMS
  shows staff which pages lack an English version.
- **Forms of address.**
  - To parents: "phụ huynh" in headings and forms, "bố mẹ" in warm body copy (northern-central, not
    the southern "ba mẹ"), and "con" for the child.
  - To students: "em" or "bạn", never "bé".
  - In English: "students" or "teens", never "kids".
  - The centre speaks as "Linglot" or "thầy cô Linglot".

## 10. Visual design

**Direction: "a real classroom, carefully presented."** The base is calm and high-contrast for
parents. The energy comes from real photos of real students and teachers, bold result numerals and one
bright accent, not from decoration. It must look like a specific place with specific people, never a
template.

**Colour.** Sampled from the existing logo. The values are confirmed against the vector logo before
they are frozen.

- Linglot Blue `#034090`: primary actions, links, headers.
- Linglot Amber `#FBA82E`: fills only, such as the highlighter strokes, achievement chips and badges.
  It is never used for text, thin lines or icons on white or on the warm paper tint (contrast about
  1.8:1). Where amber-coloured text is needed, use amber-dark `#9A5B00`.
- Ink navy `#14213D`: body text.
- Surfaces: white, warm paper `#FFF7E8` for alternating sections, blue tint `#E7EEF9` for info panels.
- Maths accent: a deep teal, so the two subjects can be told apart without a third bright colour.
- Proportions: about 75% white or paper, 15–20% blue, 5% or less amber. No gradients, no purple or
  indigo. Every pair meets WCAG 2.2 AA.

**Type.** Be Vietnam Pro for everything:

- self-hosted WOFF2, Vietnamese and Latin subsets only, three weights (400, 600, 800), with
  `font-display: swap`;
- body 17–18 px on mobile, line-height 1.6;
- headings line-height at least 1.2, because stacked Vietnamese accents rise to about 1.15 em and
  clip in tight boxes;
- no long all-caps headings;
- a fluid type scale (ratio 1.2 on mobile, 1.25 on desktop);
- every heading component is tested with "HỌC SINH ĐẠT GIẢI NHẤT TỈNH".

Reason: Be Vietnam Pro was designed for Vietnamese and handles stacked diacritics well, and one family
keeps page weight down.

**Shape and spacing.**

- A 4 px base grid.
- 20 px side gutters on mobile; section padding 48 px on mobile and 96 px on desktop.
- Text width 60–70 characters.
- Corner radius 16 px for cards and fully round for buttons and chips.

**Signature elements**, the only decoration allowed:

1. **The results wall**: large numerals with an amber highlight.
2. **Speech-bubble frames**, taken from the logo's "L" bubble, around teacher portraits, quotes and
   testimonials. Never around third-party logos such as Zalo or Messenger.
3. Class-code chips were dropped (D-057): the codes are names of running classes, not levels.
4. **An amber hand-drawn highlighter stroke**, on at most one key phrase per section.

**Photography.** Real photos only, for people:

- one teacher portrait session;
- real Zoom screenshots, with consent;
- real certificates, redacted.

No stock images, no Western children, no AI-generated people. Illustration only in the speech-bubble
motif. A half-day photo and video shoot is budgeted.

**Motion.** Button feedback of 150–200 ms, accordion open and close, and a subtle hover lift on
desktop. No carousels, no parallax, no fade-in on every section, no animated counters. Everything else
respects `prefers-reduced-motion`.

**Icons.** One outline set (Lucide), 2 px stroke, always paired with a text label. Official marks only
for Zalo, Messenger and Facebook.

**Review gate.** Reject any screen that shows:

- a gradient;
- a slogan hero with two equal buttons;
- three identical icon boxes;
- stock or AI people;
- uniform cards everywhere;
- fade-in on everything;
- English-first copy;
- "trusted by" logos with nothing behind them;
- numbers that differ between pages.

The tokens live in one CSS-variables file, so the control panel can reuse them later in a denser,
undecorated mode.

## 11. Architecture

### 11.1 Stack

| Layer | Choice | Why | Runner-up |
|---|---|---|---|
| Site | **Astro 7** (pinned), static output, content collections, `astro:assets` images | No JavaScript by default, i18n routing that works fully static, free image optimisation at build time, typed content, fits Tri's TypeScript habits | Eleventy |
| Hosting | **Cloudflare Workers with Static Assets**, free plan | Free, allows commercial use, unlimited static requests, one Worker for the API, and Access/Tunnel/Email in the same account | Netlify Free (credit-metered); Vercel Hobby ruled out because it is non-commercial only |
| DNS | **Cloudflare**, full setup | Needed for Tunnel, Access and Email Routing; fixes today's dead DNS | — |
| Editing | **Sveltia CMS** (pinned) at `/admin/cms/`, with **Sveltia CMS Additions** for sign-in | Free, Vietnamese UI, works on phones, Vietnamese and English side by side, username and password for staff (no GitHub account needed), editor and admin roles | Pages CMS |
| Lead API | One Worker route, `POST /api/lead` | Same origin, works without JavaScript, secrets kept as Worker secrets | — |
| Lead store | **Cloudflare D1** | Free, no API keys to leak, queryable; legal note in section 13 | Google Sheets (staff-friendly, but a service-account key to guard) |
| Alerts | Worker `send_email` to verified staff addresses; optional Telegram | Instant, free; confirm the email cost on Cloudflare's pricing page during build | — |
| Staff lead view | `/staff/leads` behind **Cloudflare Access** (one-time PIN to named emails): a phone-friendly list with status buttons (new → contacted → enrolled / closed), a "who handled it" field, and CSV export | Staff need to see leads from day one, before the control panel exists, and the status is what makes the morning digest and the lead-to-enrolment count work (builder's call, see 8.5) | Email-only |
| Analytics | Cloudflare Web Analytics plus a first-party event beacon | Cookieless, so no consent banner | Self-hosted Umami (needs a server) |
| Email on the domain | **Cloudflare Email Routing**: `lienhe@` and `tuyensinh@linglot.vn` forwarded to the centre's Gmail | Free; receiving is enough for now | Zoho Mail Free, if staff must send from @linglot.vn |

### 11.2 Repository layout

> The content files and the sign-in have changed since: one file per page and per entry, with a `vi:` and an
> `en:` half (D-060), and sign-in with GitHub (D-055). Below is the original design.

```
linglot-website/
  src/                    Astro site (pages, components, layouts)
    content/              collections: teachers, programmes, results, stories, faq, settings (vi+en)
    i18n/routes.ts        the single route map: pageId -> { vi, en }
    styles/tokens.css     design tokens, shared later with the control panel
  public/admin/cms/       Sveltia CMS (pinned build) + config.yml
  worker/                 the Worker: /api/lead, /api/event, /staff/*, static asset serving
  migrations/             D1 schema
  wrangler.jsonc          no secrets; secrets via `wrangler secret put` and GitHub Actions secrets
  docs/                   this design, plans, the staff guide (in Vietnamese)
```

- **Deploys.** GitHub Actions builds and deploys on push to `main`. Other branches get preview
  deploys. CMS edits commit straight to `main`, because Sveltia saves to one branch and branch
  protection would break staff edits. Protect code changes with rulesets that exempt the CMS app.
- **Dependencies.** Renovate or Dependabot, merged by hand, because Astro and Sveltia release very
  often.
- **The repo is public (Tri).** No secrets, no lead data and no unconsented media ever go in it.
  Photos are resized on upload in the CMS to stay under GitHub size limits.

### 11.3 Data: leads

The D1 table `leads` holds:

- `id`, `created_at`;
- parent name, phone (normalised), grade, subjects, note;
- `lang`, `page`, `utm_*`, `in_app` flag, `suspect` flag;
- consent record: `consent_contact`, `consent_news`, the exact checkbox text version, timestamp, page
  URL and language;
- `status` (new, contacted, enrolled, closed) and `handled_by`.

Leads not converted within 12 months are deleted automatically by a scheduled Worker. A D1 export runs
weekly as a backup.

### 11.4 DNS move (first build task)

1. Add the linglot.vn zone in Cloudflare.
2. At P.A: turn off DNSSEC if it is on (there is no DS record today), then set Cloudflare's two
   nameservers. P.A supports Cloudflare DNS for its domains.
3. Once the zone is active, turn on DNSSEC in Cloudflare and add the DS record at P.A.
4. Canonical host is the apex `linglot.vn`, with `www` redirecting to it.
5. Point the other domains at Cloudflare and 301-redirect them to linglot.vn, or let them lapse in
   June 2027.

The old P.A hosting does not need renewing.

### 11.5 Vietnamese networks

VNPT and Viettel reach Cloudflare through Singapore or Hong Kong (about 30 ms, which is harmless for a
static site). There are unconfirmed July 2026 reports of VNPT trouble that was fixed by turning off
Cloudflare's ECH.

Before launch:

- test `linglot.vn/cdn-cgi/trace` and load time from VNPT, Viettel and FPT lines and from 4G;
- check whether the ECH setting can be changed on the Free plan;
- keep a written plan B: Pro plan, or a DNS-only fallback to a second static host.

Page weight is the lever that matters most (section 14).

## 12. Room for the control panel

> Live since December 2026, on a rented server: see `docs/app-subdomain-plan.md`. Below is the original design.

- **The name.** `app.linglot.vn`. It is reserved now, and no public DNS record is created until the
  panel ships. It is never put under a path like `/admin`: the panel's cookies are host-only with
  Path=/ and its URLs are root-relative, so a path would mean rewriting it, while a subdomain isolates
  it as it stands.
- **When remote access is wanted:**
  - `cloudflared` runs as a Windows service on the bot PC, with ingress `app.linglot.vn →
    http://127.0.0.1:<port>`;
  - `httpHostHeader: 127.0.0.1:<port>`, so the panel's existing Host check passes with no code change;
  - `access.required: true`, so the tunnel itself rejects requests without a valid Access token;
  - a Cloudflare Access policy for named staff emails, using one-time PIN rather than Google sign-in,
    because Google blocks sign-in inside Zalo's in-app browser;
  - the panel's own token stays as a second factor. It is shared by everyone, so rotate it when staff
    leave.
  - noindex and Disallow-all on `app.*`.
- **What the website does now so nothing blocks this:**
  - never set cookies with `Domain=linglot.vn` (host-only or `__Host-` cookies only);
  - HSTS without `includeSubDomains`/`preload` until `app.*` is confirmed working over TLS;
  - a separate Worker and config per app;
  - the design tokens kept in a shareable file;
  - the marketing site's analytics and scripts never run on `app.*`.
- **Later integration.** The bot can pull new leads from an authenticated `/api/leads/pending`
  endpoint (or a Cloudflare Queue) and post them into the staff Zalo group. That is cheaper than the
  paid Zalo OA API. Check Zalo's terms first, because the bot automates a personal account.

## 13. Law and compliance (Vietnam, as in force on 18 Dec 2026)

These notes record how the site meets the rules in force on 18 Dec 2026.

1. **Personal data: Law 91/2025/QH15 and Decree 356/2025 (both in force since 1 Jan 2026), with
   fines under Decree 330/2026.**
   - A new bilingual privacy page that does not cite the repealed Decree 13/2023. It covers:
     - the controller's identity;
     - the data collected and each purpose;
     - the legal basis (consent);
     - where data is stored, naming every foreign service: Cloudflare, Google, Facebook/Messenger,
       Zoom;
     - retention;
     - who can see the data;
     - the data subject's rights and how to use them;
     - the contact for data requests: cô Hà, with Tri as backup.
   - The form's consent design follows 8.2, with the consent record stored (11.3).
   - A one-page staff procedure: answer data requests within 2 working days; delete on request;
     honour "stop contacting me"; report breaches within 72 hours.
2. **Cross-border transfer.** Storing data on foreign clouds counts as a cross-border transfer. The
   small-business exemption may not cover the Article 20 dossier (Form 09, due within 60 days).
   Linglot already sends data abroad through Messenger, Google and Zoom, so treat this as **one
   centre-wide dossier** covering every foreign tool, not as a reason to avoid Cloudflare.
3. **Children and published results.** Showing a student's name, photo, school or score needs consent
   from the parent **and** from the student (age 7+). Tri confirms consent exists for everything on
   Facebook.
   - Recommendation: from now on, collect a one-page written consent per student that covers the
     website as well as Facebook. The CMS "consent on file" flag reflects that, and unpublishing on
     request takes one click.
   - Until a student's consent is confirmed for the website, their card shows grade, school and result
     without a name or photo.
4. **No tracking pixels at launch.** Tracking for advertising needs opt-in consent, with fines of up
   to 70m VND. Cookieless analytics avoid the banner. Third-party embeds are also avoided: Maps is a
   static image with a link, YouTube uses click-to-load from `youtube-nocookie`, and fonts are
   self-hosted.
5. **Advertising claims.** Circular 12/2026 (in force 5 Jul 2026) bans "nhất", "số 1", "duy nhất",
   "tốt nhất", "hàng đầu", "best" and similar unless proof (a survey or award) is shown on the page.
   - No "cam kết đầu ra", "bao đậu" or guaranteed bands.
   - Every number has a year, a scope and evidence kept on file.
   - No comparisons that name competitors. The positioning in section 4 compares formats, never
     brands.
6. **Tutoring rules: Circular 29/2024 as amended by Circular 19/2026.**
   - Paid tutoring in school subjects (all Maths; school English, HSG, chuyên) must disclose subjects,
     hours, location, format, schedule, teachers and fees before enrolment, either on the website OR
     posted at the premises.
   - Since fees stay hidden (Tri), the plan is:
     - post the dated Form 02, fees included, at the premises;
     - send the same Form 02 PDF on Zalo to every family before enrolment. Online families never see
       the premises, and Consumer Protection Law 19/2023 also expects disclosure before a remote
       contract.
   - IELTS and general English skills courses are outside Circular 29.
   - Teachers who also work at public schools must report to their principal, and may not charge
     their own school students (see 8.3).
7. **Business identity.** The footer and the legal page show:
   - legal name;
   - registration number and issuing body;
   - address, phone, email;
   - terms;
   - complaint handling.

   The site uses "Trung tâm" or "Trung tâm Ngoại ngữ" only if Linglot holds the matching licence
   (Decree 125/2024); Linglot holds its licence (Tri). A lead form is not an online ordering function, so no MOIT
   notification is needed. Re-check if online enrolment or payment is ever added.
8. **Website type.** The site counts as an "internal website" under Decree 147/2024 (no licence) as
   long as it publishes only Linglot's own content and never republishes press articles.
9. **The domain.** Check that the registrant of linglot.vn at P.A is the business or Tri, with current
   details. Inaccurate registrant details can get a .vn domain suspended.
10. **Account ownership.** The domain, Cloudflare, GitHub and the Zalo OA are owned by the business,
    each with 2FA and two admins, so the site does not depend on one person.

## 14. Quality bar

- **Performance**, on a mid-range Android phone inside the Facebook or Zalo browser:
  - LCP ≤ 2.0 s (target 1.5 s), CLS ≤ 0.05, INP ≤ 200 ms;
  - at most 30 KB of JavaScript per page (the form and the chooser only);
  - hero image ≤ 120 KB, AVIF or WebP with `srcset`;
  - critical page weight under 100 KB.
- **Accessibility.** WCAG 2.2 AA:
  - visible labels;
  - 48 px touch targets;
  - inputs ≥ 16 px (no iOS zoom);
  - errors shown in text, not by colour alone;
  - correct `lang` attributes;
  - full keyboard access;
  - native `<details>` for the FAQ.
- **Real-device test matrix** before launch:
  - Android Chrome, the Facebook in-app browser, the Zalo in-app browser, iOS Safari, Messenger;
  - for each, test the form submit, `zalo.me`, `tel:` and `m.me` links, the language switch and the
    share preview;
  - the VNPT, Viettel and FPT network checks from 11.5.
- **Reliability.**
  - An uptime check on `/api/lead`.
  - During enrolment season, a "0 leads in 48 h" alert.
  - The form's fallback phone and Zalo numbers are always visible.
- **Freshness.**
  - Every schedule shows "Cập nhật ngày …" (last updated).
  - The copyright year is generated automatically.
  - A quarterly content check, on the calendar.

## 15. Launch plan

**Phase 1, the MVP, target live around 25 Jan 2027 (before Tết):**

- DNS move;
- all Vietnamese pages in section 6;
- the English pages marked "yes";
- the form and Worker;
- the staff lead view;
- the CMS;
- analytics;
- the privacy and legal pages;
- the test matrix.

**The critical path is content, not code.** Tri and cô Hà supply:

1. the facts and decisions in section 17;
2. a verified list of results with years and evidence, plus consent status;
3. per teacher: photo, credentials, classes and two sentences;
4. the centre's programme list and group sizes (questions 1–2 of the list);
5. per programme: target grades, group size, sessions per week, make-up and refund rules;
6. 3–5 real Zoom class screenshots and, if possible, a 60–90 s clip;
7. one anonymised example of the after-class Zalo note;
8. the FAQ questions parents really ask on Zalo.

The build team drafts all the copy from these; staff correct the facts.

**Phase 2 (Feb–Apr 2027):**

- Góc học sinh, the student corner;
- 2–3 exam-commentary pages and a free mock test;
- the remaining English pages;
- a Google Business Profile, if eligible;
- bot posting leads to Zalo;
- a review after 3 months of lead data: CTA wording, the Messenger slot, a fee floor.

**Seasonal calendar:**

- January: HSG results go up and the chuyên/vào-10 push starts.
- May–June: vào-10 exams, then results.
- August: new school year intake.

## 16. Approaches considered

**How it is built**

| Approach | Trade-off | Verdict |
|---|---|---|
| A. Astro static + Cloudflare (Workers, D1, Access, Tunnel) + Sveltia CMS | Free; fastest pages; one vendor for hosting, DNS, the lead API, the staff view and the future panel access; CMS in Vietnamese. Cost: depends on Cloudflare, and Vietnamese routing goes via SIN/HKG. | **Chosen** |
| B. Next.js on Vercel + a headless CMS (Sanity/Storyblok) | Polished developer experience. But Vercel Hobby forbids commercial use (Pro is about $20/month), it adds a React runtime for ~15 mostly static pages, the CMS has English UIs, and there's a second vendor. | Rejected |
| C. WordPress on P.A Việt Nam hosting (renewed) | In-country server; familiar editor. But PHP to patch, slower pages, no git deploys, a monthly fee, and nothing to help with the control panel. | Rejected |
| D. Astro + Netlify + Decap/Pages CMS | Close to A and works. Credit-metered bandwidth, and no built-in tunnel or identity gate for the panel. | Runner-up |

**What it says**

| Approach | Trade-off | Verdict |
|---|---|---|
| A. Small live online groups, named teachers, real results, parent visibility | Hard for platforms to copy; answers online-class fears; uses existing proof. Needs real media and a reply discipline. | **Chosen** |
| B. Exam specialist (chuyên, HSG, IELTS) | Sharp, but excludes ordinary grade 6–12 Maths and Cambridge students. | Used on programme pages only |
| C. Local Nghệ An centre | Weak local competition online. But it contradicts the online-first priority and caps reach. | Local proof only; local SEO in phase 2 |
| D. Copy the chain formula (big numbers, "Tư vấn ngay", promos) | Familiar to parents. But Linglot can't win on scale, superlatives are now illegal without proof, and it looks like everyone else. | Rejected (Tri: "be better than them") |

## 17. Owner decisions

### 17.1 Answered by Tri (18 Dec 2026)

1. **Consent.** The permission Linglot holds covers the website. The results wall launches with names
   and photos for every result already posted on Facebook, and the CMS "consent on file" flag starts
   ticked for those entries. New results get the same permission before they are posted.
2. **Legal form.** Linglot is a properly registered company. The footer shows its legal name, tax code
   and registered address (cô Hà to supply). The data-law exemptions for micro and small companies
   apply.
3. **Teachers.** Some teachers also teach elsewhere, kept well separated. Tri says Linglot does not
   teach school curriculum content; the fee-sheet plan in 13.6 covers Circular 29 either way for
   the Maths classes. Each teacher still approves their own profile.
4. **Lead replies.** A staff Zalo number and Facebook Messenger, answered every day, usually within 1–2
   hours. The site promises "thường trả lời trong 1–2 giờ, 8h–22h" ("usually replies within 1–2 hours,
   8:00–22:00"), and the out-of-hours message says the reply comes the next morning. The Zalo number's
   privacy setting must let strangers find it by phone number; this is checked from a phone that is
   not a contact.
5. **Editing** (built as D-055 and D-060 say). cô Hà, mostly on a laptop, in two ways:
   - **in the CMS interface** (Sveltia, Vietnamese UI, username and password);
   - **by asking an AI agent** in Vietnamese ("thêm thành tích IELTS 7.5 của em X"). To support this,
     all content lives as simple Markdown/YAML files with one file per teacher, result and programme,
     and the repo carries a Vietnamese `AGENTS.md` content guide: where each kind of content lives,
     the claims rules (section 13.5), the consent rule, and "preview before publishing".
6. **Ads.** No Facebook or Zalo ads planned. The site stays cookieless with no consent banner.
7. **Data contact.** cô Hà, with Tri as backup.
8. **English reviewer.** Tri, with cô Hà.
9. **Accounts.** There is no Cloudflare account for Linglot yet. Tri creates one under the Linglot
   Gmail and adds cô Hà as a second admin. The code stays in the Linglotedu GitHub org.
10. **P.A Việt Nam.** Change the nameservers in P.A's panel. P.A already documents setting up Cloudflare
    DNS and DNSSEC for its domains (its support reply of June 2026 links that guide), so this is
    expected to work.
11. **Extra domains.** No preference. linglot.io.vn, .xyz, .cloud, .store and .online are left alone
    and lapse in June 2027 unless someone renews them.

### 17.2 Still to come from cô Hà

These are business facts. They are collected in Vietnamese in `docs/cau-hoi-cho-trung-tam.md`:

- group sizes;
- the free level check and trial lesson;
- the offline address;
- schedules;
- the parent report;
- fee terms;
- teacher details;
- results;
- the company's legal details;
- the parent FAQ;
- the alert email.

None of them blocks starting the build. They fill the content.

**Left to the builder:** component structure, exact slugs, CMS field layout, test tooling, CSS
architecture, and the copy itself (drafted from the supplied facts, then checked by staff).


## 18. Key sources

- Tutoring rules: Circular 19/2026/TT-BGDĐT (Công báo no. 245, in force 15 May 2026), amending
  Circular 29/2024. thpt-ngogiatu-daklak.edu.vn/wp-content/uploads/2026/05/2026_245_19_2026_TT-BGDDT.pdf
- Personal data:
  - Law 91/2025/QH15 and Decree 356/2025: ketoananpha.vn/luat-bao-ve-du-lieu-ca-nhan-nam-2025;
    luatvietnam.vn (Decree 356)
  - Fines under Decree 330/2026: gvlawyers.com.vn (Aug 2026 legal alert)
  - EY Vietnam alerts (Jul 2025, Mar 2026)
- Advertising claims: Circular 12/2026/TT-BVHTTDL. luatvietnam.vn
- E-commerce: E-commerce Law 122/2025, Articles 11 and 14. hethongphapluat.com
- Internal websites and .vn domains: Decree 147/2024. luatvietnam.vn; tapchicongthuong.vn
- Zalo usage, 81.3M monthly users: vietnamplus.vn/zalo-co-813-trieu-nguoi-dung-hang-thang-post1127226.vnp
- Showing prices: nngroup.com/articles/show-price/; hockeystack.com (State of pricing, Dec 2025)
- Google Business Profile eligibility: support.google.com/business/answer/3038177
- Hosting and limits:
  - Cloudflare Workers Static Assets, D1 and Turnstile limits: developers.cloudflare.com
  - Vercel Hobby terms (fair use)
  - Netlify pricing
- Site framework: Astro i18n, docs.astro.build/en/guides/internationalization/; Astro 7.5.2 release
  (15 Dec 2026)
- CMS: Sveltia CMS and Sveltia CMS Additions, github.com/sveltia
- Vietnamese ISP routing to Cloudflare: datuan.dev/posts/cloudflare-cham/
- Competitors reviewed: VUS, ILA, Apollo, Language Link, IELTS Fighter, Prep, HOCMAI, Clevai,
  Langmaster, Marathon, AMA Vinh, Bingo Vinh, A Plus, The IELTS Workshop
- Linglot-Automated admin code: `packages/admin/src/server.ts`, `auth.ts` (cookies and Host check)

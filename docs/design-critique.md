# Linglot website: merged design critique

Merged from three reviews (visual craft and brand, trust and conversion on a phone, Vietnamese and English copy). Where reviews disagreed, spec §10 and §4 decided. Items are ranked by how much they affect a parent choosing a centre. Gaps already accepted (no real photos, hidden teacher profiles, fees not shown) are not counted as defects.

## Overall verdict

Linglot already reads as a real, specific centre and not a chain: its copy is calm and honest, it shows named students with skill-by-skill IELTS scores, the after-lesson Zalo note sits in the first screen, and Zalo and phone are one tap away everywhere. The biggest weakness is that a site built on "one named teacher" names no adult at all, gives no address, no legal operator and no province, so a careful parent cannot tell who is behind it. The proof is also aimed at the wrong place: the home results preview has no Maths result although Maths holds 12 of the 16 provincial prizes, and the /thanh-tich wall is 19 identical, ungrouped cards that hide that achievement. Under the content, repeated layouts (the same half-empty hero on nine subpages, identical card grids, three-column icon rows) are what still make parts of the site feel like a template, more than the missing photos do. Fix the identity, the proof and the thank-you step first; most of the rest is layout and copy work on data the site already has.

## Fix before launch

### Critical

**1. No named adult anywhere on the site**
- **Page:** all pages; most visible on /doi-ngu, home hero note, /hoc-online, /cam-on (and EN equivalents).
- **Element:** every "thầy cô Linglot", the sample-note signer "Cô giáo lớp B1.7" / "Class B1.7 teacher", the thank-you message.
- **Problem:** the positioning (§4) is "named teachers" and "a named person, a reply-time promise", and /doi-ngu promises "Người dạy con là người bố mẹ biết tên", but no adult is named. To a parent choosing a small centre, an anonymous centre looks like the chains it claims to beat. Hiding full profiles (accepted) does not require hiding every name.
- **Fix:** with cô Hà's agreement, add a named-founder block on /ve-linglot ("Ai đứng sau Linglot": name, role, one sentence in her own voice; text only until the portrait exists) and one line under the home hero note: "Cô Hà, người sáng lập, trực tiếp kiểm tra trình độ và trả lời Zalo". The director is not a public-school teacher, so §8.3 allows this. Sign the sample note "Cô <tên> · lớp B1.7" (EN "Ms <name> · class B1.7"). Name the person who replies in the thank-you copy (item 4) and the form aside (item 19).

**2. No address, legal operator or province**
- **Page:** footer (all pages), /lien-he, /thong-tin-phap-ly, /ve-linglot.
- **Element:** footer description, contact methods, "Đơn vị vận hành website".
- **Problem:** the site says Linglot runs in-person classes, and its proof is HSG Nghệ An and Phan Bội Châu, yet no street address, city or province appears ("Nghệ An" occurs on zero pages of the build). The legal page names the operator only as "Linglot Academy". Spec §6 puts the offline address on /lien-he, and §13 requires operator identity. To a parent about to pay tuition, a centre that hides where it is looks risky.
- **Fix:** on /lien-he add a "Lớp học trực tiếp" card: street, ward, TP Vinh, Nghệ An, plus a plain Google Maps link. In the footer, one line under the description: "<Tên pháp nhân / hộ kinh doanh> · <địa chỉ>, TP Vinh, Nghệ An · MST/ĐKKD <số> · thành lập <năm>". Fill the same fields on /thong-tin-phap-ly. If the premises cannot be published yet, print at least "Lớp trực tiếp tại TP Vinh, Nghệ An" and the legal operator name.

**3. Home results preview has no Maths result**
- **Page:** / and /en/, "Bảng vàng Linglot".
- **Element:** the result cards (5 now; §7 asks for 6).
- **Problem:** the preview is 3 × IELTS 8.0 and 2 × HSG Tiếng Anh. Maths, 12 of the 16 provincial prizes and the strongest proof (§4 brand architecture), is missing, and Maths teal never appears. A Maths parent scrolls through the main proof section and sees nothing for their child. Three identical "8.0" blocks in a row read as filler, and IELTS 8.0 rows are exactly what competitors like PREP also show.
- **Fix:** show 6 cards: 2 HSG Toán Giải Nhì (e.g. Đào Lê Hoàng, Hoàng Đức Minh, different schools), 2 HSG Tiếng Anh, 2 IELTS (Anh Thư 8.0; Chương with R 9.0). Lead with a Maths prize and alternate subjects so no two identical figures sit side by side. Use the teal subject label on Maths cards. Below 640px show 3 full cards, then the other 3 as compact 56px rows (prize | name | school | link icon). Add the one parent or student quote §7 asks for, in a speech-bubble frame.

**4. Thank-you step loses the lead**
- **Page:** /cam-on, /en/thank-you, inline form confirmation.
- **Element:** confirmation copy.
- **Problem:** VI says Linglot "sẽ gọi hoặc nhắn Zalo để hẹn giờ tư vấn": no reply window (the EN page has one), no number, no name, and "tư vấn" instead of the level check the form promised. A first Zalo message from an unknown number goes to "Tin nhắn từ người lạ", where many parents never see it. §8.2 requires the confirmation to name who replies and when.
- **Fix:** "Linglot đã nhận số của anh/chị. Trong 1–2 giờ (8h–22h), cô <tên> sẽ nhắn Zalo từ số 0961 704 435 để hẹn giờ kiểm tra trình độ cho con. Anh/chị lưu số này để tin nhắn không bị vào mục "Người lạ". Gửi sau 22h thì sáng mai Linglot nhắn ạ." Add a "Lưu số Linglot" vCard link beside the big "Nhắn Zalo luôn" and "Gọi ngay" buttons. EN: "Thanks, we have your number. Within 1–2 hours (8:00–22:00, Vietnam time) <name> will message you on Zalo from 0961 704 435 to arrange your child's free level check. Save the number so the message doesn't land in 'Strangers'."

**5. /thanh-tich wall is uniform, ungrouped and Maths comes last**
- **Page:** /thanh-tich, /en/results.
- **Element:** "Từng kết quả" grid (19 cards, about 9,700 css px at 360px).
- **Problem:** 19 cards of the same shape with the same 800-weight prize text and amber stroke: the "uniform cards everywhere" pattern the §10 gate rejects. "6 Nhì, 4 Ba, 2 KK in Maths in one year" is far stronger as one block than as 12 tiles, and a Maths parent has to scroll past the English cards to reach them. All 12 Maths cards link to the same Facebook post without saying so, which looks fake when a parent taps two of them. The intro "Nhiều kết quả có bài đăng" undersells, since every card has one.
- **Fix:** group by exam, Maths first, with a sticky row of plain anchor chips: "Tất cả · HSG Toán tỉnh (12) · HSG Anh tỉnh (4) · IELTS (3)". Each group opens with a heading block: "HSG Toán tỉnh Nghệ An · năm học 2025–26", a teal step-5 "12" and "6 Nhì · 4 Ba · 2 KK", one link "Bài đăng gốc · 12 giải · <dd/mm/2026>", then a roster table (Giải | Học sinh | Trường), one 44–48px row per student. Keep full cards only for IELTS, where the L/R/W/S chips carry information. Intro: "Mỗi kết quả đều có link tới bài đăng gốc trên Facebook của Linglot." Add 1–2 longer stories (§8.4 asks for 3–5) once a family agrees.

**6. Nine subpage heroes share one half-empty silhouette**
- **Page:** /toan, /tieng-anh, /tieng-anh/ielts, /tieng-anh/thi-chuyen-hsg, /doi-ngu, /hoc-online, /ve-linglot, /lien-he, /thanh-tich at 1280px (and EN).
- **Element:** page hero.
- **Problem:** eyebrow, H1, lead, button, Zalo link and check line all sit in the left 55%, and the right 45% of the first screen is empty. One silhouette across nine pages is the strongest "generated" signal on the site, and the first screen is the best place for each page's own proof.
- **Fix:** give each right column one page-specific artefact from existing data: /toan the teal "12" prize block; /tieng-anh the A2 → B1 → B2 → C1 ladder of class-code chips (item 16); /tieng-anh/ielts Chương's card with R 9.0; /tieng-anh/thi-chuyen-hsg the 4 HSG Anh prizes; /hoc-online the Zalo note; /lien-he the Zalo QR; /ve-linglot the founder block (item 1). Leave the left column as it is. On mobile the artefact follows the buttons.

**7. "Kết quả gửi qua Zalo" reads as exam results**
- **Page:** hero CTAs on /, /thanh-tich, /lien-he, /doi-ngu, /hoi-dap, /ve-linglot and EN equivalents.
- **Element:** reassurance line "Kết quả gửi qua Zalo · Thường trả lời trong 1–2 giờ, 8h–22h" / "Results sent on Zalo".
- **Problem:** §7 means the level-check result, but under every hero, and above all on the results page, a parent reads "kết quả" as exam results.
- **Fix:** attach it to the level-check button only, worded "Kiểm tra miễn phí · kết quả gửi qua Zalo" / "Free · level report sent on Zalo". Remove it from the heroes of /thanh-tich, /lien-he, /hoi-dap and /ve-linglot (see item 21 for the reply-time half).

### Important

**8. Result figures are unscoped, undersized and inconsistent**
- **Page:** /, /toan, /tieng-anh, /tieng-anh/ielts, /tieng-anh/thi-chuyen-hsg, /thanh-tich (and EN).
- **Element:** proof strip (12 / 4 / 8.0) and result cards.
- **Problem:** figures render at step 4 (~43px), not the brand sheet's step-5 result size. Labels wrap mid-bracket at 360px ("(6 / Nhì") and mix languages ("8.0 IELTS Overall · 3 học viên (Reading đến 9.0)"). Desktop columns are unequal (448/384/448). "cấp tỉnh" names no province and "2026" is ambiguous with "năm học 2025–26". Cards leave out the teacher and the starting point that §8.4 requires.
- **Fix:** figures in var(--step-5); grid-template-columns: repeat(3, 1fr). Two-line labels, first line 600 weight, scope line step −1 ink-soft, identical on every page (§10 gate: numbers never differ): "giải HSG Toán tỉnh Nghệ An" / "năm học 2025–26 · 6 Nhì · 4 Ba · 2 KK"; "giải HSG Tiếng Anh tỉnh Nghệ An" / "năm học 2025–26"; "3 học sinh đạt IELTS 8.0" / "1 bạn đạt 9.0 kỹ năng Đọc · 2026". EN: "Nghệ An provincial Maths HSG prizes", "3 students at IELTS 8.0" / "one with 9.0 in Reading · 2026". On each card add "Lớp B2.5 · Cô <tên>" (or "Toán 9.1 · Thầy <tên>") once teachers consent, and "Đầu vào: B1 (9/2025)" or "IELTS 6.5 → 8.0" where known.

**9. The Zalo note does not look like a Zalo message**
- **Page:** home hero, /hoc-online (and EN).
- **Element:** "Ví dụ tin nhắn bố mẹ nhận sau buổi học" card.
- **Problem:** the one thing no competitor shows is styled as a generic white card, so it reads as a testimonial or marketing copy. Its opening is stiff ("Chào anh chị, hôm nay lớp B1.7 học…").
- **Fix:** restyle as a chat thread without copying Zalo's own UI or logo: header row with a 32px round avatar showing the teacher's initial and "Cô <tên> · lớp B1.7" in 600 weight; message bubble in blue tint #E7EEF9, 16px radius (§10) with a 4px tail corner taken from the logo's L-bubble; timestamp "21:05 · Thứ Ba" in step −1 ink-soft; a short right-aligned parent reply ("Dạ em cảm ơn cô ạ") in white with a border. Open the note "Cô chào anh chị ạ. Hôm nay lớp B1.7 học…". Caption: "Ví dụ tin nhắn thật, đã ẩn tên học sinh". When real screenshots arrive, swap in a cropped, redacted one.

**10. Fee block is missing three of the five §8.6 items**
- **Page:** /lich-hoc, /toan, /tieng-anh, /tieng-anh/ielts, /tieng-anh/thi-chuyen-hsg, /hoi-dap, home "Trước khi đăng ký".
- **Element:** "Học phí được tính thế nào" block.
- **Problem:** no payment model, no make-up/refund rule, nothing on what is never charged extra. "Mỗi lớp một mức học phí, nên Linglot báo phí riêng cho từng gia đình" does not follow and hints that families pay different prices; "báo phí" echoes "báo giá"; the home page explains fees differently. Without these, "nhắn Zalo" reads as the chains' price-hiding.
- **Fix:** one shared fee block everywhere: "Học phí tùy chương trình, số buổi mỗi tuần và học online hay trực tiếp. Bố mẹ nhắn Zalo, Linglot gửi học phí cụ thể ngay trong ngày." Then three lines (values from cô Hà): "Đóng theo tháng (hoặc theo khóa <n> buổi), không bắt đóng trước cả năm." / "Con nghỉ có báo trước: <học bù / bảo lưu>. Nghỉ giữa khóa: hoàn phí các buổi chưa học." / "Không thu thêm: buổi kiểm tra trình độ, tài liệu, tin nhắn sau buổi, phí Zoom." Replace "báo phí" with "gửi học phí" site-wide. Link "Chính sách học phí và hoàn phí" from the FAQ fee answer.

**11. "Đội ngũ" is a dead end, and "Lịch học & đăng ký" is missing from the nav**
- **Page:** /doi-ngu, /en/teachers, main navigation.
- **Element:** page content; nav (currently Học online · Tiếng Anh · Toán · Đội ngũ · Thành tích).
- **Problem:** the nav slot promises people and the page delivers a hero, three icon columns and a form, which is a worse trust break than having no page. The §6 nav item "Lịch học & đăng ký" is absent.
- **Fix:** rebuild /doi-ngu around an "Ai dạy lớp nào" list from approved facts: first name, subject, class-code chips and one credential ("Cô Hà · Tiếng Anh · B2.5, C1.1 · IELTS <x>"), plus the founder block. No empty portrait frames until profiles are approved. Restore the §6 nav: Chương trình (Tiếng Anh, Toán, Học online) · Giáo viên · Thành tích · Lịch học & đăng ký · Liên hệ.

**12. No proof in the home first screen**
- **Page:** / at 360px.
- **Element:** hero and proof strip.
- **Problem:** the first ~780px show the promise, CTA and Zalo note but no result; the strip starts around 1,000px. A parent arriving from Facebook decides in seconds whether to scroll.
- **Fix:** keep the §7 order (hero, then strip) and do not duplicate the figures in the hero. Instead trim the subhead to two lines ("Tiếng Anh, IELTS, thi chuyên và Toán lớp 6–12. Hết mỗi buổi, thầy cô nhắn bố mẹ qua Zalo."), and on mobile make the strip a compact first row (the "12" block, full width) so it starts inside the first screen at 360 × 780.

**13. Heading weight falls back to system fonts on first visit**
- **Page:** all pages.
- **Element:** Be Vietnam Pro 800 @font-face.
- **Problem:** the 800 face is font-display: optional and not preloaded (only 400 is). Most visitors arrive once, from Facebook or Zalo on mobile data, so headings and result figures often render in Roboto/SF for the whole visit. §10 specifies swap.
- **Fix:** switch both 800 faces to font-display: swap (the size-adjusted "Be Vietnam Pro Fallback" already limits shift) and preload the vietnamese-800 and latin-800 WOFF2 files with `<link rel="preload" as="font" type="font/woff2" crossorigin>`.

**14. /hoc-online leaves the main online-class fears unanswered**
- **Page:** /hoc-online, /en/online-classes, /toan.
- **Element:** page body; "Bố mẹ thường hỏi" (2 questions).
- **Problem:** lesson length and lessons per week appear nowhere on the site; nothing says how a Maths teacher sees handwritten working over Zoom (/toan claims it without saying how); nothing on what happens when a child drifts off; no progress check beyond the daily note.
- **Fix:** add a "Một buổi học cụ thể" block: "Mỗi buổi <90> phút, nghỉ 5 phút giữa giờ, <2> buổi/tuần." / "Con làm bài ra vở, giơ lên camera hoặc chụp gửi vào nhóm lớp; thầy cô chữa từng bước trên bảng chung." / "Nếu con mất tập trung, thầy cô gọi tên con trả lời và ghi vào tin nhắn sau buổi." / "Cuối mỗi tháng: bài kiểm tra ngắn và tin nhắn tổng kết." Grow the FAQ to 5–6 questions (buổi học dài bao lâu, học Toán online chữa bài thế nào, con nhút nhát có theo được không, có ghi hình buổi học không). Values from cô Hà.

**15. Featured card and numeral sizes look broken**
- **Page:** /, /thanh-tich, /tieng-anh at 1280px and 360px.
- **Element:** the featured two-column IELTS card; the first card in 3-up rows.
- **Problem:** the featured card has the figure on the left, a hairline divider and the name floating halfway down an empty right half. The first "8.0" is larger, with a wider stroke, than identical 8.0s beside it, which reads as a bug or as ranking students with the same score.
- **Fix:** one numeral size for every ordinary card, with card internals on fixed row slots (grid-template-rows: subgrid). Drop the featured variant from grids; keep a horizontal layout only for a true story card (figure and skill chips left; name at step 2, school, class chip, starting point, "Xem bài đăng gốc" right; align-items: start; no divider).

**16. Class-code chips are footnotes, and Maths shows a single code**
- **Page:** /tieng-anh, /toan, /lich-hoc.
- **Element:** "Mã lớp và sĩ số" / "Một số mã lớp tại Linglot".
- **Problem:** a §10 signature element renders as tiny unfilled dot-text at step −1. On /toan one "Toán 9.1" chip floats in an empty full-width band, which suggests one Maths class under a "lớp 6–12" promise and clashes with the 12-prize claim.
- **Fix:** chips at step 0, 600 weight, 36px tall, fully round; blue-tint fill with blue text for English, teal-tint #E1F1EF with teal text for Maths. On /tieng-anh lay them out as a ladder with meanings ("A2 · mới bắt đầu" → "B1.7" → "B2.5" → "C1.1 · thi chuyên / IELTS 7+"). On /toan list every real Maths code; if only one exists, remove the band and write "Lớp Toán xếp theo khối; sau buổi kiểm tra, Linglot báo lớp còn chỗ."

**17. Headings split Vietnamese compound words**
- **Page:** site-wide, worst at 360px.
- **Element:** h1–h3 with text-wrap: balance.
- **Problem:** "Kiểm tra trình / độ qua Zoom", "Trước khi đăng / ký", "Bố mẹ nhận tin / nhắn". To a Vietnamese reader this looks careless.
- **Fix:** keep balance, but bind compounds with U+00A0 via a small build-time helper over heading strings (trình độ, đăng ký, tin nhắn, học sinh, thầy cô, học phí, chuyên Toán). Add "Kiểm tra trình độ qua Zoom" at 360px to the heading test beside "HỌC SINH ĐẠT GIẢI NHẤT TỈNH".

**18. Three-identical-columns pattern repeats**
- **Page:** home "Học online ở Linglot diễn ra thế nào" (desktop), /hoc-online "Vì sao học online…", /ve-linglot "Cách Linglot dạy" (/doi-ngu covered in item 11).
- **Element:** equal icon or numbered-disc columns.
- **Problem:** the §10 gate rejects "three identical icon boxes". The same blue numbered disc marks real steps, unordered principles (five in a 2-column grid with an orphan) and chooser steps, so numbering means nothing.
- **Fix:** numbered discs only for the real 3-step process, laid out on desktop as a horizontal timeline with a connecting rule. On /ve-linglot and /hoc-online use a single-column list with bold lead-ins, no numbers.

**19. Desktop form aside is half-empty and has no Zalo QR**
- **Page:** every page with the form (desktop); /lien-he.
- **Element:** "Muốn nói chuyện ngay?" aside.
- **Problem:** two buttons, then a large empty column beside a tall form. §8.1 requires a Zalo QR on desktop, which is how a parent on a laptop moves to their phone. On /lien-he the aside repeats the four contact cards above it.
- **Fix:** position: sticky; top: 96px; add a 160px Zalo QR captioned "Quét bằng Zalo trên điện thoại" and "Cô <tên> trả lời tin nhắn, 8h–22h". On /lien-he drop the aside and put the QR in the Zalo card. Heading above the /lien-he form: "Hoặc để lại số, Linglot nhắn lại" (it currently promises a call while the body promises Zalo); EN "Or leave your number and we'll message you".

**20. /thanh-tich buries results under the hero**
- **Page:** /thanh-tich (mobile), /en/results.
- **Element:** hero.
- **Problem:** parents arriving from a Facebook result post see eyebrow, H1, a five-line lead, buttons, check line and the strip; the first result is about 1.3 screens down.
- **Fix:** one-sentence lead ("Tên thật, năm thi, điểm từng kỹ năng; chỉ đăng khi gia đình đồng ý."). Move the button pair below the first result group. Give each result an anchor (#ket-qua-<slug>), use those URLs in Facebook posts, and mark the :target row with a 2px amber outline.

**21. Reply-time line repeated up to five times per page**
- **Page:** every page.
- **Element:** "Thường trả lời trong 1–2 giờ, 8h–22h" (header strip, hero, under the form button, footer, body text).
- **Problem:** repeated this often on a phone it becomes a stamp, not a commitment.
- **Fix:** keep it next to the form button and on /lien-he only. EN: "Usually replies within 1–2 hours, 8am–10pm", with "(Vietnam time)" only on /en/contact.

**22. Highlighter on every figure**
- **Page:** home, /thanh-tich.
- **Element:** amber highlighter stroke.
- **Problem:** §10 allows the stroke "on at most one key phrase per section". It is on every result figure (≈19 on /thanh-tich), so it stops signalling anything and pushes amber past 5%.
- **Fix:** stroke on the hero phrase and on the single top figure of each group (the Maths "12", the 8.0 with R 9.0). Other figures plain ink 800.

**23. Class codes are never explained**
- **Page:** /tieng-anh, /lich-hoc, /en/english.
- **Element:** H1 "Tiếng Anh theo trình độ Cambridge, từ A2 đến C1" and the class-code intro.
- **Problem:** parents know CEFR or the MOET bậc 1–6, and the ".7" in B1.7 is never explained, so the sentence meant to show "where your child is" explains nothing.
- **Fix:** keep "Cambridge" in the H1 (spec §6), and add: "Mã lớp cho biết trình độ theo khung CEFR (A2 ≈ bậc 2, B1 ≈ bậc 3, B2 ≈ bậc 4, C1 ≈ bậc 5). Số sau dấu chấm là chặng trong bậc đó, ví dụ B1.7 là chặng 7 của B1." (adjust to the centre's real numbering). Rename the /lich-hoc heading to "Tiếng Anh theo trình độ" so the programme has one name.

**24. English pages carry Vietnamese sentence shapes**
- **Page:** /en/, /en/about, /en/teachers, /en/online-classes.
- **Element:** "One teacher, all course long", "Online, and the teacher still knows where your child is".
- **Problem:** the English pages are a sample of the centre's English, and these calques are visible to any native reader. "where your child is" also reads as physical location.
- **Fix:** H1 "Small live online classes, with the same teacher all the way through."; H3 "The same teacher from start to finish"; body "stays with the class for the whole course"; /en/online-classes H1 "Online, and the teacher still knows exactly where your child is up to". Keep the Vietnamese H1 "Học online mà thầy cô vẫn biết con đang ở đâu": it is the §4 proof line and reads naturally in Vietnamese.

**25. IELTS intro promises test dates the cards don't show**
- **Page:** /tieng-anh/ielts, /en/english.
- **Element:** "…đủ từng kỹ năng Nghe, Đọc, Viết, Nói, kèm ngày thi."
- **Problem:** cards show only "2026", on the page whose claim is "we publish exactly what is true".
- **Fix:** add the month to each IELTS card ("IELTS · 03/2026"); otherwise change to "kèm năm thi".

## Polish later

1. **/lien-he contact grid:** 3 + 1 layout leaves an orphan card and the Facebook URL breaks mid-word. Use repeat(2, 1fr) on desktop, one column on mobile; link text "Trang Facebook Linglot Academy"; add "Nếu bố mẹ đang dùng Facebook" to the Messenger card.
2. **Long button labels (home, /tieng-anh, /toan, /lich-hoc):** "Nhắn Zalo hỏi lịch và học phí" wraps at 360px with the icon pinned left. Use display: inline-flex; justify-content: center; gap: 8px and "Nhắn Zalo hỏi học phí"; link "Chuẩn bị và an toàn →"; EN "Ask about fees", "Setup and safety →". Keep "Kiểm tra trình độ miễn phí" on the primary button (§7 wording).
3. **Grade chooser:** chips at 360px are 46 × 48 ovals with a heavy border; on desktop ~300px of empty space. 7-column grid, 44 × 44, border-radius 50%, 1.5px var(--line-strong), selected state blue fill with white text; on desktop stack grade row above goals in one centred 720px column.
4. **Heading colour:** all headings are ink, so blue sits far below the brand's 15–20%. Set h2 and results-group headings to var(--blue) (§10 "blue: headers"); keep h1 and body ink.
5. **Phone placeholder:** "0912 345 678" in dark grey looks prefilled. Use "Ví dụ: 0912 345 678" and a lighter ::placeholder colour that still passes AA.
6. **Header at 360px:** "English" takes ~60px beside the Zalo pill. Show "EN" (lang="en", aria-label "English version") under 400px and give the space to "Nhắn Zalo" with the official Zalo mark at 20px (§10 allows official marks).
7. **English class size:** "sĩ số từng lớp, Linglot báo khi bố mẹ nhắn Zalo" sounds evasive beside the exact Maths 3–5. Once cô Hà confirms, state "Lớp Tiếng Anh tối đa <n> học sinh".
8. **/ve-linglot "Linglot làm gì cho phụ huynh":** the section is about not promising scores. H2 "Linglot không hứa trước điểm số"; body "Linglot chỉ hứa những gì nằm trong tay mình: lớp nhỏ, một thầy cô cả khóa, tin nhắn sau mỗi buổi và trả lời bố mẹ trong 1–2 giờ." EN H2 "What we promise, and what we don't".
9. **EN level-check block:** "…on Zoom with a Linglot teacher; we tell you their name beforehand." / "…the times when that class still has places." / "If there's room in the right class, your child can try one lesson before you decide."
10. **Form labels:** "Rather talk now?" → "Prefer to talk now?"; lower-case "(optional)" and "(không bắt buộc)" on every field.
11. **/thanh-tich redaction line:** "Linglot giữ bản gốc bảng điểm và giấy chứng nhận. Ảnh chụp đăng lên đều đã che ngày sinh và số báo danh."
12. **Naming consistency:** one programme name, "Tiếng Anh theo trình độ"; capital "Tiếng Anh" only as subject or programme name, "tiếng Anh" for the language in sentences. Use "học sinh" rather than "học viên" in results copy.
13. **/toan stock phrases:** H2 "Con đang ôn cho kỳ thi nào?" (EN "Which exam is your child working towards?"); "…luyện tốc độ làm bài và bớt các lỗi cẩu thả."
14. **/tieng-anh/ielts reasons:** "Học sinh cần IELTS để xét tuyển đại học, miễn thi ngoại ngữ tốt nghiệp THPT, hoặc muốn biết chính xác trình độ tiếng Anh của mình."
15. **Repeated "Linglot" as subject (/lich-hoc, /lien-he, /ve-linglot, /thong-tin-phap-ly):** "Cho Linglot biết con học lớp mấy và muốn học gì; thường trong 1–2 giờ sẽ có trả lời." Legal: "…anh/chị nhắn Zalo hoặc gọi cho Linglot. Linglot ghi nhận ngay và trả lời trong 2 ngày làm việc."
16. **Post thumbnails on result cards:** a parent inside the Facebook in-app browser may not tap away to check. Add a 64px thumbnail of the original post image (announcement graphic, or certificate with date of birth and candidate number redacted) in a 16px-radius frame on IELTS cards and on each group header.

### Making the most of the accepted gaps when they arrive

- **Photos:** follow §10 (one shoot, same light and background). In priority order: a home-hero still of a real Zoom gallery with student tiles blurred and the named teacher sharp; one screenshot per step on /hoc-online (level-check call, gallery with cameras on, a redacted real Zalo note); on /toan, a notebook held to the camera with the teacher's annotation. Never a collage in the hero; it would compete with the Zalo note.
- **Teacher profiles:** portraits in the L-bubble frame on /doi-ngu, the home teachers section (§7.5) and next to each result's teacher line; each profile linked from the "Lớp B2.5 · Cô <tên>" line on result cards.
- **Fees:** if the §8.6 three-month review shows leads going quiet after the quote, the shared fee block (item 10) is where a "từ … đ/tháng" floor would go.

## What makes it distinctive: keep

- **The after-lesson Zalo note in the first screen.** No competitor shows one. Restyle it (item 9); never move it below the fold.
- **Real names, schools and skill-by-skill scores** (L/R/W/S chips) linked to original Facebook posts, set against the chains' unscoped totals.
- **Restraint:** no gradients, no carousels, no animated counters, no mascots or stock children, one bright accent, disciplined tokens. This already sets it apart from VUS, PREP, IELTS Fighter, Clevai and the Vinh centres.
- **The honest, calm Vietnamese voice:** "bố mẹ", "con", "anh/chị", the polite "ạ", and "không hứa trước điểm số".
- **Contact that works inside in-app browsers:** header Zalo pill, sticky Zalo | Gọi | Đăng ký bar, plain zalo.me and tel: links.
- **Class codes and Maths teal** as the visual signature of a real centre's structure; make them bigger (item 16), not new.

## Resolved between reviews

- Bubble radius: 16px from §10, not 28px.
- Font loading: swap, as §10 states, rather than keeping "optional".
- "Một thầy cô" in the Vietnamese H1 is kept: it is the §4 master line. The VI "biết con đang ở đâu" line is kept for the same reason; only the English is changed.
- No proof chip row added to the home hero: it would duplicate the strip, which §7 places directly after the hero; the hero is tightened instead (item 12).
- "Cambridge" stays in the /tieng-anh H1 (§6); CEFR and bậc are explained underneath.
- "Giáo viên" stays in the nav (§6) and its page is filled, rather than swapping the slot out; "Lịch học & đăng ký" is added as the fifth item.
- Result counts checked against dist/: 19 cards on /thanh-tich, 5 on home.

---

## Orchestrator rulings (local session, 18 Dec 2026)

- **Do now, in full:** items 3, 5, 6, 7, 8 (layout, scope and labels), 9, 11 (nav per §6; /doi-ngu without unapproved profiles) and every other item that uses data already in the repo.
- **Province:** state "Nghệ An" (and "TP Vinh" for in-person classes) where the critique asks. The HSG prizes are Nghệ An provincial and the schools are in Vinh.
- **Data that is not in yet:** items 1, 2, 4 and 10 depend on facts from the centre (question list `docs/cau-hoi-cho-trung-tam.md`). These are:
  - the founder's name and role, and whether she agrees to be named;
  - the street address;
  - the legal name and tax code;
  - which number is the Zalo number;
  - the fee terms.

  Build each block driven by `settings` fields, render it only when the field is filled, and use generic but true wording until then. For example, the thank-you message should say "Linglot sẽ nhắn Zalo từ số <settings.zalo>" with the save-number tip. Never show placeholders.
- **Contradictions with the spec stay as the critique resolved them:** bubble radius 16px, `font-display: swap`, Cambridge kept in the H1.

# Hướng dẫn cho trợ lý AI: sửa nội dung website linglot.vn

Tệp này dành cho trợ lý AI mà cô Hà hoặc anh Trí nhờ sửa nội dung website
Linglot Academy. Người nhờ thường viết bằng tiếng Việt, ngắn gọn, ví dụ: “thêm thành tích IELTS 7.5
của em Nguyễn Minh Anh”, “đổi số điện thoại thứ hai”, “thêm câu hỏi về học thử”.

Trả lời người nhờ bằng tiếng Việt, câu ngắn, không dùng thuật ngữ lập trình. Họ không đọc mã nguồn:
hãy nói kết quả (“Đã thêm thành tích, trang Thành tích nổi bật sẽ cập nhật sau khoảng 5 phút”), không nói
tên tệp trừ khi họ hỏi.

## 1. Việc được làm và không được làm

**Được sửa** (nội dung):

- các tệp `.md` và `.yaml` trong `src/content/` — toàn bộ nội dung của website (xem mục 3); **không** sửa
  các tệp `.ts` trong thư mục đó;
- `src/assets/uploads/` — ảnh tải lên.

**Không tự ý sửa** khi chưa có anh Trí đồng ý, kể cả khi được nhờ:

- `worker/`, `migrations/`, `wrangler.jsonc` (máy chủ, cơ sở dữ liệu đăng ký);
- `src/pages/`, `src/components/`, `src/layouts/`, `src/styles/`, `src/views/`, `src/i18n/` (giao diện);
- `.github/`, `scripts/`, `tests/`, `package.json`, `package-lock.json`, `astro.config.mjs`;
- `public/_headers`, `public/admin/cms/config.yml`.

Nếu yêu cầu cần sửa những chỗ này (ví dụ “thêm một trang mới”, “đổi màu nút”), nói với người nhờ rằng
việc này cần anh Trí, và ghi lại yêu cầu. Khi anh Trí đã đồng ý sửa mã, đọc trước
`docs/superpowers/specs/2026-12-18-linglot-website-design.md`, `docs/decisions.md` và `README.md`, và
chạy `npm run verify && npm run e2e` trước khi commit.

**Không bao giờ** đưa vào kho mã: mật khẩu, mã bí mật, số điện thoại hay tên phụ huynh để lại qua form
đăng ký, tên hay ảnh của học sinh khi gia đình chưa đồng ý, ảnh giấy chứng nhận (thành tích chưa có ô
ảnh, nên mọi ảnh chứng nhận tải lên chỉ nằm trong kho mã công khai mà không hiện trên web), bằng cấp,
điểm, lời hay ảnh của một giáo viên khi chính giáo viên chưa đồng ý bằng văn bản (`draft: true` chỉ ẩn
trên web, tệp vẫn công khai trên GitHub).

## 2. Các bước mỗi lần sửa (bắt buộc)

1. **Hiểu yêu cầu và hỏi lại khi thiếu.** Với thành tích luôn cần: họ tên học sinh, kỳ thi, kết quả,
   năm (hoặc tháng, ngày thi), và **gia đình đã đồng ý đăng chưa**. Chưa có đồng ý thì **chưa tạo
   tệp** (kho mã là công khai). Trường, link bài đăng Facebook thì có càng tốt. Không tự đoán con số.
2. **Sửa hoặc thêm tệp** theo mẫu ở mục 4. Mỗi thành tích, giáo viên, câu hỏi là **một tệp riêng**.
3. **Không đổi con số tổng** khi thêm hay gỡ thành tích: đó là con số trung tâm đã công bố, không phải
   số thành tích đang đăng. Chỉ sửa khi trung tâm công bố con số mới (mục 5).
4. **Kiểm tra.** Cần Node.js 24 (xem `.nvmrc`). Trên Windows, mở PowerShell ở thư mục kho mã và chạy
   `. .\scripts\env.ps1` trước; nếu thư mục `.tools` chưa có Node 24, cài Node.js 24 từ nodejs.org.
   `node -v` phải ra `v24…`; nếu Astro báo "Node.js vXX is not supported" thì đang dùng sai bản Node.
   ```bash
   npm ci                 # lần đầu, hoặc khi package-lock.json thay đổi
   npm run lint:claims    # kiểm tra từ ngữ bị cấm (nhanh)
   npm run verify         # dựng website và chạy toàn bộ kiểm tra (vài phút)
   ```
   `verify` phải báo thành công. Nếu lỗi, đọc thông báo, sửa nội dung (mục 7), chạy lại.
5. **Xem trước:** `npm run dev`, mở `http://localhost:4321/` và trang liên quan (ví dụ
   `/thanh-tich`, `/toan`, `/en/results`). Kiểm tra trên khổ điện thoại nếu được.
6. **Tóm tắt cho người nhờ** những gì sẽ thay đổi trên website, và **chờ họ đồng ý**.
7. **Đăng:** commit lên nhánh `main` với lời nhắn tiếng Việt rõ ràng (ví dụ “Thêm thành tích IELTS
   7.5 của Nguyễn Minh Anh”), rồi push. Thay đổi chỉ gồm nội dung (mục 3) tự triển khai sau khoảng 5
   phút (GitHub Actions → Cloudflare). Thay đổi có đụng tới tệp khác (ví dụ con số trong một tệp
   `.astro`) phải chờ anh Trí duyệt trên GitHub; khi đó báo người nhờ rằng website cập nhật sau khi
   anh Trí duyệt. Khi đang có một thay đổi chờ duyệt, các lần lưu nội dung sau cũng chờ theo. Mở
   `https://linglot.vn` để xác nhận, rồi báo lại người nhờ.

Nếu không có quyền push lên `main`, hoặc lần triển khai trên GitHub Actions báo lỗi, dừng lại và báo
anh Trí kèm thông báo lỗi.

## 3. Nội dung nằm ở đâu

| Nội dung | Tệp | Ghi chú |
|---|---|---|
| Thành tích nổi bật của học sinh | `src/content/results/<kỳ-thi>-<ten-khong-dau>.yaml` | một tệp mỗi kết quả; web chỉ đăng một phần thành tích |
| Giáo viên | `src/content/teachers/<ten-khong-dau>.md` | `draft: true` = chưa hiện trên web |
| Chương trình học | `src/content/programmes/{tieng-anh-cambridge,thi-chuyen-hsg-anh,ielts,toan}.md` | chỉ có 4, không thêm hay xóa |
| Câu hỏi thường gặp | `src/content/faq/<ten>.yaml` | một tệp mỗi câu |
| Cảm nhận của phụ huynh | `src/content/quotes/<ten-khong-dau-cua-con>.yaml` | đúng lời phụ huynh, chỉ ghi tên gọi của con (“Mẹ của Thùy Dương”), có link bài đăng, gia đình đã đồng ý |
| Số liệu nổi bật (đầu trang chủ) | `src/content/stats/stats.yaml` | con số trung tâm đã công bố, kèm năm hoặc năm học (mục 5) |
| Liên hệ, Zalo, công ty, cách tính học phí, một buổi học (số phút, số buổi mỗi tuần, giờ học) | `src/content/settings/site.yaml` | ô trống thì web không hiện khối đó |
| Người sáng lập (`founder`, cả `founder.teacher`), địa chỉ và giờ mở cửa lớp trực tiếp (`offlineAddress`, `offlineHours`), năm thành lập và giấy phép giáo dục (`company.founded`, `company.licence`) | `src/content/settings/site.yaml` | để trống tới khi trung tâm xác nhận; tên người sáng lập chỉ điền khi cô đồng ý (mục 4) |
| Sĩ số, hình thức lớp | câu hỏi `class-size.yaml`; trường `groupSize` của từng chương trình để trống | Linglot có kèm 1:1, nhóm 3–5, nhóm 10–15 và lớp 15–25, chọn theo nhu cầu của con (D-053). Khi `groupSize` trống, web nói về hình thức lớp (câu `CLASS_FORMATS` trong `src/lib/classes.ts`, viết trong mã). Chỉ điền `groupSize` khi mọi lớp của chương trình có cùng sĩ số, và báo anh Trí |
| Mã lớp (B1.7, B2.10, Toán 9.1…) | không ghi ở đâu trên web | đây là tên các lớp đang chạy trong trung tâm, không phải trình độ và không phải lớp để đăng ký (D-057). Web chỉ nói trình độ Cambridge A2–C1 và khối lớp 6–12. `npm run verify` báo lỗi khi một trang có mã lớp |
| Ảnh | `src/assets/uploads/` | tối đa khoảng 1600 px, dưới 4 MB |

Tên tệp: chữ thường, không dấu, nối bằng gạch ngang. “Nguyễn Minh Anh” → `nguyen-minh-anh`; “Đặng” →
`dang`.

Mọi chữ hiện trên web có hai bản: `vi` (bắt buộc, viết trước) và `en` (tiếng Anh, có thể để trống nếu
chưa có; khi đó trang tiếng Anh không hiện mục đó hoặc dùng câu mặc định).

## 4. Mẫu cho từng loại nội dung

### Thêm một thành tích IELTS

`src/content/results/ielts-nguyen-minh-anh.yaml`:

```yaml
student: Nguyễn Minh Anh
school: THPT chuyên Phan Bội Châu
exam: ielts
label:
  vi: IELTS 7.5
  en: IELTS 7.5
scores: { L: 8.0, R: 8.0, W: 6.5, S: 7.0 }
overall: "7.5"
date: "2027-01-15"
sourceUrl: https://www.facebook.com/linglotacademy/posts/pfbid...
consent: true
featured: false
```

### Thêm một giải học sinh giỏi

`src/content/results/hsg-toan-tran-van-binh.yaml`:

```yaml
student: Trần Văn Bình
school: THCS Đặng Thai Mai
exam: hsg-toan
label:
  vi: HSG Toán cấp tỉnh, Giải Ba
  en: Provincial Maths competition, third prize
prize: Giải Ba
date: "2027-03"
sourceUrl: https://www.facebook.com/linglotacademy/posts/pfbid...
consent: true
featured: false
```

- `exam` chỉ nhận: `ielts`, `hsg-anh`, `hsg-toan`, `chuyen` (thi vào 10 chuyên), `cambridge`,
  `english-challenge`, `other`.
- `prize` viết đúng một trong: `Quán quân`, `Giải Nhất`, `Giải Nhì`, `Giải Ba`, `Giải Khuyến khích`
  (web xếp theo thứ tự này). Tiếng Anh: champion, first prize, second prize, third prize, honourable
  mention. Tiếng Anh gọi kỳ thi là “competition”, không viết “HSG”.
- `date`: `"2027"`, `"2027-03"` hoặc `"2027-03-15"`, luôn trong dấu ngoặc kép. Giải HSG cấp tỉnh ghi cả
  tháng: web xếp các giải này theo năm học (tháng 9 đến tháng 8).
- English Challenge là cuộc thi trên truyền hình **tỉnh Nghệ An**, không phải cấp quốc gia: tên kết quả
  ghi mùa và tỉnh, ví dụ `English Challenge mùa 9 · Nghệ An, Quán quân`.
- Chứng chỉ Cambridge (`exam: cambridge`): tên kết quả ghi trình độ và tên kỳ thi, ví dụ
  `Cambridge C1 Advanced`; không ghi điểm hay xếp hạng (Grade) trên chứng chỉ.
- `overall` (IELTS): luôn có số sau dấu chấm, trong dấu ngoặc kép: `"7.5"`, `"8.0"` (không viết `"8"`).
- Giải HSG cấp tỉnh: tên tiếng Việt (`label.vi`) phải có đúng chữ “cấp tỉnh”, nếu không giải đó nằm ở
  một nhóm riêng, dưới các giải cấp tỉnh. Website coi mọi giải cấp tỉnh là của tỉnh Nghệ An; giải cấp tỉnh
  của tỉnh khác thì chưa tạo tệp, báo anh Trí.
- `sourceUrl`: link **đến đúng bài đăng** (mở bài trên Facebook, bấm vào thời gian đăng, chép link có
  `/posts/`). Khi đó thẻ hiện “Xem bài đăng gốc”.
- `featured: true` cho kết quả được chọn trước trong nhóm kỳ thi của nó trên trang chủ và các trang
  chương trình (lấy lần lượt HSG Toán, IELTS, HSG Tiếng Anh, thi chuyên, English Challenge, Cambridge).
  Chỉ bật cho 2–3 kết quả; hỏi người nhờ trước khi đổi.
- `start` (không bắt buộc): trình độ khi con bắt đầu học, ví dụ `{ vi: "B1 (9/2025)" }`; dưới tên học
  sinh hiện “Đầu vào: …” (trên thẻ IELTS và trong bảng giải HSG). Chỉ ghi khi người nhờ nói rõ.
- Trang Thành tích nổi bật tự xếp theo kỳ thi (Toán trước) và không đếm số kết quả; mỗi kết quả có link
  riêng `linglot.vn/thanh-tich#ket-qua-<tên tệp>` để dán vào bài Facebook.
- `teacher`: tên tệp của giáo viên (ví dụ `co-ha`), chỉ khi hồ sơ giáo viên đó đã công khai. Giáo viên
  có `publicSchool: true` (đang dạy ở trường công lập) không bao giờ hiện tên trên thành tích. Chỉ
  trường này quyết định thành tích nào hiện trên trang hồ sơ của giáo viên.

### Gỡ một thành tích (gia đình xin gỡ)

Làm việc này trước mọi việc khác:

1. **Xóa hẳn tệp** của thành tích đó trong `src/content/results/`, và ảnh liên quan trong
   `src/assets/uploads/` nếu có. (Đổi `consent: false` không đủ: tên và trường vẫn nằm trong kho mã
   công khai trên GitHub, và `npm run verify` báo lỗi khi có tệp `consent: false`.)
2. Chạy `npm run verify`, đăng ngay. Con số tổng giữ nguyên (mục 5).
3. Báo anh Trí: lịch sử của kho mã vẫn còn bản cũ; anh Trí quyết định có cần xóa cả lịch sử không.

Thành tích **chưa** được gia đình đồng ý thì **chưa tạo tệp**, kể cả để giữ chỗ: ghi lại yêu cầu và
tạo tệp khi người nhờ báo gia đình đã đồng ý. Không có tệp `consent: false` nào trong kho mã.

### Thêm hoặc sửa giáo viên

Bốn hồ sơ giáo viên đã có sẵn (`co-ha`, `huong-giang`, `lam-nhi`, `thai-huu-tri`, chỉ có tên): sửa
đúng tệp đó, không tạo tệp mới cho cùng người. Mẫu dưới đây dùng một tên và số liệu **bịa**: không
bao giờ chép bằng cấp, điểm hay số năm của mẫu vào hồ sơ thật; chỉ ghi điều chính giáo viên đã cung cấp.

`src/content/teachers/tran-thi-mai.md`:

```markdown
---
name: Trần Thị Mai
role:
  vi: Giáo viên Tiếng Anh, phụ trách lớp IELTS
  en: English teacher, IELTS classes
subjects: [Tiếng Anh]
credentials:
  - text: { vi: "IELTS 8.5 (Reading 9.0)", en: "IELTS 8.5 (Reading 9.0)" }
    year: 2024
yearsTeaching: 8
voice:
  vi: "Hai đến ba câu giáo viên tự viết về cách dạy."
  en: "Two or three sentences in the teacher's own words."
photo: ../../assets/uploads/tran-thi-mai.webp
order: 1
draft: true
---
```

Hồ sơ chỉ công khai (`draft: false`) khi chính giáo viên đã đọc và đồng ý bằng văn bản. **Bản nháp
không riêng tư:** `draft: true` chỉ ẩn trên web, còn tệp và ảnh nằm trong kho mã công khai trên GitHub
ngay khi commit. Nên chỉ ghi bằng cấp, điểm, lời giáo viên và ảnh vào tệp **sau khi** giáo viên đã đồng
ý (cho giáo viên đọc bản chữ ngoài kho mã trước). Giáo viên đang dạy ở trường công lập: chưa sửa tệp
(kể cả bản nháp) cho tới khi anh Trí đồng ý; khi đó thêm `publicSchool: true` (trang hồ sơ không hiện
thành tích của học sinh). Phần sau dấu `---` thứ hai (không bắt buộc) là lời giới
thiệu thêm, hiện trên trang hồ sơ tiếng Việt; không viết thẻ HTML trong đó. Ảnh chỉ dùng .jpg, .png,
.webp hoặc .avif (tệp .svg chờ anh Trí duyệt và bị `npm run verify` từ chối).

### Thêm câu hỏi thường gặp

`src/content/faq/tai-lieu.yaml`:

```yaml
q:
  vi: "Linglot có phát tài liệu không?"
  en: "Do you provide course materials?"
a:
  vi: "Câu trả lời ngắn, rõ, xưng Linglot, gọi phụ huynh là bố mẹ."
  en: "A short, clear answer."
order: 13
pages: ["faq", "contact"]
```

`order` là thứ tự trên trang Câu hỏi thường gặp: dùng một số chưa có ở câu hỏi nào khác (hiện các số
1–12 đã dùng). `pages` là những trang khác cũng hiện câu hỏi; không chọn trang đã nói cùng điều đó ở phần
khác.

### Số liệu, liên hệ, học phí

Sửa thẳng trong `stats.yaml` hoặc `site.yaml`, giữ nguyên cấu trúc. Không sửa `replyPromise` (lời hẹn
trả lời): câu này còn nằm trong `src/i18n/ui.ts` và nhiều đoạn văn; đổi giờ trả lời là việc của anh
Trí. `zalo` chỉ gồm chữ số. Số điện
thoại đầu tiên trong `phones` là số hiện ở nút “Gọi”.

**Người sáng lập** (`founder` trong `site.yaml`): chỉ điền tên khi chính cô đã đồng ý được nêu tên trên
website; nếu người nhờ không nói rõ là cô đã đồng ý, hỏi lại trước. `name` là cách phụ huynh gọi cô
(`vi: Cô Hà`, `en: Ms Hà`). `repliesOnZalo: true` chỉ khi cô trực tiếp trả lời Zalo; khi đó trang cảm ơn
và cạnh form ghi tên cô thay cho “Linglot”. `role` viết chữ thường ở đầu (`vi: người sáng lập Linglot, dạy
Tiếng Anh`), vì trang chủ ghi liền sau tên: “Cô Hà, người sáng lập…”. `teacher` là tên tệp hồ sơ giáo
viên của cô (`co-ha`): khi hồ sơ đó đã công khai, khối “Người sáng lập” hiện ảnh và link tới hồ sơ,
và trang Giáo viên không hiện cô lần thứ hai; để trống thì không có gì thay đổi. Địa chỉ (`offlineAddress`),
giờ mở cửa lớp trực tiếp (`offlineHours`, hiện ở trang Liên hệ cạnh địa chỉ), năm thành lập
(`company.founded`), giấy phép giáo dục (`company.licence`: số, ngày cấp, cơ quan cấp; hiện ở trang
Thông tin pháp lý) và các ô của `lesson` (số phút, số buổi mỗi tuần, giờ học, ghi chú) chỉ điền điều
trung tâm đã xác nhận; không điền số mẫu. Ô trống là đúng: web không hiện khối đó và vẫn triển khai bình thường.

### Câu trả lời của cô Hà → sửa ở đâu

Khi cô Hà trả lời danh sách câu hỏi của trung tâm (`D:\Linglot\cau-hoi-cho-trung-tam.md` và bản Word `.docx` cùng tên, trên máy anh Trí, dùng chung với Linglot-Automated, không có trên GitHub), mỗi loại câu trả
lời được ghi vào đúng một chỗ dưới đây. Ghi đúng lời cô, không thêm số hay câu chữ cô chưa nói.

| Câu trả lời | Tệp | Trường |
|---|---|---|
| Số Zalo của trung tâm | `src/content/settings/site.yaml` | `zalo` (chỉ chữ số) |
| Số điện thoại | `site.yaml` | `phones` (số đầu là số ở nút “Gọi”) |
| Email | `site.yaml` | `email`: **CÔNG KHAI**, hiện ở chân mọi trang, trang Liên hệ, Thông tin pháp lý và Chính sách bảo mật; chỉ ghi email cô muốn phụ huynh thấy |
| Tên công ty, mã số thuế, nơi cấp đăng ký, địa chỉ đăng ký, người đại diện, năm thành lập | `site.yaml` | `company.name`, `company.taxCode`, `company.issuedBy`, `company.address`, `company.representative`, `company.founded` |
| Giấy phép hoạt động giáo dục | `site.yaml` | `company.licence.number`, `company.licence.date`, `company.licence.issuedBy` |
| Cô đồng ý được nêu tên, cách gọi, vai trò, một câu của cô, có tự trả lời Zalo không | `site.yaml` | `founder.name`, `founder.role` (chữ thường ở đầu), `founder.voice`, `founder.repliesOnZalo` |
| Hồ sơ giáo viên của cô | `site.yaml` | `founder.teacher` (`co-ha`), sau khi hồ sơ `src/content/teachers/co-ha.md` đã công khai |
| Địa chỉ lớp học trực tiếp, giờ mở cửa | `site.yaml` | `offlineAddress`, `offlineHours` (sửa cả `faq/location.yaml`) |
| Một buổi học: số phút, nghỉ giữa giờ, số buổi mỗi tuần, giờ học, ghi chú | `site.yaml` | `lesson.minutes`, `lesson.breakMinutes`, `lesson.perWeek`, `lesson.hours`, `lesson.notes` (sửa cả `faq/lessons-per-week.yaml`) |
| Cách tính học phí (không bao giờ ghi giá tiền) | `site.yaml` | `fees.paymentModel`, `fees.makeup`, `fees.refund`, `fees.neverCharged`; câu “Học phí tính theo chương trình và hình thức lớp…” viết trong mã (`src/lib/fees.ts`) và trong `faq/fees.yaml` |
| Bố mẹ nhận được gì sau buổi học, bao lâu một lần (câu 7) | `src/content/faq/parent-updates.yaml` | `a` (đang ghi: sau mỗi buổi, thầy cô gửi nhận xét trong nhóm Zalo; cập nhật hằng tuần; trường hợp cần thì nhắn riêng bố mẹ); tin nhắn mẫu ở trang chủ viết trong mã, xem dưới |
| Sĩ số, hình thức lớp | `src/content/faq/class-size.yaml` | `a`; `groupSize` của chương trình để trống trừ khi mọi lớp của chương trình cùng sĩ số (D-053); câu `CLASS_FORMATS` viết trong mã, xem dưới |
| Giáo viên: vai trò, môn, bằng cấp, số năm, lời giáo viên, ảnh | `src/content/teachers/<tên>.md` | `role`, `subjects`, `credentials`, `yearsTeaching`, `voice`, `photo`; `draft: false` chỉ khi có **văn bản** đồng ý của chính giáo viên; giáo viên dạy trường công lập: `publicSchool: true` và hỏi anh Trí trước (mục 4) |
| Thành tích: giáo viên dạy, đầu vào | `src/content/results/<tệp>.yaml` | `teacher`, `start` |
| Số giải trung tâm công bố cho một năm học | `src/content/stats/stats.yaml` | `value`, `period`, `detail` (mục 5) |
| Câu trả lời nhắc lại các điều trên | `src/content/faq/` | `level-check.yaml`, `trial-lesson.yaml`, `class-size.yaml`, `lessons-per-week.yaml`, `exam-classes.yaml`, `location.yaml`, `online-lessons.yaml`, `online-setup.yaml`, `make-up-lessons.yaml`, `fees.yaml`, `parent-updates.yaml`, `sit-in.yaml`: sửa `a` cho khớp |

Những điều sau đang **viết trong mã**, không có ô trong CMS. Nếu câu trả lời của cô khác, không tự sửa:
báo anh Trí, kèm câu trả lời của cô.

- Buổi kiểm tra trình độ: **miễn phí, 60 phút, online hoặc trực tiếp, thầy cô ra đề, chấm và nhận xét**
  (`src/components/LevelCheck.astro`, `FormSection.astro`, `TeacherWay.astro`, `src/i18n/ui.ts`,
  `src/pages/lich-hoc.astro`, trang chủ, dòng chữ nhỏ dưới nút “Miễn phí · 60 phút”; câu hỏi
  `level-check.yaml` cũng ghi điều này). Cách bố mẹ nhận kết
  quả chưa được xác nhận nên web chưa ghi.
- Con được **học thử một buổi miễn phí** (`LevelCheck.astro`, `lich-hoc.astro`, `src/i18n/ui.ts`; câu hỏi
  `trial-lesson.yaml`).
- Lớp học online qua **Zoom hoặc Google Meet**; chỉ lớp Zoom được ghi là không cần tạo tài khoản (nhiều trang
  và câu hỏi thường gặp, trong đó `online-setup.yaml`).
- Sau mỗi buổi, thầy cô **gửi nhận xét trong nhóm Zalo** (trang chủ, Học online, Giới thiệu, các trang
  chương trình, `src/i18n/ui.ts`) và **hằng tuần Linglot cập nhật tình hình học tập** của con (trang chủ,
  Học online, Giới thiệu, câu hỏi `parent-updates.yaml`).
- **Bốn bước vào học** (kiểm tra trình độ, xếp lớp, vào học, theo dõi) ở trang chủ, Học online và Lịch học
  (`src/i18n/ui.ts`, `src/pages/lich-hoc.astro`). Số phút, số buổi mỗi tuần, giờ học và việc ghi hình buổi học
  lấy từ `lesson` của `site.yaml`.
- **Các lớp Toán** (lớp nền, lớp chuyên, ôn thi vào 10, thi tốt nghiệp THPT, HSG) và **bốn trình độ Cambridge
  A2–C1** (`src/components/Tracks.astro`, `CambridgeLevels.astro`, các trang chương trình).
- **Hình thức lớp**: web ghi “Kèm 1:1, nhóm 3–5 hoặc lớp 10–25 học sinh.” (`CLASS_FORMATS` trong
  `src/lib/classes.ts`; câu hỏi `class-size.yaml`).
- **Tiêu đề trang chủ** “Tiếng Anh và Toán lớp 6–12, online và tại Vinh” (`src/views/HomeView.astro`), cùng câu
  trên ảnh chia sẻ (`scripts/make-brand-assets.mjs`) và chữ mô tả ảnh (`src/components/Seo.astro`).
- Giờ trả lời **8h–22h** (form, mô tả trang Liên hệ, trang cảm ơn; cùng giờ với lời hẹn trả lời `replyPromise`).
- **Nhận xét mẫu trong nhóm Zalo sau buổi học** ở trang chủ và trang Học online (`src/components/ParentNote.astro`, chữ trong `src/i18n/ui.ts`).
- Hộp thư nhận email báo đăng ký và email tuần (`ALERT_TO` và `send_email` trong `wrangler.jsonc`).

## 5. Con số tổng: con số trung tâm đã công bố

Website chỉ đăng **thành tích nổi bật**, không phải toàn bộ thành tích của học sinh Linglot (D-058). Vì vậy
các con số tổng (“12 giải HSG Toán tỉnh Nghệ An”) là con số Linglot đã công bố, **không đếm từ các tệp
thành tích**. Thêm hoặc gỡ một thành tích thì con số giữ nguyên.

- Mọi con số tổng nằm ở một chỗ: `src/content/stats/stats.yaml`. Đầu trang chủ, trang Toán, trang thi
  chuyên/HSG, trang Thành tích nổi bật, mô tả trang và chữ mô tả ảnh chia sẻ đều lấy từ đó theo trường
  `key` (không sửa `key`).
- Chỉ sửa khi trung tâm công bố con số mới. Hỏi người nhờ con số, năm học và số giải từng loại; không tự
  cộng từ danh sách trên web. Sửa cùng lúc `value`, `period` và `detail`, ở cả hai ngôn ngữ.
- `period`: giải HSG ghi năm học của kỳ thi (`"2026–2027"`), IELTS ghi năm (`"2026"`). Giải của năm học
  khác vẫn hiện trên trang Thành tích nổi bật, thành nhóm riêng không có con số.
- `detail` của giải HSG: số giải từng loại, cộng lại bằng `value` (“6 giải Nhì · 4 giải Ba · 2 giải Khuyến
  khích”).
- Web không đăng nhiều giải hơn con số đã công bố của cùng năm học. Khi có thêm giải, hỏi trung tâm con số
  mới trước.
- Điểm IELTS và điểm kỹ năng Đọc trong `stats.yaml` phải là điểm của một thành tích đang đăng trong năm đó,
  và không thành tích nào đang đăng của năm đó cao hơn.
- Không viết số lượng thành tích đang đăng (“9 chứng chỉ Cambridge”, “3 học sinh đạt IELTS 8.0”), không
  viết “tất cả” hay “toàn bộ thành tích”.

Phần giới thiệu của các chương trình (`src/content/programmes/*.md`) không ghi con số tổng (D-054): khối
giải hoặc thẻ IELTS ở đầu trang đã nói. Nếu thêm lại một câu “Năm học 2026–2027, …”, `npm run verify` kiểm tra con số.

Sĩ số: không chương trình nào ghi `groupSize` (D-053). Mọi con số sĩ số trên web (“3–5”, “10–25”) phải là
`groupSize` của một chương trình hoặc một hình thức lớp trong `CLASS_FORMAT_SIZES` (`src/lib/classes.ts`);
`npm run verify` báo khi lệch, và báo khi một trang ghi “mỗi lớp 3–5”. Đổi sĩ số là việc của anh Trí.

Ảnh chia sẻ trang Thành tích nổi bật (`public/og/results-*.png`) vẽ các con số từ `stats.yaml`. Sau khi đổi số
liệu, nhắc anh Trí chạy lại `node scripts/make-brand-assets.mjs`.

Một con số tổng luôn đi kèm phạm vi và năm (“12 giải HSG Toán tỉnh Nghệ An, năm học 2026–2027”), không bao
giờ cộng dồn nhiều năm mà không nói rõ.

## 6. Quy tắc nội dung (bắt buộc)

1. **Không dùng từ tuyệt đối hoặc hứa hẹn kết quả** (Thông tư 12/2026): “nhất”, “số 1”, “duy nhất”,
   “tốt nhất”, “hàng đầu”, “uy tín nhất”, “cam kết”, “đảm bảo đầu ra”, “bao đậu”, “bao đỗ”, “100%”;
   tiếng Anh: “best”, “top”, “#1”, “guarantee”. Được phép ghi đúng tên giải: “Giải Nhất”, và điểm thật
   như “Reading 9.0”. `npm run lint:claims` kiểm tra việc này.
2. **Mỗi con số có năm** và phạm vi (cấp tỉnh, kỳ thi nào).
3. **Không ghi học phí bằng tiền** ở bất kỳ đâu (không “đ/tháng”, “VNĐ”, “000đ”). Chỉ giải thích học phí
   phụ thuộc vào gì và mời nhắn Zalo. Không viết “báo phí” hay “báo giá” (viết “nhắn Zalo để biết học
   phí”). Không viết “đang cập nhật”: ô chưa có thông tin thì để trống, web tự ẩn khối đó.
4. **Chỉ đăng khi gia đình đã đồng ý** (`consent: true`). Không đăng ngày sinh, số báo danh, ảnh giấy
   chứng nhận chưa che.
5. **Tiếng Việt viết trước**, giọng phụ huynh miền Bắc – Trung: gọi phụ huynh là “bố mẹ” ở mọi chỗ (trừ
   trang Chính sách bảo mật, Thông tin pháp lý và hai câu đồng ý trong form), “con” để chỉ học sinh. Viết
   “Tiếng Anh”, “Toán” có chữ hoa; “kiểm tra trình độ”, “học bù”; giờ dạng 14h–22h. Không dùng “bé”,
   “ba mẹ”, “học viên” (viết “học sinh”). Trung tâm tự xưng “Linglot” hoặc “thầy cô Linglot”.
6. **Tiếng Anh** viết tự nhiên, không dịch từng chữ, không nói điều tiếng Việt không nói. Gọi học sinh
   là “students” hoặc “teens”, không dùng “kids”. Bản tiếng Anh cần anh Trí hoặc cô Hà duyệt.
7. **Không so sánh với trung tâm khác** bằng tên.

## 7. Khi `npm run verify` báo lỗi

| Thông báo | Nguyên nhân thường gặp | Cách sửa |
|---|---|---|
| `line(s) with banned claims` kèm tên tệp và từ | dùng từ cấm ở mục 6.1 | viết lại câu bằng sự thật cụ thể (chữ “Nhất” trong tên học sinh hay tên trường của một tệp thành tích không bị tính) |
| `every page states the announced … total` hoặc `a breakdown written in a sentence`, kèm trang và số đúng trong ngoặc | một câu viết tay ghi con số khác `stats.yaml`, hoặc thiếu năm học | sửa câu đó thành con số trong ngoặc |
| `the … prizes add up to the total` | `detail` cộng lại không bằng `value`, hoặc hai ngôn ngữ khác nhau | sửa `stats.yaml` (mục 5) |
| `the site does not list more … prizes than the centre announced` | đăng nhiều giải hơn con số đã công bố của năm học đó | xem lại `date` của giải vừa thêm; nếu đúng, hỏi trung tâm con số mới rồi sửa `stats.yaml` |
| `the IELTS score in the stats strip` hoặc `every Reading score` | điểm trong `stats.yaml` không có ở thành tích nào đang đăng của năm đó, hoặc có thành tích cao hơn | sửa `stats.yaml` (mục 5) |
| `no page counts the results it lists`, kèm câu bị lỗi | viết số lượng thành tích đang đăng, hoặc “tất cả”, “toàn bộ” | bỏ con số hoặc chữ đó |
| lỗi schema (`Expected …`, `Required`) | thiếu trường bắt buộc, sai kiểu (`date` không có ngoặc kép, `exam` lạ) | so lại với mẫu ở mục 4 |
| `consent` | thiếu dòng `consent:`, hoặc `consent: false` | thêm `consent: true` khi đã có đồng ý; chưa có thì xóa tệp |
| `đ/tháng`, `VND` | ghi giá tiền | bỏ giá |
| `no page shows the code of a running class`, kèm tên trang | ghi mã lớp (B1.7, Toán 9.1) trên web (mục 3) | bỏ mã lớp, viết trình độ Cambridge hoặc khối lớp |
| `never says "báo phí" or "báo giá"`, kèm tên trang | viết “báo phí” hoặc “báo giá” (mục 6.3) | viết “nhắn Zalo để biết học phí” |
| `every Vietnamese page says "học sinh", not "học viên"`, kèm tên trang | viết “học viên” trên trang tiếng Việt (mục 6.5) | viết “học sinh” |
| `never shows placeholder wording`, kèm tên trang | viết “đang cập nhật” hoặc chữ tạm (mục 6.3) | xóa chữ đó, để trống ô |

Nếu lỗi nằm ở phần không phải nội dung, không sửa mã: báo anh Trí.

## 8. Người nhờ cũng có thể tự sửa bằng CMS

Cô Hà có thể tự sửa ở `https://linglot.vn/admin/cms/` (hướng dẫn: `docs/huong-dan/sua-noi-dung.md`).
CMS lưu thẳng vào `main`, cùng các tệp ở trên, nên trước khi sửa hãy `git pull` để lấy bản mới nhất.

## 9. Tài liệu khác

- Thiết kế và lý do của website: `docs/superpowers/specs/2026-12-18-linglot-website-design.md`
- Các quyết định đã chốt: `docs/decisions.md`
- Hướng dẫn cho nhân viên: `docs/huong-dan/`

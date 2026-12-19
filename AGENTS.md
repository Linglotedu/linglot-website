# Hướng dẫn cho trợ lý AI: sửa nội dung website linglot.vn

Tệp này dành cho trợ lý AI mà cô Hà hoặc anh Trí nhờ sửa nội dung website
Linglot Academy. Người nhờ thường viết bằng tiếng Việt, ngắn gọn, ví dụ: “thêm thành tích IELTS 7.5
của em Nguyễn Minh Anh”, “đổi số điện thoại thứ hai”, “thêm câu hỏi về học thử”.

Trả lời người nhờ bằng tiếng Việt, câu ngắn, không dùng thuật ngữ lập trình. Họ không đọc mã nguồn:
hãy nói kết quả (“Đã thêm thành tích, trang Thành tích sẽ cập nhật sau khoảng 5 phút”), không nói tên
tệp trừ khi họ hỏi.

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
   tệp** (kho mã là công khai). Trường, mã lớp, link bài đăng Facebook thì có càng tốt. Không tự đoán
   con số.
2. **Sửa hoặc thêm tệp** theo mẫu ở mục 4. Mỗi thành tích, giáo viên, câu hỏi là **một tệp riêng**.
3. **Cập nhật mọi con số tổng** liên quan (mục 5). Website phải nói cùng một con số ở mọi trang.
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
| Thành tích học sinh (bảng vàng) | `src/content/results/<kỳ-thi>-<ten-khong-dau>.yaml` | một tệp mỗi kết quả |
| Giáo viên | `src/content/teachers/<ten-khong-dau>.md` | `draft: true` = chưa hiện trên web |
| Chương trình học | `src/content/programmes/{tieng-anh-cambridge,thi-chuyen-hsg-anh,ielts,toan}.md` | chỉ có 4, không thêm hay xóa |
| Câu hỏi thường gặp | `src/content/faq/<ten>.yaml` | một tệp mỗi câu |
| Số liệu nổi bật (đầu trang chủ) | `src/content/stats/stats.yaml` | mỗi số phải có năm |
| Liên hệ, Zalo, công ty, cách tính học phí, một buổi học (số phút, số buổi mỗi tuần) | `src/content/settings/site.yaml` | ô trống thì web không hiện khối đó |
| Người sáng lập (`founder`), địa chỉ học trực tiếp (`offlineAddress`), năm thành lập (`company.founded`) | `src/content/settings/site.yaml` | để trống tới khi trung tâm xác nhận; tên người sáng lập chỉ điền khi cô đồng ý (mục 4) |
| Mã lớp | trường `classCodes` của từng chương trình | thang A2 → C1 trên trang Tiếng Anh tự lấy từ đây; Toán chỉ hiện mã khi có từ hai mã trở lên |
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
classCode: C1.1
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
  en: Provincial Maths HSG, third prize
prize: Giải Ba
date: "2027-03"
sourceUrl: https://www.facebook.com/linglotacademy/posts/pfbid...
consent: true
featured: false
```

- `exam` chỉ nhận: `ielts`, `hsg-anh`, `hsg-toan`, `chuyen` (thi vào 10 chuyên), `cambridge`, `other`.
- `prize` viết đúng một trong: `Giải Nhất`, `Giải Nhì`, `Giải Ba`, `Giải Khuyến khích` (bảng vàng
  xếp theo thứ tự này). Tiếng Anh: first prize, second prize, third prize, honourable mention.
- `date`: `"2027"`, `"2027-03"` hoặc `"2027-03-15"`, luôn trong dấu ngoặc kép.
- `overall` (IELTS): luôn có số sau dấu chấm, trong dấu ngoặc kép: `"7.5"`, `"8.0"` (không viết `"8"`).
- Giải HSG cấp tỉnh: tên tiếng Việt (`label.vi`) phải có đúng chữ “cấp tỉnh”, nếu không giải đó không
  được đếm vào tổng. Website coi mọi giải cấp tỉnh là của tỉnh Nghệ An; giải cấp tỉnh của tỉnh khác thì
  chưa tạo tệp, báo anh Trí.
- `sourceUrl`: link **đến đúng bài đăng** (mở bài trên Facebook, bấm vào thời gian đăng, chép link có
  `/posts/`). Khi đó thẻ hiện “Xem bài đăng gốc”.
- `featured: true` cho kết quả được chọn trước trong nhóm kỳ thi của nó trên trang chủ (trang chủ lấy
  lần lượt Toán, IELTS, HSG Tiếng Anh). Chỉ để 2–3 kết quả nổi bật; hỏi người nhờ trước khi đổi.
- `start` (không bắt buộc): trình độ khi con bắt đầu học, ví dụ `{ vi: "B1 (9/2025)" }`; dưới tên học
  sinh hiện “Đầu vào: …” (trên thẻ IELTS và trong bảng giải HSG). Chỉ ghi khi người nhờ nói rõ.
- Trang Thành tích tự xếp theo kỳ thi (Toán trước) và tự đếm số giải từng nhóm; mỗi kết quả có link
  riêng `linglot.vn/thanh-tich#ket-qua-<tên tệp>` để dán vào bài Facebook.
- `teacher`: tên tệp của giáo viên (ví dụ `co-ha`), chỉ khi hồ sơ giáo viên đó đã công khai. Giáo viên
  có `publicSchool: true` (đang dạy ở trường công lập) không bao giờ hiện tên trên thành tích.

### Gỡ một thành tích (gia đình xin gỡ)

Làm việc này trước mọi việc khác:

1. **Xóa hẳn tệp** của thành tích đó trong `src/content/results/`, và ảnh liên quan trong
   `src/assets/uploads/` nếu có. (Đổi `consent: false` không đủ: tên và trường vẫn nằm trong kho mã
   công khai trên GitHub, và `npm run verify` báo lỗi khi có tệp `consent: false`.)
2. Cập nhật các con số tổng (mục 5), chạy `npm run verify`, đăng ngay.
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
classes: [B2.5, C1.1]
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

`src/content/faq/hoc-thu.yaml`:

```yaml
q:
  vi: "Con có được học thử không?"
  en: "Can my child try a lesson?"
a:
  vi: "Câu trả lời ngắn, rõ, xưng Linglot, gọi phụ huynh là bố mẹ."
  en: "A short, clear answer."
order: 7
pages: ["faq", "contact"]
```

### Số liệu, liên hệ, học phí

Sửa thẳng trong `stats.yaml` hoặc `site.yaml`, giữ nguyên cấu trúc. Không sửa `replyPromise` (lời hẹn
trả lời): câu này còn nằm trong `src/i18n/ui.ts` và nhiều đoạn văn; đổi giờ trả lời là việc của anh
Trí. `zalo` chỉ gồm chữ số. Số điện
thoại đầu tiên trong `phones` là số hiện ở nút “Gọi”.

**Người sáng lập** (`founder` trong `site.yaml`): chỉ điền tên khi chính cô đã đồng ý được nêu tên trên
website; nếu người nhờ không nói rõ là cô đã đồng ý, hỏi lại trước. `name` là cách phụ huynh gọi cô
(`vi: Cô Hà`, `en: Ms Hà`). `repliesOnZalo: true` chỉ khi cô trực tiếp trả lời Zalo; khi đó trang cảm ơn
và cạnh form ghi tên cô thay cho “Linglot”. Địa chỉ (`offlineAddress`), năm thành lập
(`company.founded`), và các ô của `lesson` (số phút, số buổi mỗi tuần, ghi chú) chỉ điền điều trung tâm
đã xác nhận; không điền số mẫu. Ô trống là đúng: web không hiện khối đó và vẫn triển khai bình thường.

## 5. Con số tổng: sửa ở đâu khi thêm hoặc gỡ thành tích

Website ghi các con số tổng của từng năm ở nhiều chỗ. Các câu trong mô tả trang, khối “Con cần học Toán
cho mục tiêu nào?” của trang Toán, khung “Linglot trong vài
dòng” của trang Về Linglot, các nhóm kết quả và chữ mô tả ảnh chia sẻ **tự đếm** từ các tệp thành tích, theo năm của số liệu tương
ứng trong `stats.yaml` (trường `key`). Riêng khối giải ở đầu trang Toán và trang thi chuyên/HSG, và thẻ
IELTS ở đầu trang IELTS, lấy **năm mới nhất có kết quả**: thành tích đầu tiên của năm mới (ví dụ một giải
năm 2027) thay ngay khối đó bằng con số của năm mới, trong khi câu “Năm 2026, …” viết tay vẫn nói năm cũ.
Khi thêm kết quả đầu tiên của một năm mới, báo người nhờ điều này, và sửa câu viết tay khi trung tâm
chuyển số liệu sang năm mới. Những chỗ viết tay sau thì phải sửa khi số thành tích thay đổi
(lệnh `npm run verify` báo lỗi và chỉ ra trang nào còn ghi số cũ):

- `src/content/stats/stats.yaml`: con số, diễn giải và dòng phụ `detail` (ví dụ “6 Nhì · 4 Ba · 2 Khuyến
  khích”, “3 học sinh đạt IELTS 8.0”, “1 bạn đạt 9.0 kỹ năng Đọc”);
- `src/content/programmes/toan.md`, `ielts.md`, `thi-chuyen-hsg-anh.md`: câu “Năm 2026, …” trong phần
  giới thiệu và trong `bodyEn`, kể cả phần chia giải (“2 giải Nhì, 2 giải Ba”), và câu điểm Đọc của
  `ielts.md` (“có bạn đạt 9.0 kỹ năng Đọc” / “one of them with 9.0 in Reading”): gỡ kết quả có điểm
  Đọc đó thì sửa hoặc bỏ cả câu này (`npm run verify` báo khi không còn kết quả nào có điểm Đọc đó).

Sĩ số lớp Toán (`groupSize` của `toan.md`, “3–5”) còn được viết trong tiêu đề và phần giới thiệu trang
Toán và trong câu hỏi về sĩ số; `npm run verify` báo khi chúng lệch nhau. Đổi sĩ số Toán là việc của
anh Trí.

Chỉ đếm giải **cấp tỉnh** (có chữ “cấp tỉnh” trong tên kết quả; trên trang hiện là “tỉnh Nghệ An”). Khi bắt đầu một năm mới, đổi `period`
của số liệu sang năm mới cùng lúc với con số và diễn giải; các câu tự đếm sẽ theo năm đó.

Ảnh chia sẻ trang Thành tích (`public/og/results-*.png`) vẽ các con số từ `stats.yaml`. Sau khi đổi số
liệu, nhắc anh Trí chạy lại `node scripts/make-brand-assets.mjs`.

Một con số tổng luôn đi kèm phạm vi và năm (“12 giải HSG Toán tỉnh Nghệ An, năm 2026”), không bao giờ cộng
dồn nhiều năm mà không nói rõ.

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
5. **Tiếng Việt viết trước**, giọng phụ huynh miền Bắc – Trung: “phụ huynh” ở tiêu đề và form, “anh/chị”
   khi nói với phụ huynh trong form, “bố mẹ” trong đoạn văn, “con” để chỉ học sinh. Không dùng “bé”,
   “ba mẹ”, “học viên” (viết “học sinh”). Trung tâm tự xưng “Linglot” hoặc “thầy cô Linglot”.
6. **Tiếng Anh** viết tự nhiên, không dịch từng chữ, không nói điều tiếng Việt không nói. Gọi học sinh
   là “students” hoặc “teens”, không dùng “kids”. Bản tiếng Anh cần anh Trí hoặc cô Hà duyệt.
7. **Không so sánh với trung tâm khác** bằng tên.

## 7. Khi `npm run verify` báo lỗi

| Thông báo | Nguyên nhân thường gặp | Cách sửa |
|---|---|---|
| `line(s) with banned claims` kèm tên tệp và từ | dùng từ cấm ở mục 6.1 | viết lại câu bằng sự thật cụ thể (chữ “Nhất” trong tên học sinh hay tên trường của một tệp thành tích không bị tính) |
| `every page states the … total` hoặc `prize breakdowns`, kèm trang và số đúng trong ngoặc | thêm/gỡ thành tích nhưng chưa sửa con số tổng | sửa các chỗ ở mục 5 thành số trong ngoặc |
| `the stats strip matches the result files` | `stats.yaml` lệch với số tệp thành tích | sửa `stats.yaml` |
| lỗi schema (`Expected …`, `Required`) | thiếu trường bắt buộc, sai kiểu (`date` không có ngoặc kép, `exam` lạ) | so lại với mẫu ở mục 4 |
| `consent` | thiếu dòng `consent:`, hoặc `consent: false` | thêm `consent: true` khi đã có đồng ý; chưa có thì xóa tệp |
| `đ/tháng`, `VND` | ghi giá tiền | bỏ giá |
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

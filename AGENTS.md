# Hướng dẫn cho trợ lý AI: sửa nội dung website linglot.vn

Tệp này dành cho trợ lý AI mà cô Hà hoặc anh Trí nhờ sửa nội dung website
Linglot Academy. Người nhờ thường viết bằng tiếng Việt, ngắn gọn, ví dụ: “thêm thành tích IELTS 7.5
của em Nguyễn Minh Anh”, “đổi số điện thoại thứ hai”, “thêm câu hỏi về học thử”.

Trả lời người nhờ bằng tiếng Việt, câu ngắn, không dùng thuật ngữ lập trình. Họ không đọc mã nguồn:
hãy nói kết quả (“Đã thêm thành tích, trang Thành tích nổi bật sẽ cập nhật sau khoảng 5 phút”), không nói
tên tệp trừ khi họ hỏi.

## 1. Việc được làm và không được làm

**Được sửa** (nội dung):

- các tệp `.yaml` trong `src/content/`: chữ và thông tin trên các trang (xem mục 3); **không** sửa các tệp
  `.ts` trong thư mục đó;
- `src/assets/uploads/`: ảnh tải lên.

**Không tự ý sửa** khi chưa có anh Trí đồng ý, kể cả khi được nhờ:

- `worker/`, `migrations/`, `wrangler.jsonc` (máy chủ, cơ sở dữ liệu đăng ký);
- `src/pages/`, `src/components/`, `src/layouts/`, `src/styles/`, `src/views/`, `src/lib/`, `src/i18n/`
  (giao diện);
- `.github/`, `scripts/`, `tests/`, `package.json`, `package-lock.json`, `astro.config.mjs`;
- `public/_headers`, `public/robots.txt`, `public/admin/cms/` (form của CMS và danh sách quy tắc).

Nếu yêu cầu cần sửa những chỗ này (ví dụ “thêm một trang mới”, “đổi màu nút”), nói với người nhờ rằng
việc này cần anh Trí, và ghi lại yêu cầu. Khi anh Trí đã đồng ý sửa mã, đọc trước
`docs/superpowers/specs/2026-12-18-linglot-website-design.md`, `docs/decisions.md` và `README.md`, và
chạy `npm run verify && npm run e2e` trước khi commit.

**Không bao giờ** đưa vào kho mã: mật khẩu, mã bí mật, số điện thoại hay tên phụ huynh để lại qua form
đăng ký, tên hay ảnh của học sinh khi gia đình chưa đồng ý, ảnh giấy chứng nhận (thành tích chưa có ô
ảnh, nên mọi ảnh chứng nhận tải lên chỉ nằm trong kho mã công khai mà không hiện trên web), bằng cấp,
điểm, lời hay ảnh của một giáo viên khi chính giáo viên chưa đồng ý bằng văn bản (`shown: false` chỉ ẩn
trên web, tệp vẫn công khai trên GitHub).

## 2. Các bước mỗi lần sửa (bắt buộc)

1. **Hiểu yêu cầu và hỏi lại khi thiếu.** Với thành tích luôn cần: họ tên học sinh, kỳ thi, kết quả,
   tháng thi, và **gia đình đã đồng ý đăng chưa**. Chưa có đồng ý thì **chưa tạo
   tệp** (kho mã là công khai). Trường, link bài đăng Facebook thì có càng tốt. Không tự đoán con số.
2. **Sửa hoặc thêm tệp** theo mẫu ở mục 4. Mỗi thành tích, giáo viên, cảm nhận, câu hỏi là **một tệp
   riêng**. Sửa cả phần `vi:` và phần `en:`. Một điều có thể được ghi ở vài tệp: xem bảng “Sửa ở đâu” cuối
   mục 4 và tìm trong `src/content/` trước khi sửa.
3. **Không đổi con số tổng** khi thêm hay gỡ thành tích: đó là con số trung tâm đã công bố, không phải
   số thành tích đang đăng. Chỉ sửa khi trung tâm công bố con số mới (mục 5).
4. **Kiểm tra.** Cần Node.js 24 (xem `.nvmrc`). Trên Windows, mở PowerShell ở thư mục kho mã và chạy
   `. .\scripts\env.ps1` trước; nếu thư mục `.tools` chưa có Node 24, cài Node.js 24 từ nodejs.org.
   `node -v` phải ra `v24…`; nếu Astro báo "Node.js vXX is not supported" thì đang dùng sai bản Node.
   ```bash
   npm ci                 # lần đầu, hoặc khi package-lock.json thay đổi
   npm run lint:claims    # kiểm tra từ ngữ và các điều không khớp (nhanh)
   npm run verify         # dựng website và chạy toàn bộ kiểm tra (vài phút)
   ```
   `verify` phải báo thành công. Nếu lỗi, đọc thông báo, sửa nội dung (mục 7), chạy lại.
5. **Xem trước:** `npm run dev`, mở `http://localhost:4321/` và trang liên quan (ví dụ
   `/thanh-tich`, `/toan`, `/en/results`). Kiểm tra trên khổ điện thoại nếu được.
6. **Tóm tắt cho người nhờ** những gì sẽ thay đổi trên website, và **chờ họ đồng ý**.
7. **Đăng:** commit lên nhánh `main` với lời nhắn tiếng Việt rõ ràng (ví dụ “Thêm thành tích IELTS
   7.5 của Nguyễn Minh Anh”), rồi push. Thay đổi chỉ gồm nội dung (mục 3) tự triển khai sau khoảng 5
   phút (GitHub Actions → Cloudflare). Thay đổi có đụng tới tệp khác (ví dụ một câu trong một tệp
   `.astro`) phải chờ anh Trí duyệt trên GitHub; khi đó báo người nhờ rằng website cập nhật sau khi
   anh Trí duyệt. Khi đang có một thay đổi chờ duyệt, các lần lưu nội dung sau cũng chờ theo. Mở
   `https://linglot.vn` để xác nhận, rồi báo lại người nhờ.

Nếu không có quyền push lên `main`, hoặc lần triển khai trên GitHub Actions báo lỗi, dừng lại và báo
anh Trí kèm thông báo lỗi.

## 3. Nội dung nằm ở đâu

Mọi đường dẫn trong bảng nằm trong `src/content/`, trừ ảnh.

| Nội dung | Tệp | Ghi chú |
|---|---|---|
| Thành tích nổi bật của học sinh | `results/<kỳ-thi>-<ten-khong-dau>.yaml` | một tệp mỗi kết quả; web chỉ đăng một phần thành tích và tự viết tên kết quả ở hai ngôn ngữ |
| Giáo viên | `teachers/<ten-khong-dau>.yaml` | `shown: false` = chưa hiện trên web |
| Cảm nhận của phụ huynh | `quotes/<ten-goi-cua-con>.yaml` | đúng lời phụ huynh, chỉ ghi tên gọi của con, có link bài đăng, người viết đã đồng ý |
| Câu hỏi thường gặp | `faq/<ten>.yaml` | một tệp mỗi câu |
| Liên hệ: Zalo, số điện thoại, link, email, địa chỉ lớp trực tiếp, giờ mở cửa | `settings/contact.yaml` | ô trống thì web bỏ dòng đó |
| Hình thức lớp, số phút, số buổi, giờ học, học bù, học phí | `settings/classes.yaml` | ô trống thì web bỏ dòng đó |
| Số giải và điểm IELTS ở đầu trang chủ | `settings/totals.yaml` | con số trung tâm đã công bố (mục 5) |
| Công ty, giấy phép, người sáng lập | `settings/company.yaml` | để trống tới khi trung tâm xác nhận |
| Tiêu đề, các đoạn chữ và dòng trên Google của từng trang | `pages/<trang>.yaml` | 12 trang: `home`, `english`, `english-exams`, `ielts`, `maths`, `online`, `results`, `teachers`, `about`, `schedule`, `faq`, `contact` |
| Phần có ở nhiều trang | `pages/`: `signup.yaml` (nút và form đăng ký), `level-check.yaml` (kiểm tra trình độ), `steps.yaml` (quy trình học), `sample-note.yaml` (nhận xét mẫu sau buổi học), `headings.yaml` (tiêu đề các mục, câu ở chân trang) | sửa một lần, mọi trang đổi theo |
| Mã lớp (B1.7, B2.10, Toán 9.1…) | không ghi ở đâu trên web | đây là tên các lớp đang chạy trong trung tâm, không phải trình độ và không phải lớp để đăng ký (D-057). Web chỉ nói trình độ Cambridge A2–C1 và khối lớp 6–12 |
| Ảnh | `src/assets/uploads/` | .jpg, .png, .webp hoặc .avif, tối đa khoảng 1600 px, dưới 4 MB |

Tên tệp: chữ thường, không dấu, nối bằng gạch ngang. “Nguyễn Minh Anh” → `nguyen-minh-anh`; “Đặng” →
`dang`. Đổi tên tệp thì link cũ tới thành tích hay hồ sơ đó hỏng, nên đã đăng thì giữ nguyên tên tệp.

**Hai ngôn ngữ.** Tệp có hai ngôn ngữ gồm phần `vi:` (bắt buộc, viết trước) và phần `en:` (tiếng Anh). Phần
`en:` luôn phải có trong tệp, kể cả khi chưa có chữ nào (`en: {}`), vì CMS cần nó. Câu hỏi và cảm nhận chưa có
tiếng Anh thì trang tiếng Anh không hiện. Thành tích, `totals.yaml`, `ielts.yaml`, `english-exams.yaml`,
`schedule.yaml` và trang `faq.yaml` không chia hai phần.

**Lựa chọn** ghi đúng chữ như trong CMS (`exam: HSG Toán`, `prize: Giải Nhì`). **Độ dài** mỗi ô có giới hạn vừa với
chỗ của nó trên trang (`maxlength` trong `public/admin/cms/config.yml`): dài hơn thì viết gọn lại.

## 4. Mẫu cho từng loại nội dung

### Thêm một thành tích IELTS

`src/content/results/ielts-nguyen-minh-anh.yaml`:

```yaml
student: Nguyễn Minh Anh
school: THPT chuyên Phan Bội Châu
exam: IELTS
overall: '7.5'
scores:
  L: 8
  R: 8
  W: 6.5
  S: 7
date: 21/11/2026
sourceUrl: https://www.facebook.com/linglotacademy/posts/pfbid...
consent: true
featured: false
```

### Thêm một giải học sinh giỏi

`src/content/results/hsg-toan-tran-van-binh.yaml`:

```yaml
student: Trần Văn Bình
school: THCS Đặng Thai Mai
exam: HSG Toán
prize: Giải Ba
date: 12/2026
sourceUrl: https://www.facebook.com/linglotacademy/posts/pfbid...
consent: true
featured: false
```

- `exam` chỉ nhận: `HSG Toán`, `HSG Tiếng Anh`, `IELTS`, `Cambridge`, `English Challenge`, `Thi chuyên`,
  `Kỳ thi khác`. Mỗi kỳ thi cần ô riêng:
  - `HSG Toán`, `HSG Tiếng Anh`: `prize` là `Giải Nhất`, `Giải Nhì`, `Giải Ba` hoặc `Giải Khuyến khích`. Đây là
    giải **cấp tỉnh của Nghệ An**; giải của tỉnh khác hoặc cấp khác dùng `Kỳ thi khác`.
  - `IELTS`: `overall` luôn có số sau dấu chấm, trong dấu nháy (`'7.5'`, `'8.0'`), và khớp với trung bình của
    bốn điểm trong `scores`. Không có đủ bốn điểm kỹ năng thì bỏ `scores`.
  - `Cambridge`: `level` là `A2 Key`, `B1 Preliminary`, `B2 First`, `C1 Advanced` hoặc `C2 Proficiency`; không
    ghi điểm hay xếp hạng (Grade) trên chứng chỉ.
  - `English Challenge`: `season` (số mùa, ví dụ `9`) và `prize` (`Quán quân` hoặc một giải ở trên). Đây là cuộc
    thi trên truyền hình **tỉnh Nghệ An**, không phải cấp quốc gia.
  - `Thi chuyên`, `Kỳ thi khác`: `name` (ví dụ `Đỗ lớp 10 chuyên Toán`) và `nameEn` (`Admitted to a specialised
    Maths class`). Tiếng Anh gọi kỳ thi là “competition”, không viết “HSG”; các giải là champion, first
    prize, second prize, third prize, honourable mention.
- `date`: `12/2026` hoặc `21/11/2026`. Giải HSG luôn ghi cả tháng: web xếp các giải này theo năm học (tháng 9
  đến tháng 8).
- `sourceUrl`: link **đến đúng bài đăng** (mở bài trên Facebook, bấm vào thời gian đăng, chép link có
  `/posts/`). Khi đó thẻ hiện “Xem bài đăng gốc”.
- `featured: true` cho kết quả được chọn trước trong nhóm kỳ thi của nó trên trang chủ và các trang
  chương trình (lấy lần lượt HSG Toán, IELTS, HSG Tiếng Anh, thi chuyên, English Challenge, Cambridge).
  Chỉ bật cho 2–3 kết quả; hỏi người nhờ trước khi đổi.
- `start` (không bắt buộc): trình độ khi con bắt đầu học, ví dụ `start: A2` hoặc `start: B1 (9/2025)`; dưới
  tên học sinh hiện “Đầu vào: …”. Chỉ ghi khi người nhờ nói rõ.
- `teacher` (không bắt buộc): tên tệp của giáo viên (ví dụ `co-ha`), chỉ khi hồ sơ giáo viên đó đã công khai.
  Giáo viên có `publicSchool: true` (đang dạy ở trường công lập) không bao giờ hiện tên trên thành tích. Chỉ
  trường này quyết định thành tích nào hiện trên trang hồ sơ của giáo viên.
- Trang Thành tích nổi bật tự xếp theo kỳ thi (Toán trước) và không đếm số kết quả; mỗi kết quả có link
  riêng `linglot.vn/thanh-tich#ket-qua-<tên tệp>` để dán vào bài Facebook.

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

`src/content/teachers/tran-thi-mai.yaml`:

```yaml
vi:
  order: 5
  shown: false
  name: Trần Thị Mai
  photo: ../../assets/uploads/tran-thi-mai.webp
  subjects:
    - Tiếng Anh
  role: Giáo viên Tiếng Anh, phụ trách lớp IELTS
  credentials:
    - IELTS 8.5 (2024)
  yearsTeaching: 8
  voice: Hai đến ba câu giáo viên tự viết về cách dạy.
en:
  order: 5
  role: English teacher, IELTS classes
  voice: Two or three sentences in the teacher’s own words.
```

- `order` là thứ tự trên trang Giáo viên, ghi giống nhau ở hai phần. `subjects` chỉ nhận `Tiếng Anh` và `Toán`.
- `credentials`: mỗi dòng một bằng cấp kèm năm. Dòng đọc giống nhau ở hai ngôn ngữ thì không cần ghi ở `en`.
- `bio` (không bắt buộc): lời giới thiệu thêm, hiện trên trang hồ sơ. Không viết thẻ HTML.
- `yearsTeaching`: số năm dạy học sinh cấp 2, cấp 3.

Hồ sơ chỉ công khai (`shown: true`) khi chính giáo viên đã đọc và đồng ý bằng văn bản, và đã có `role` cùng
`subjects`. **Hồ sơ chưa hiện không riêng tư:** `shown: false` chỉ ẩn trên web, còn tệp và ảnh nằm trong kho
mã công khai trên GitHub ngay khi commit. Nên chỉ ghi bằng cấp, điểm, lời giáo viên và ảnh vào tệp **sau khi**
giáo viên đã đồng ý (cho giáo viên đọc bản chữ ngoài kho mã trước). Giáo viên đang dạy ở trường công lập: chưa
sửa tệp (kể cả khi chưa cho hiện) cho tới khi anh Trí đồng ý; khi đó thêm `publicSchool: true` (trang hồ sơ
không hiện thành tích của học sinh). Ảnh chỉ dùng .jpg, .png, .webp hoặc .avif (tệp .svg chờ anh Trí duyệt và
bị `npm run verify` từ chối).

### Thêm câu hỏi thường gặp

`src/content/faq/tai-lieu.yaml`:

```yaml
vi:
  order: 13
  q: Linglot có phát tài liệu không?
  a: Câu trả lời ngắn, rõ, xưng Linglot, gọi phụ huynh là bố mẹ.
  pages:
    - contact
en:
  order: 13
  q: Do you provide course materials?
  a: A short, clear answer.
```

`order` là thứ tự trên trang Câu hỏi thường gặp: dùng một số chưa có ở câu hỏi nào khác (hiện các số
1–12 đã dùng). `pages` là những trang khác cũng hiện câu hỏi (`online`, `english`, `english-exams`, `ielts`,
`maths`, `contact`); không chọn trang đã nói cùng điều đó ở phần khác.

### Thêm cảm nhận của phụ huynh

`src/content/quotes/minh-anh.yaml`:

```yaml
vi:
  order: 4
  from: Mẹ
  child: Minh Anh
  text: Đúng lời phụ huynh đã viết… Chỗ bỏ bớt ghi dấu …
  result: IELTS 7.5
  sourceUrl: https://www.facebook.com/...
  consent: true
en:
  order: 4
  text: A short translation.
```

`from` là `Mẹ`, `Bố` hoặc `Phụ huynh`; web tự ghi “Mẹ của Minh Anh”. `child` chỉ là tên gọi của con, không có họ.
Không ghi tên phụ huynh, không sửa lời của họ. Lời có từ bị cấm (mục 6.1) thì bỏ đoạn đó.

### Sửa chữ trên một trang

Mở tệp của trang trong `src/content/pages/`, sửa đúng câu cần sửa, giữ nguyên tên các ô. Tệp có hai phần thì sửa cả
`vi:` và `en:`; `ielts.yaml` và `english-exams.yaml` không chia phần, tiếng Anh nằm ở `nameEn` và `lineEn`.
`h1` là tiêu đề lớn, `lead` là đoạn mở đầu, `title` và `description` là hai dòng hiện trên Google; chữ của các
phần dùng chung nằm ở năm tệp riêng (mục 3). `[địa chỉ]` và `[address]` trong `about.yaml` là chỗ web tự điền địa
chỉ: giữ nguyên. Đổi tiêu đề trang chủ thì nhắc anh Trí vẽ lại ảnh chia sẻ, vì ảnh có in câu đó.

### Liên hệ, lớp học, học phí, công ty

- `contact.yaml`: `zalo` chỉ gồm chữ số. Số đầu tiên trong `phones` là số ở nút “Gọi”. `email` là **CÔNG KHAI**,
  hiện ở chân mọi trang, trang Liên hệ, Thông tin pháp lý và Chính sách bảo mật; chỉ ghi email cô muốn phụ
  huynh thấy.
- `classes.yaml`: `minutes`, `breakMinutes` và `perWeek` chỉ ghi số (`'120'`, `1–2`). Linglot có kèm 1:1, nhóm 3–5 và
  lớp 10–25, chọn theo nhu cầu của con (D-053): không viết “mỗi lớp 3–5”. `feeIntro`, `payment`,
  `refund`, `free` nói cách tính học phí, **không bao giờ ghi số tiền**. `notes` chỉ hiện ở trang Học online.
- `company.yaml`: chỉ điền điều trung tâm đã xác nhận, không điền số mẫu. Ô trống là đúng: web không hiện dòng
  đó và vẫn triển khai bình thường.
- **Người sáng lập** (`founderName`, `founderRole`, `founderVoice` trong `company.yaml`): chỉ điền khi chính cô đã
  đồng ý được nêu tên trên website; nếu người nhờ không nói rõ, hỏi lại trước. Tên là cách phụ huynh gọi cô
  (`Cô Hà`, tiếng Anh `Ms Hà`). Vai trò viết chữ thường ở đầu, vì trang chủ ghi liền sau tên.
  `repliesOnZalo: true` chỉ khi cô trực tiếp trả lời Zalo; khi đó trang cảm ơn và cạnh form ghi tên cô thay cho
  “Linglot”. `founderTeacher` là tên tệp hồ sơ giáo viên của cô (`co-ha`), chỉ điền khi hồ sơ đó đã công khai.

### Sửa ở đâu

Bảng này cho biết mỗi điều được ghi ở những chỗ nào: đổi một điều thì sửa **mọi** chỗ của nó. Dùng cả khi cô Hà
trả lời danh sách câu hỏi của trung tâm (`D:\Linglot\cau-hoi-cho-trung-tam.md` và bản Word `.docx` cùng tên, trên
máy anh Trí, dùng chung với Linglot-Automated, không có trên GitHub). Ghi đúng lời cô, không thêm số hay câu chữ
cô chưa nói.

| Điều cần sửa | Tệp trong `src/content/` (ô) |
|---|---|
| Số Zalo, số điện thoại, email, giờ mở cửa | `settings/contact.yaml` |
| Địa chỉ lớp học trực tiếp | `settings/contact.yaml` (`address`), `faq/location.yaml` |
| Tên công ty, mã số thuế, nơi cấp đăng ký, địa chỉ đăng ký, người đại diện, năm thành lập, giấy phép giáo dục, người sáng lập | `settings/company.yaml` |
| Số phút, số buổi mỗi tuần, giờ học | `settings/classes.yaml` (`minutes`, `breakMinutes`, `perWeek`, `hours`), `faq/lessons-per-week.yaml` |
| Hình thức lớp, sĩ số | `settings/classes.yaml` (`formats`), `faq/class-size.yaml` |
| Học bù | `settings/classes.yaml` (`missed`), `faq/make-up-lessons.yaml`, `pages/online.yaml`, `pages/about.yaml` |
| Ghi hình buổi học online | `settings/classes.yaml` (`notes`), `faq/online-lessons.yaml`, `pages/about.yaml` |
| Cách tính học phí | `settings/classes.yaml` (`feeIntro`, `payment`, `refund`, `free`), `faq/fees.yaml` |
| Kiểm tra trình độ (miễn phí, 60 phút, online hoặc trực tiếp, thầy cô ra đề, chấm và nhận xét) | `pages/level-check.yaml`, `pages/steps.yaml`, `pages/schedule.yaml`, `pages/teachers.yaml`, `pages/signup.yaml`, `pages/contact.yaml`, `pages/english.yaml` và `pages/home.yaml` (`description`), `faq/level-check.yaml`, `settings/classes.yaml` (`free`) |
| Học thử một buổi miễn phí | `pages/level-check.yaml` (`trial`), `pages/steps.yaml`, `pages/schedule.yaml`, `faq/trial-lesson.yaml`, `settings/classes.yaml` (`free`) |
| Zoom, Google Meet | `pages/online.yaml`, `pages/about.yaml`, `pages/english.yaml`, `faq/online-lessons.yaml`, `faq/online-setup.yaml`, `faq/location.yaml` |
| Nhận xét trong nhóm Zalo sau buổi học, cập nhật tình hình học tập | `pages/steps.yaml`, `pages/about.yaml`, `pages/teachers.yaml`, `faq/parent-updates.yaml`; tin nhắn mẫu ở `pages/sample-note.yaml` |
| Giáo viên: vai trò, môn, bằng cấp, số năm, lời giáo viên, ảnh | `teachers/<tên>.yaml` (chỉ sau khi giáo viên đồng ý bằng văn bản, xem trên) |
| Thành tích: giáo viên dạy, đầu vào | `results/<tệp>.yaml` (`teacher`, `start`) |
| Số giải trung tâm công bố cho một năm học | `settings/totals.yaml` (mục 5) |

Những điều sau **viết trong mã**, không có trong CMS. Khi cần đổi, không tự sửa: báo anh Trí.

- Giờ trả lời và lời hẹn trả lời (“1–2 giờ, 8h–22h”): `src/i18n/ui.ts`, `LeadForm.astro`, `ContactView.astro`,
  `ThanksView.astro`.
- Menu, các ô, thông báo và câu đồng ý của form, tiêu đề form khi báo lỗi (`src/i18n/ui.ts`); trang cảm ơn, Chính
  sách bảo mật, Thông tin pháp lý, trang 404.
- Dòng “Online qua Zoom hoặc Google Meet” ở Thông tin lớp học (`src/lib/class-info.ts`) và ở Chính sách bảo mật.
- Bốn trình độ Cambridge A2–C1 (`src/components/CambridgeLevels.astro`).
- Ảnh chia sẻ và chữ trên đó (`scripts/make-brand-assets.mjs`, `src/components/Seo.astro`).
- Hộp thư nhận email báo đăng ký và email tuần (`ALERT_TO` và `send_email` trong `wrangler.jsonc`).

## 5. Con số tổng: con số trung tâm đã công bố

Website chỉ đăng **thành tích nổi bật**, không phải toàn bộ thành tích của học sinh Linglot (D-058). Vì vậy
các con số tổng (“12 giải HSG Toán tỉnh Nghệ An”) là con số Linglot đã công bố, **không đếm từ các tệp
thành tích**. Thêm hoặc gỡ một thành tích thì con số giữ nguyên.

Mọi con số tổng nằm ở `src/content/settings/totals.yaml`:

```yaml
maths:
  year: 2026–2027
  second: 6
  third: 4
  consolation: 2
ielts:
  year: '2026'
  score: '8.0'
  skill: Đọc
  skillScore: '9.0'
```

- `maths` và `english` là giải HSG Toán và HSG Tiếng Anh tỉnh Nghệ An của một **năm học**: số giải Nhất (`first`),
  Nhì (`second`), Ba (`third`), Khuyến khích (`consolation`). Web tự cộng và tự viết câu ở hai ngôn ngữ, cho
  trang chủ, trang Toán, trang thi chuyên/HSG, trang Thành tích nổi bật và mô tả trang.
- `ielts` ghi theo năm: điểm cao trong năm và một kỹ năng điểm cao.
- Chỉ sửa khi trung tâm công bố con số mới. Hỏi người nhờ năm học và số giải từng loại; không tự cộng từ danh
  sách trên web.
- Web đăng nhiều giải hoặc điểm cao hơn con số đã công bố của cùng năm thì con số trên web tự tăng theo. Khi đó
  hỏi trung tâm con số mới rồi sửa tệp này.
- Giải của năm học khác vẫn hiện trên trang Thành tích nổi bật, thành nhóm riêng không có con số.
- Không viết số giải (“12 giải Nhì”), số lượng thành tích đang đăng (“9 chứng chỉ Cambridge”, “3 học sinh đạt
  IELTS 8.0”), “tất cả” hay “toàn bộ thành tích” trong chữ của trang.

Sau khi đổi con số, nhắc anh Trí chạy lại `node scripts/make-brand-assets.mjs`: ảnh chia sẻ của trang Thành tích
nổi bật (`public/og/results-*.png`) in các con số này.

Một con số tổng luôn đi kèm phạm vi và năm (“12 giải HSG Toán tỉnh Nghệ An, năm học 2026–2027”), không bao
giờ cộng dồn nhiều năm mà không nói rõ.

## 6. Quy tắc nội dung (bắt buộc)

1. **Không dùng từ tuyệt đối hoặc hứa hẹn kết quả** (Thông tư 12/2026): “nhất”, “số 1”, “duy nhất”,
   “tốt nhất”, “hàng đầu”, “uy tín nhất”, “cam kết”, “đảm bảo đầu ra”, “bao đậu”, “bao đỗ”, “100%”;
   tiếng Anh: “best”, “top”, “#1”, “guarantee”. Được phép ghi đúng tên giải: “Giải Nhất”, điểm thật
   như “Reading 9.0”, và các chữ “ít nhất”, “thống nhất”. `npm run lint:claims` kiểm tra việc này.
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

## 7. Khi `npm run lint:claims` hoặc `npm run verify` báo lỗi

Danh sách từ ngữ và các điều phải khớp nằm ở `public/admin/cms/rules.js`; CMS dùng cùng danh sách này, nên lời
báo lỗi giống lời cô Hà thấy khi bấm **Lưu**. Mỗi dòng ghi tên tệp, chỗ sai và cách sửa.

| Thông báo | Nguyên nhân thường gặp | Cách sửa |
|---|---|---|
| `… place(s) to change` (lint) hoặc `hold nothing the editor would refuse to save`, kèm tên tệp và câu tiếng Việt | dùng từ cấm, ghi giá tiền, mã lớp, “học viên”, “báo phí”, “đang cập nhật”; số giải viết tay; điểm IELTS không khớp bốn kỹ năng; ngày thi sai hoặc chưa tới | làm theo câu ghi trong thông báo |
| `consent: Chưa có đồng ý…` | thiếu dòng `consent: true`, hoặc `consent: false` | thêm `consent: true` khi đã có đồng ý; chưa có thì xóa tệp |
| `Invalid option: expected one of …` | lựa chọn viết khác danh sách (ví dụ `exam: ielts`) | chép đúng một chữ trong danh sách của thông báo |
| `… cần ô này`, `Không để trống`, `expected string, received undefined` | thiếu ô bắt buộc | so lại với mẫu ở mục 4 |
| `Viết như 7.5 hoặc 8.0`, `Viết tháng và năm`, `Chỉ chữ số`… | sai cách viết số hoặc ngày | viết như thông báo chỉ |
| `every text fits the length its field allows`, kèm `81 of 60` | chữ dài hơn chỗ của nó trên trang | viết gọn lại |
| `a file in two languages has both halves` | thiếu phần `en:` | thêm `en: {}` hoặc phần tiếng Anh |
| `are all files the site reads` | tệp đặt sai thư mục hoặc không phải `.yaml` | chuyển hoặc đổi tên tệp |
| `no page counts the results it lists, or calls the list complete`, kèm câu bị lỗi | viết số lượng thành tích đang đăng, hoặc “tất cả”, “toàn bộ” | bỏ con số hoặc chữ đó |

Nếu lỗi nằm ở phần không phải nội dung, không sửa mã: báo anh Trí.

## 8. Người nhờ cũng có thể tự sửa bằng CMS

Cô Hà có thể tự sửa ở `https://linglot.vn/admin/cms/` (hướng dẫn: `docs/huong-dan/sua-noi-dung.md`).
CMS lưu thẳng vào `main`, cùng các tệp ở trên, nên trước khi sửa hãy `git pull` để lấy bản mới nhất.

## 9. Tài liệu khác

- Thiết kế và lý do của website: `docs/superpowers/specs/2026-12-18-linglot-website-design.md`
- Các quyết định đã chốt: `docs/decisions.md`
- Hướng dẫn cho nhân viên: `docs/huong-dan/`

# Sửa nội dung website linglot.vn

Dành cho cô Hà và nhân viên Linglot. Có hai cách sửa, chọn cách nào tiện:

1. **Tự sửa trong trang quản trị (CMS)** tại `https://linglot.vn/admin/cms/`, trên máy tính hoặc điện
   thoại.
2. **Nhờ trợ lý AI** bằng tiếng Việt, ví dụ “thêm thành tích IELTS 7.5 của em Nguyễn Minh Anh, trường
   Phan Bội Châu, thi ngày 15/1/2027, gia đình đã đồng ý”. Trợ lý đọc tệp `AGENTS.md` trong kho mã và
   làm theo; cô chỉ cần đọc lại bản tóm tắt nó gửi và trả lời “đồng ý”.

Dù chọn cách nào, website tự cập nhật sau khoảng **5 phút**.

## Bốn quy tắc luôn nhớ

- **Chỉ tạo thành tích khi gia đình đã đồng ý**, rồi bật ô “Đã có sự đồng ý của gia đình”. Chưa có
  đồng ý thì **chưa tạo**, kể cả để giữ chỗ: kho mã là công khai, tắt ô đồng ý vẫn để lộ tên và
  trường trên GitHub (và website không cập nhật cho tới khi gỡ tệp đó). Gia đình xin gỡ: **xóa hẳn**
  thành tích đó (mở thành tích → nút **Xóa**), rồi báo anh Trí.
- **Con số tổng là con số Linglot đã công bố**, kèm năm học hoặc năm (ví dụ “12 giải HSG Toán tỉnh Nghệ
  An, 2026–2027”). Website chỉ đăng thành tích nổi bật, nên con số này không đếm từ danh sách trên web: thêm
  hay gỡ một thành tích thì con số giữ nguyên. Khi Linglot công bố con số mới, sửa ở “Số liệu nổi bật”.
- **Không dùng từ tuyệt đối, không ghi giá tiền.** Không “nhất”, “số 1”, “hàng đầu”, “cam kết”, “100%”
  (được ghi “Giải Nhất” vì đó là tên giải). Không ghi học phí bằng tiền. Website cũng không cập nhật
  khi có ba cách viết sau: “học viên” (viết “học sinh”), “báo phí”/“báo giá” (viết “nhắn Zalo để biết
  học phí”), và “đang cập nhật” (để trống ô đó: website tự ẩn).
- **Không ghi mã lớp** (B1.7, B2.10, Toán 9.1…): đó là tên các lớp đang chạy trong trung tâm, không phải
  trình độ và không phải lớp để đăng ký. Website chỉ nói trình độ Cambridge (A2 đến C1) và khối lớp.

## Đăng nhập CMS

![Màn hình đăng nhập CMS](anh/cms-dang-nhap.png)

1. Mở `https://linglot.vn/admin/cms/` bằng Chrome hoặc Edge.
2. Bấm **Đăng nhập bằng GitHub**. Một cửa sổ nhỏ mở trang GitHub: đăng nhập tài khoản GitHub của cô,
   bấm **Authorize** cho “Linglot website editor”; cửa sổ tự đóng. Tài khoản của cô phải là **thành viên
   của tổ chức Linglotedu** (anh Trí mời, cô bấm nhận lời mời trong email) **và** có quyền **Write** vào
   kho `linglot-website` (anh Trí cấp). Nếu nút này lỗi: bấm **Đăng nhập bằng mã truy cập** và dán mã
   truy cập GitHub cô tự tạo (cách tạo: `trien-khai.md`, bước 7).
3. Giao diện tự hiện tiếng Việt nếu trình duyệt dùng tiếng Việt. Nếu đang là tiếng Anh: bấm ảnh đại
   diện góc trên bên phải → **Settings** → **Language** → **Tiếng Việt**.

Đừng dùng nút “Làm việc với kho mã nguồn cục bộ”: nút đó dành cho người lập trình.

## Thêm một thành tích

1. Bên trái chọn **Thành tích** → **Tạo mới**.
2. Điền:
   - **Tên học sinh** (họ tên đầy đủ, hoặc tên và chữ cái đầu nếu gia đình muốn);
   - **Trường** (ví dụ “THCS Đặng Thai Mai”);
   - **Kỳ thi** (IELTS, HSG Tiếng Anh, HSG Toán, thi vào 10 chuyên, Cambridge, English Challenge);
   - **Tên kết quả hiển thị**, tiếng Việt và tiếng Anh, ví dụ “HSG Toán cấp tỉnh, Giải Ba” /
     “Provincial Maths competition, third prize”. Giải học sinh giỏi cấp tỉnh **phải có đúng chữ “cấp tỉnh”**
     trong tên tiếng Việt (không viết “tỉnh Nghệ An”: website tự đổi thành như vậy khi hiện); thiếu
     chữ này thì giải nằm ở nhóm riêng. Website coi mọi giải cấp tỉnh là của
     **tỉnh Nghệ An**: giải cấp tỉnh của tỉnh khác (ví dụ Hà Tĩnh) thì **chưa đăng**, báo anh Trí trước;
   - với IELTS: **Điểm IELTS tổng**, luôn có số sau dấu chấm (7.5, 8.0, không viết 8), và bấm thêm
     **Điểm từng kỹ năng**;
   - với Cambridge: tên kết quả ghi trình độ và tên kỳ thi, ví dụ “Cambridge C1 Advanced”; không ghi
     điểm hay xếp hạng trên chứng chỉ;
   - với HSG và English Challenge: **Giải**. English Challenge là cuộc thi của tỉnh Nghệ An, tên kết
     quả ghi mùa và tỉnh, ví dụ “English Challenge mùa 9 · Nghệ An, Quán quân”;
   - **Thời gian**: `2027`, `2027-03` hoặc `2027-03-15`. Giải học sinh giỏi cấp tỉnh ghi cả tháng, để website
     xếp đúng năm học;
   - **Link bài đăng gốc**: mở bài đăng trên Facebook, bấm vào dòng thời gian đăng bài, chép đường
     link trên thanh địa chỉ (có chữ `/posts/`);
   - **Đầu vào** (không bắt buộc): trình độ khi con bắt đầu học ở Linglot, ví dụ “B1 (9/2025)”. Chỉ
     điền khi biết chắc; dưới tên học sinh hiện “Đầu vào: …” (trên thẻ IELTS và trong bảng giải HSG);
   - bật **Đã có sự đồng ý của gia đình**.
3. Bấm **Lưu**.
4. Không cần sửa con số tổng, trừ khi thành tích mới vượt con số đó: số giải cấp tỉnh đang đăng của một năm
   học nhiều hơn con số Linglot đã công bố, hoặc điểm IELTS cao hơn điểm ở đầu trang chủ của năm đó. Khi ấy
   thành tích mới **chưa** lên website cho tới khi sửa con số: vào **Thông tin chung** → **Số liệu nổi bật**,
   sửa con số, năm học và **Dòng phụ** (số giải từng loại, cộng lại phải bằng con số), ở cả hai ô tiếng Việt và
   tiếng Anh, rồi báo anh Trí vẽ lại ảnh chia sẻ của trang Thành tích nổi bật.
5. Sau lần lưu cuối khoảng 5 phút, mở `https://linglot.vn/thanh-tich` để xem. Mỗi kết quả có link
   riêng để dán vào bài Facebook:
   `https://linglot.vn/thanh-tich?utm_source=facebook&utm_medium=post#ket-qua-<tên tệp>`; tên tệp là
   phần cuối địa chỉ khi mở thành tích đó trong CMS (ví dụ `ielts-nguyen-chuong`).

“Ưu tiên lên trang chủ” chỉ đổi thứ tự trên **trang chủ** và **các trang chương trình**: ở đó website lấy lần
lượt HSG Toán, IELTS, HSG Tiếng Anh, thi chuyên, English Challenge, Cambridge, và kết quả được ưu tiên đứng
trước trong nhóm kỳ thi của nó. Trang Thành tích nổi bật không đổi thứ tự theo ô này (xếp theo giải, điểm và
ngày thi). Chỉ bật cho 2–3 kết quả, hỏi anh Trí trước khi đổi.

## Sửa giáo viên

**Bản nháp không hiện trên web nhưng nằm trong kho mã công khai trên GitHub**, cùng ảnh đã tải lên.
Nên chỉ nhập bằng cấp, điểm, lời giáo viên và ảnh vào CMS **sau khi** chính giáo viên đã đọc và đồng ý
bằng văn bản (gửi bản chữ cho thầy cô đọc qua Zalo hay giấy trước, không qua CMS). Thầy cô **đang dạy ở
trường công lập**: chưa nhập gì vào CMS (kể cả bản nháp) cho tới khi anh Trí đồng ý.

**Giáo viên** → chọn tên. Hồ sơ chỉ hiện trên web khi tắt **Bản nháp**. Chỉ tắt khi chính giáo viên đã
đọc và đồng ý bằng văn bản. Thầy cô **đang dạy ở trường công lập** (sau khi anh Trí đồng ý): bật ô
**Đang dạy ở trường công lập**; khi đó trang hồ sơ không hiện thành tích của học sinh (để thầy
cô không bao giờ đứng cạnh kết quả của học sinh trường mình). Ảnh chân dung: cùng một buổi chụp, cùng
nền cho mọi người, tệp .jpg, .png hoặc .webp (không dùng .svg: website không nhận tệp đó mà chưa có anh
Trí duyệt). **Giới thiệu thêm** (không bắt buộc) hiện trên trang hồ sơ tiếng Việt, dưới thẻ giáo viên;
thẻ trong danh sách hiện 3 bằng cấp đầu, trang hồ sơ hiện đủ.

## Câu hỏi thường gặp, liên hệ, học phí

- **Câu hỏi thường gặp** → **Tạo mới**: viết câu hỏi và trả lời, chọn thêm trang hiện câu hỏi nếu muốn
  (Học online, bốn trang chương trình, Liên hệ). Trang Câu hỏi thường gặp luôn hiện mọi câu hỏi;
  trang chủ không có khối câu hỏi.
- **Lời hẹn trả lời** (“Thường trả lời trong 1–2 giờ, 8h–22h”) chỉ xem, không sửa ở CMS: câu này còn
  nằm trong nhiều chỗ trên website. Muốn đổi giờ trả lời, báo anh Trí.
- **Thông tin chung** → **Liên hệ, công ty, học phí**: số Zalo (chỉ chữ số), số điện thoại (số đầu
  tiên hiện ở nút “Gọi”), tên công ty, mã số thuế, nơi cấp đăng ký kinh doanh, địa chỉ, **năm thành lập**, và cách tính học phí
  (đóng theo tháng hay khóa, học bù, hoàn học phí, những khoản không thu thêm). Ô nào để trống thì
  website không hiện. Chỉ điền điều trung tâm đã chốt; không điền thử hay điền tạm.
  - **Người sáng lập**: chỉ điền khi cô đồng ý được nêu tên trên website (anh Trí ghi lại sự đồng ý
    đó). Ô tên là cách phụ huynh gọi cô, ví dụ “Cô Hà” / “Ms Hà”. Khi có tên, trang Giới thiệu hiện
    khối “Người sáng lập” và trang chủ có một dòng giới thiệu cô. Bật **Cô trực tiếp trả lời tin
    nhắn Zalo** chỉ khi đúng là cô trả lời; khi bật, trang cảm ơn và cạnh form ghi tên cô thay cho
    “Linglot”. Để trống tên thì website không nêu tên ai, trừ trang Chính sách bảo mật: trang đó
    luôn ghi cô Hà là người phụ trách các yêu cầu về dữ liệu cá nhân.
  - **Địa chỉ học trực tiếp**: số nhà, đường, phường (theo tên mới). Khi có địa chỉ, chân trang và
    trang Liên hệ ghi địa chỉ thay cho “TP Vinh, Nghệ An”, kèm link Google Maps.
  - **Một buổi học**: số phút mỗi buổi, số phút nghỉ, số buổi mỗi tuần (chỉ chữ số, ví dụ `90`, `5`,
    `2` hoặc `2-3`), giờ học, và các dòng ghi chú do trung tâm viết. Phần này hiện ở trang chủ, các
    trang chương trình, Lịch học và Học online; các dòng ghi chú chỉ hiện ở trang Học online.

## Lời phụ huynh

**Lời phụ huynh** → **Tạo mới**: chép đúng lời phụ huynh (chỗ lược bớt ghi dấu “…”), ghi người nói bằng
tên gọi của con (“Mẹ của Thùy Dương”, không ghi họ tên phụ huynh), dán link bài đăng gốc và bật ô đồng
ý của gia đình. Lời phụ huynh hiện ở trang chủ và trang Thành tích nổi bật; khi chưa có câu tiếng Anh
thì trang tiếng Anh không hiện.

## Ảnh

Ảnh tự được thu nhỏ còn tối đa 1600 px và đổi sang WebP khi tải lên; tệp gốc nên dưới 4 MB. Không
dùng ảnh mạng, ảnh người nước ngoài hay ảnh do AI vẽ. Thành tích chưa có ô ảnh: website chưa hiện ảnh
giấy chứng nhận, nên đừng tải ảnh chứng nhận lên (mọi tệp tải lên đều nằm trong kho mã công khai).
Khi có phần hiện ảnh, ảnh giấy chứng nhận phải **che ngày sinh và số báo danh** trước khi tải lên.

## Khi website không cập nhật sau 10 phút

Website chỉ cập nhật khi mọi kiểm tra đều đạt. Nguyên nhân thường gặp: có từ bị cấm, thiếu
một ô bắt buộc, hoặc đăng nhiều giải hơn con số đã công bố. Cách xử lý: nhờ trợ lý AI “kiểm tra vì sao website chưa cập
nhật và sửa giúp”, hoặc báo anh Trí. Bản cũ vẫn chạy bình thường trong lúc chờ, phụ huynh không thấy
lỗi.

## Sau khi đổi ảnh hoặc tiêu đề: làm mới bản xem trước trên Facebook và Zalo

Facebook và Zalo nhớ ảnh xem trước của mỗi đường link. Sau khi đổi ảnh chia sẻ hoặc tiêu đề trang:

- Facebook: mở `https://developers.facebook.com/tools/debug/`, dán link trang, bấm **Gỡ lỗi**, rồi
  **Cào lại**.
- Zalo: gửi lại link kèm `?v=2` ở cuối (ví dụ `https://linglot.vn/thanh-tich?v=2`); Zalo coi đó là
  link mới.

## Kiểm tra nội dung mỗi quý (ghi vào lịch)

- Các con số và năm trên trang chủ còn đúng không.
- Số Zalo, số điện thoại, link Messenger còn hoạt động không (bấm thử từ điện thoại).
- Giáo viên đã nghỉ thì bật lại **Bản nháp**.
- Học sinh đã nghỉ học hẳn ở Linglot: chuyển đăng ký của gia đình đó từ **Đã đăng ký học** sang **Đã
  đóng** trên trang xem đăng ký (xem `xem-dang-ky.md`).
- Câu hỏi thường gặp có câu nào lỗi thời không.

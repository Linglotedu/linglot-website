# Khi website bị tấn công hoặc ngập đăng ký rác

Dành cho anh Trí. Nhân viên chỉ cần báo anh Trí và tiếp tục trả lời phụ huynh qua Zalo, điện thoại.

## Dấu hiệu

Website gửi một trong bốn email sau, mỗi loại nhiều nhất một lần trong ngày:

| Email | Nghĩa là | Cần làm |
|---|---|---|
| **Nhiều đăng ký nghi spam: website tạm dừng email báo cho loại này** | đã quá 30 đăng ký nghi spam; đăng ký khác vẫn có email báo | xem danh sách: rác vẫn đến thì làm từ bước 1, đã ngừng thì chỉ cần bước 6 |
| **Quá nhiều đăng ký trong ngày: website tạm dừng email báo đăng ký mới** | đã quá 500 đăng ký thường; tất cả vẫn được lưu | làm từ bước 1 |
| **Form đăng ký đã ngừng nhận đến 7 giờ sáng** | đã lưu đủ 3.000 đăng ký thường | làm từ bước 1, rồi mở lại form (mục cuối trang này) |
| **Website có lượng truy cập bất thường** | đã dùng khoảng 25.000 trong 100.000 yêu cầu miễn phí của ngày | làm từ bước 1 ngay, trước khi dùng hết |

Các dấu hiệu khác: email của Cloudflare báo có tấn công (DDoS) hoặc cơ sở dữ liệu D1 đã hết mức trong ngày; issue
**“linglot.vn không trả lời đúng”** trên GitHub; phụ huynh nói form báo “Chưa gửi được”.

## Những gì website tự làm

- Cloudflare tự chặn các đợt tấn công lớn vào linglot.vn.
- Một địa chỉ mạng gửi quá 40 yêu cầu trong 10 giây thì bị chặn 10 giây.
- Mỗi ngày, tính từ 7 giờ sáng, website lưu tối đa 3.000 đăng ký thường và 1.000 đăng ký nghi spam, gửi
  tối đa 500 email báo cho đăng ký thường và 30 cho đăng ký nghi spam. Mỗi địa chỉ mạng được lưu tối đa 100
  đăng ký.
- Vượt mức gửi email thì đăng ký vẫn được lưu, và email tổng hợp lúc 7 giờ sáng ghi tối đa 100 đăng ký **Mới**,
  xếp đăng ký gần nhất lên đầu, kể cả đăng ký gửi chưa quá 12 giờ.
- Vượt mức lưu thì form trả lại nguyên những gì phụ huynh đã điền, kèm nút nhắn Zalo và gọi.

Trong mọi trường hợp đó, các trang và các nút Zalo, Gọi vẫn chạy.

## Các bước

1. **Xem nguồn.** Cloudflare → `linglot.vn` → **Security** → **Analytics** → tab **Traffic** → **Top
   statistics**. Ô **Source IPs** là các địa chỉ gửi nhiều nhất; bấm **Show more top statistics** để thấy quốc
   gia và đường dẫn. Tab **Events** là những gì đã bị chặn.
2. **Gần hết đến từ vài địa chỉ:** **Security** → **Security rules** → **Create rule** → **Custom rules**: khi
   **IP Source Address** là các địa chỉ đó và **URI Path** bắt đầu bằng `/api/` → **Block**. Nhiều địa chỉ IPv6
   giống nhau ở ba nhóm đầu thường là của một nơi: chặn cả dải, ví dụ `2001:db8:1::/48`. Gói miễn phí có 5 quy tắc
   và đang dùng 4, nên gộp mọi địa chỉ vào một quy tắc. Địa chỉ mạng di động ở Việt Nam thường có nhiều người dùng
   chung, nên xóa quy tắc này khi đã yên.
3. **Form vẫn bị ngập:** ở **Security rules**, dòng **Under attack 1: form from Vietnam only** → **⋯** →
   **Enable**. Chỉ người đang ở Việt Nam gửi được form và đăng nhập được CMS; phụ huynh ở nước ngoài vẫn xem
   website và nhắn Zalo được.
4. **Vẫn chưa đủ:** dòng **Under attack 2: check every visitor** → **⋯** → **Enable**. Khách vào website phải
   chờ Cloudflare kiểm tra vài giây, và một số người mở link trong Facebook hoặc Zalo có thể không vào được, nên
   chỉ bật khi thật cần.
5. **Khi đã yên, tắt lại:** **⋯** → **Disable**.
6. **Xóa đăng ký rác một lần:** `trien-khai.md`, mục 5. Lệnh ở đó chỉ xóa đăng ký còn **Mới** có nhãn **Nghi
   spam**; rác không có nhãn này cần một lệnh khác, lọc theo nội dung của rác.

Khi một trong hai quy tắc **Under attack** đang bật, các bước kiểm tra tự động của GitHub (vài lần mỗi ngày, và
ở cuối mỗi lần triển khai) báo lỗi, vì máy chủ GitHub ở nước ngoài. Website không hỏng. Tắt quy tắc xong, nếu có lần
**Deploy** lỗi ở bước “Check the live site”, bấm **Re-run all jobs** ở lần chạy mới nhất, rồi đóng các issue.

## Khi form ngừng nhận đến sáng hôm sau

**Đã đủ 3.000 đăng ký trong ngày.** Khi đã chặn được nơi gửi rác, mở lại form ngay bằng lệnh sau, trên máy anh
Trí, trong thư mục kho mã. Website đếm lại từ đầu; nếu lại vượt mức, website sẽ gửi lại email cảnh báo:

```bash
npx wrangler d1 execute linglot-leads --remote --command "UPDATE counters SET n = 0 WHERE key IN ('stored', 'alerts', 'closed', 'paused:alerts')"
```

**Đã hết 100.000 yêu cầu miễn phí của Cloudflare.** Mức này dùng chung cho form, danh sách đăng ký và đăng nhập
CMS: cả ba ngừng đến 7 giờ sáng rồi tự chạy lại. Các trang và các nút Zalo, Gọi không tính vào đó nên vẫn chạy.
Nếu việc này lặp lại, gói **Workers Paid** (5 đô la Mỹ một tháng) cho 10 triệu yêu cầu mỗi tháng: anh Trí
quyết định.

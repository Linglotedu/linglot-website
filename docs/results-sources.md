# Results: verified sources from the Linglot Facebook page

Collected 19 Dec 2026 from facebook.com/linglotacademy. These are public posts. Tri has confirmed that
the centre holds consent for everything it posted there, so names, schools and results may be shown
on the website.

Use the canonical `www.facebook.com` form of each link (the `web.` prefix was only a redirect).

## Post links, for `sourceUrl`

| Result(s) | Post date | Post URL |
|---|---|---|
| Nguyễn Hoàng and Nguyễn Chương, IELTS 8.0 (test 08/08/2026) | 10 Aug 2026 | https://www.facebook.com/linglotacademy/posts/pfbid02fVpJfpCemz4A7UrwNXrz1oFn58sYu9mzipmLznSSwZapehmiBZASeRV1UZEy4Xh1l |
| Ngô Thị Anh Thư, IELTS 8.0 (THPT chuyên Phan Bội Châu) | 8 Dec 2026 | https://www.facebook.com/linglotacademy/posts/pfbid032nYcfBEavcGPiFkjGZhSCUEDxZZ998QhaxsiaGrjCAQDBsesUYjHtYyfAazgToRJl |
| 4 HSG Tiếng Anh cấp tỉnh prizes (Hoàng Thanh Hà, Ngô Phạm Hà An, Hà Danh Quý, Trần Quang Khải) | Dec 2026 | https://www.facebook.com/linglotacademy/posts/pfbid023hJ4b42nv8ATKAJs9jTPddQCWVv5T2ZGvErSC1DmXWVisVr8PGJET9SitBULGVPWl |
| 12 HSG Toán cấp tỉnh prizes (list below) | 12 Dec 2026 | https://www.facebook.com/linglotacademy/posts/pfbid02Fq9vCUwN6eZG5wLN9oG7bZwWTFFDNe2ytXTdyobdhDtkr1AnkGfBJjvdH3Cd2hyul |

## HSG Toán cấp tỉnh 2026: the 12 prize winners (from the post's image)

| # | Student | School | Prize |
|---|---|---|---|
| 1 | Võ Trọng Minh | THCS Thành Vinh 3 (Lê Lợi) | Giải Nhì |
| 2 | Thái Hữu Đạt | THCS Bạch Liêu | Giải Nhì |
| 3 | Đào Lê Hoàng | THCS Thành Vinh 3 (Lê Lợi) | Giải Nhì |
| 4 | Hoàng Đức Minh | THCS Đặng Thai Mai | Giải Nhì |
| 5 | Thái Hải Nam | THCS Đặng Thai Mai | Giải Nhì |
| 6 | Phan Bảo Long | THCS Kim Liên | Giải Nhì |
| 7 | Ngô Đức Minh Quân | THCS Vinh Lộc 1 (Hưng Lộc) | Giải Ba |
| 8 | Lê Hoàng Quân | THCS Đặng Thai Mai | Giải Ba |
| 9 | Nguyễn Trọng Nhân | THCS Đặng Thai Mai | Giải Ba |
| 10 | Trần Ngô Quốc Khánh | THCS Lê Hồng Phong | Giải Ba |
| 11 | Phan Diệu Vy | THCS Kim Liên | Giải Khuyến khích |
| 12 | Nguyễn Thảo Trang | THCS Văn Kiều | Giải Khuyến khích |

Totals: 6 Giải Nhì, 4 Giải Ba, 2 Giải Khuyến khích. The stat label can become "12 giải HSG Toán cấp tỉnh
(6 Nhì, 4 Ba, 2 Khuyến khích)", period 2026. The post also names the centre's "lớp mũi nhọn thi
chuyên 9.1" class.

## What to change in the site content (cloud session, on `build/site-v1`)

1. Set `sourceUrl` on the 7 existing result entries to the post URLs above. The cards then show "Xem
   bài đăng gốc" instead of "Xem trên Facebook".
2. Add 12 `hsg-toan` result entries from the table: `exam: hsg-toan`, `prize`, `school`,
   `date: 2026-12`, `consent: true`, `sourceUrl` = the Toán post, `featured: false` except the six
   Giải Nhì, which may be featured on the Maths page.
3. Update the Maths stat label with the breakdown above.
4. Run `npm run lint:claims` and check the results wall order (Nhì before Ba before Khuyến khích).

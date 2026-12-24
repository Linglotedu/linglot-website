# Đưa website linglot.vn lên mạng: các bước còn lại

Cập nhật 19/12/2026. Mỗi bước ghi rõ **ai làm**: **anh Trí** (cần tài khoản hoặc thiết bị của anh),
**cô Hà**, hoặc **phiên làm việc trên máy anh Trí** (trợ lý AI chạy trên máy anh, có quyền
Cloudflare). Các giá trị dưới đây không phải mật khẩu; mật khẩu và mã bí mật không bao giờ ghi vào
tệp này.

## Đã xong
- Khóa triển khai Cloudflare đã tạo và lưu trong GitHub. **Còn phải** chuyển vào ba môi trường và xóa
  khỏi mục chung (bước 1, mục 1–4) **trước** bước 3.
- Tài khoản Cloudflare của Linglot (ID tài khoản `95ea9602c1565f60bba6d8c01564c3ff`).
- Tên miền `linglot.vn` đã chuyển DNS sang Cloudflare (gói Free), máy chủ tên `chuck` và `sandra`.
- Cơ sở dữ liệu D1 `linglot-leads` (`10b15f48-97ae-4a13-a379-3625feeeeb80`), chưa có bảng: bảng được
  tạo ở lần triển khai đầu (bước 3).
- Zero Trust (nhóm `linglot`), ứng dụng Access “Linglot staff leads” bảo vệ `linglot.vn/staff`, đăng
  nhập bằng mã PIN qua email.
- Email Routing: `lienhe@linglot.vn` và `tuyensinh@linglot.vn` chuyển về Gmail của Linglot.
- Các giá trị trên đã nằm trong `wrangler.jsonc`.
- Ruleset `main` trên GitHub (chặn xóa nhánh và force push), ngày 19/12/2026 (bước 8).

## 1. Khóa triển khai cho GitHub (đã tạo; còn chuyển vào ba môi trường, anh Trí)

Anh Trí đã tạo khóa `linglot-website-deploy` (mẫu **Edit Cloudflare Workers** thêm **D1 Edit**) và lưu
vào GitHub thành `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID` ngày 18/12/2026.

Để một mã sửa nội dung (của CMS hay của trợ lý AI) không thể đưa **mã chương trình** lên website,
khóa chỉ nằm trong ba “môi trường” của GitHub (D-016). Kho mã → **Settings** → **Environments**:

1. **New environment** `production`: bật **Required reviewers**, chọn anh Trí; ở **Deployment branches
   and tags** chọn **Selected branches** → thêm `main`. Ở **Environment secrets**, thêm
   `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID` (cùng giá trị như hiện nay).
2. **New environment** `production-content`: không có người duyệt; nhánh `main`; cùng hai mã.
3. **New environment** `preview`: người duyệt anh Trí; cùng hai mã.
4. Quay lại **Settings** → **Secrets and variables** → **Actions** → xóa hai mã ở mục **Repository
   secrets**.

Nếu quên mục 1 (môi trường `production` chưa có người duyệt), lần chạy **Deploy** dừng ngay với thông
báo “Deploy stopped” và không đưa gì lên; làm mục 1 rồi bấm **Re-run all jobs**. Nếu một môi trường
thiếu hai mã, lần chạy báo lỗi “Deploy failed” (không còn âm thầm bỏ qua).

Từ đó: một lần lưu chỉ đổi nội dung (thành tích, giáo viên, câu hỏi, ảnh, tài liệu) so với lần đưa lên
gần nhất thì lên website ngay; mọi thay đổi khác chờ anh Trí bấm **Review deployments** → chọn
`production` → **Approve and deploy** (GitHub gửi email). Khi một thay đổi đang chờ duyệt, các lần lưu
nội dung sau cũng chờ theo, nên anh Trí xử lý sớm. Bản xem
trước của một nhánh chỉ chạy khi bấm tay (Actions → **Deploy** → **Run workflow**) và cũng chờ duyệt.

**Duyệt là đưa lên cả nhánh `main`, không chỉ commit mới nhất.** Mỗi lần chạy so `main` với commit đang
chạy trên linglot.vn, nên một thay đổi mã đã **từ chối** (hoặc đã lỗi) vẫn nằm trong mọi lần chạy sau:
lần lưu nội dung tiếp theo cũng chờ duyệt, và nếu anh Trí duyệt lần đó thì đoạn mã đã từ chối cũng lên
website. Trước khi bấm **Approve and deploy**, mở lần chạy → job **classify** → phần **Summary** ở đầu
trang: mục “Duyệt lần triển khai này cũng đưa lên các tệp mã sau” liệt kê mọi tệp không phải nội dung sẽ
lên. Từ chối thì chưa đủ: sau khi từ chối, **hoàn tác commit đó trên `main`** (trên máy:
`git revert <commit>` rồi `git push`; hoặc trên GitHub, mở PR của commit → **Revert**). Sau khi hoàn
tác, `main` chỉ còn khác bản đang chạy ở phần nội dung (hoặc không khác gì), nên lần chạy của chính
commit hoàn tác và các lần lưu nội dung sau lại lên ngay, không chờ duyệt.

Các lần chạy **Deploy** đi lần lượt từng lần một: một lần chờ duyệt giữ chỗ, mọi lần sau xếp hàng sau
nó. Nên trước khi đẩy commit hoàn tác, mở Actions → **Deploy** và **từ chối** (hoặc **Cancel workflow**)
**mọi** lần chạy khác đang chờ duyệt hay đang xếp hàng: một lần lưu nội dung xếp hàng trong lúc thay
đổi mã chờ duyệt cũng chứa đoạn mã đó, nên khi đến lượt nó lại chờ duyệt và giữ chỗ trước lần chạy hoàn
tác. Nội dung của những lần đó không mất: lần chạy hoàn tác đưa lên cả nhánh `main`.

Từ chối cũng làm GitHub mở (hoặc thêm bình luận vào) issue “Deploy lỗi trên linglot.vn” giao cho anh
Trí, với câu “lỗi trước khi đưa gì lên, website vẫn chạy bản cũ”: đó là do lần từ chối, không phải sự
cố. Đóng issue sau khi lần chạy hoàn tác lên xanh.

**Chạy lại một lần chạy: luôn bấm Re-run all jobs**, không bấm **Re-run failed jobs**. Chạy lại một lần
chạy cũ khi đã có bản mới hơn lên website sẽ dừng với thông báo “Deploy stopped … newer than this run's
commit”: đó là đúng, vì đưa lên sẽ quay website về bản cũ. Khi đó bấm **Re-run all jobs** ở lần chạy mới
nhất, hoặc chạy tay (Actions → **Deploy** → **Run workflow** trên `main`, chờ duyệt).

**Website hỏng sau một lần triển khai.** Issue báo lỗi nói rõ bản mới đã lên hay chưa. Nếu bản mới đã
lên và linglot.vn hỏng: hoàn tác commit gây lỗi trên `main` (`git revert <commit>` rồi `git push`, hoặc
**Revert** trên GitHub) và duyệt lần chạy đó nếu nó chờ duyệt. Cần gỡ ngay trong lúc chờ: trên máy anh
Trí, `npx wrangler rollback` (quay Worker về bản trước), rồi vẫn hoàn tác trên `main`, nếu không lần
triển khai sau sẽ đưa lại bản lỗi. Nếu issue nói bản mới đã lên nhưng website vẫn chạy bình thường (ví
dụ lần đầu chờ chứng chỉ tên miền), bấm **Re-run all jobs** để GitHub ghi nhận lần triển khai.

Nếu lần triển khai đầu (bước 3) báo lỗi quyền khi gắn tên miền `linglot.vn` (thông báo có chữ
`Authentication error` hoặc `custom domain`): vào `https://dash.cloudflare.com/profile/api-tokens` →
khóa đó → **Edit**, thêm **Zone** → **DNS** → **Edit** cho `linglot.vn`, lưu, rồi chạy lại lần triển khai
(Actions → **Deploy** → **Re-run all jobs**).

## 2. Mã bí mật của máy chủ (phiên làm việc trên máy anh Trí)

Trong thư mục kho mã, sau khi đã đăng nhập `npx wrangler login`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

```bash
npx wrangler secret put IP_SALT
```

Dán chuỗi vừa in ra khi được hỏi. Không lưu chuỗi này ở đâu khác. Làm bước này **trước** bước 3, hoặc
ngay sau lần triển khai đầu nếu Worker chưa có, và trước khi giới thiệu website. Thiếu `IP_SALT` thì
website vẫn chạy, nhưng không đếm số lần gửi từ cùng một nơi: không đánh dấu thư rác, và cũng tắt
giới hạn 20 email báo mỗi nơi gửi, nên một đợt gửi hàng loạt sẽ gửi email báo cho từng lần.

Báo đăng ký qua Telegram (không bắt buộc): **trước khi bật**, nhờ trợ lý AI thêm Telegram (máy chủ ở
nước ngoài) vào trang Chính sách bảo mật, cả bản tiếng Việt và tiếng Anh, vì tin báo chứa tên và số
điện thoại phụ huynh. Sau đó mới đặt `npx wrangler secret put TELEGRAM_TOKEN` và
`npx wrangler secret put TELEGRAM_CHAT`.

## 3. Lần triển khai đầu (anh Trí bấm hợp nhất)

1. Mở PR **Website linglot.vn bản 1** từ `build/site-v1` vào `main` (đã có sẵn; mọi commit của nhánh
   mang tên anh Trí). Chờ lần chạy **CI** báo xanh cả hai job `verify` và `e2e` (tab **Checks** của
   PR). Chưa xanh thì chưa hợp nhất: `npm run verify` cũng là cửa của lần triển khai đầu.
2. Hợp nhất PR vào `main` trên GitHub bằng **Squash and merge** (không dùng **Create a merge commit**
   hay **Rebase and merge**). Trước khi bấm **Confirm squash and merge**, xóa hết các dòng
   `Co-authored-by:` trong ô nội dung commit (nếu có), và để tác giả là tài khoản của anh Trí. Sau khi
   hợp nhất, xóa nhánh `build/site-v1` trên GitHub (nút **Delete branch** trên trang PR).
3. GitHub Actions chạy **Deploy**: kiểm tra toàn bộ, tạo bảng trong D1
   (`wrangler d1 migrations apply`), triển khai Worker và gắn tên miền `linglot.vn` (Cloudflare tự tạo
   bản ghi DNS và chứng chỉ), rồi tự kiểm tra trang chủ và `/api/lead`. Mất khoảng 5 phút.
4. **`www` chuyển về tên miền chính** (phiên làm việc trên máy anh Trí, trong bảng điều khiển
   Cloudflare của `linglot.vn`):
   - **DNS** → **Add record**: loại `AAAA`, tên `www`, địa chỉ `100::`, bật **Proxied** (đám mây cam).
   - **Rules** → **Redirect Rules** → **Create rule** → mẫu **Redirect from WWW to root**, hoặc tự
     đặt: khi `Hostname` bằng `www.linglot.vn` → **Dynamic**,
     `concat("https://linglot.vn", http.request.uri.path)`, mã **301**, bật **Preserve query
     string**.
   - Không tạo bản ghi nào cho `app`.
5. Mở `https://linglot.vn` và `https://www.linglot.vn/toan?x=1` (phải chuyển về
   `https://linglot.vn/toan?x=1`).

Lần triển khai đầu chứa mã, nên chờ anh Trí duyệt: **Review deployments** → `production` → **Approve
and deploy**. Nếu lần đầu chạy luôn mà **không** hỏi duyệt, bấm **Cancel workflow** ngay, làm lại
mục 1 (Khóa triển khai cho GitHub), ý 1–4, rồi bấm **Re-run all jobs**.

Bản xem trước của nhánh khác: Actions → **Deploy** → **Run workflow**, chọn nhánh, anh Trí duyệt trong
`preview`; dòng “Preview URL” hiện trong lần chạy đó. Bản xem trước dùng chung cơ sở dữ liệu thật: form
gửi ở đó là đăng ký thật, nhớ xóa đăng ký thử.

## 4. Kiểm tra ngay sau triển khai (phiên làm việc trên máy anh Trí)

```bash
curl -sI https://linglot.vn/ | grep -iE "content-security|strict-transport|x-content-type|referrer|permissions|x-robots"
```

```bash
curl -sI https://linglot.vn/admin/cms/ | grep -iE "content-security|x-robots"
```

```bash
curl -s https://linglot.vn/cdn-cgi/trace
```

```bash
for a in GPTBot Googlebot facebookexternalhit/1.1 Mozilla/5.0; do curl -s -o /dev/null -w "$a %{http_code}\n" -A "$a" https://linglot.vn/; done
```

- Trang chủ có đủ 6 dòng bảo mật; `strict-transport-security` là `max-age=31536000`, **không** có
  `includeSubDomains`.
- Lệnh cuối: `GPTBot` bị từ chối (403), ba dòng còn lại mở được (200). Website từ chối các công cụ thu
  thập nội dung cho AI, nhưng Google, Bing, Cốc Cốc và phần xem trước link trên Facebook, Zalo vẫn đọc
  được (`docs/cloudflare-setup.md`, mục Crawlers).
- Gửi thử form ở `https://linglot.vn/lien-he` bằng số của mình → email “Đăng ký mới” về Gmail trong
  1 phút. Trong Gmail đó, tạo bộ lọc cho thư từ `website@linglot.vn` gắn nhãn **Đăng ký website**
  (Gmail → ô tìm kiếm → biểu tượng bộ lọc → **Từ**: `website@linglot.vn` → **Tạo bộ lọc** → **Áp dụng
  nhãn**), để cô Hà xóa thư cũ hơn 12 tháng mỗi tháng (`docs/huong-dan/xem-dang-ky.md`) → mở `https://linglot.vn/staff/leads`, đăng nhập bằng PIN, thấy đăng ký thử → **Xóa vĩnh
  viễn** nó.
- Thử `https://linglot.vn/staff/leads` ở cửa sổ ẩn danh: phải hiện trang đăng nhập Cloudflare.

## 5. Người được xem đăng ký (anh Trí)

Zero Trust → **Access** → **Policies** → `Linglot staff` → thêm email của cô Hà, anh Trí và nhân viên
trả lời phụ huynh → **Save**. Người nghỉ việc: xóa email khỏi đây.

**Xóa một loạt đăng ký rác** (khi nhân viên báo có hàng loạt đăng ký “Nghi spam”; trang nhân viên chỉ
xóa từng đăng ký). Trên máy anh Trí, trong thư mục kho mã, đổi hai mốc giờ (giờ Việt Nam) cho đúng đợt
rác, đếm trước rồi mới xóa:

```bash
W="suspect = 1 AND status = 'new' AND created_at BETWEEN strftime('%s','2027-01-05 13:00','-7 hours')*1000 AND strftime('%s','2027-01-05 15:00','-7 hours')*1000"
npx wrangler d1 execute linglot-leads --remote --command "SELECT COUNT(*), MIN(parent_name), MAX(parent_name) FROM leads WHERE $W"
npx wrangler d1 execute linglot-leads --remote --command "DELETE FROM leads WHERE $W"
```

Chỉ xóa đăng ký còn **Mới** và mang nhãn **Nghi spam**; trước khi chạy lệnh thứ hai, nhờ nhân viên xem
mục **Nghi spam** để chắc trong đợt đó không có phụ huynh thật (có thì đổi trạng thái của họ trước).

## 6. Đếm lượt xem trang (anh Trí)

Cloudflare → **Analytics & Logs** → **Web Analytics** → **Add a site** → `linglot.vn` → **Enable**
(chế độ tự động, không cần thêm mã). Không dùng cookie, nên website không cần hỏi đồng ý cookie.

### Lượt bấm Zalo, Gọi, Messenger và gửi form (spec §8.5)

Website ghi mỗi lượt bấm nút liên hệ và mỗi lần gửi form vào bảng `events` của D1 (không có IP hay mã
nhận dạng; tự xóa sau 400 ngày). Chưa có trang xem riêng; xem theo tháng bằng lệnh (phiên làm việc
trên máy anh Trí, sau `npx wrangler login`):

```bash
npx wrangler d1 execute linglot-leads --remote --command "SELECT strftime('%Y-%m', created_at/1000, 'unixepoch') AS month, name, channel, location, in_app, utm_source, COUNT(*) AS n FROM events GROUP BY 1, 2, 3, 4, 5, 6 ORDER BY 1 DESC, n DESC"
```

`name` là loại sự kiện (`cta_click` bấm nút, `form_start` bắt đầu điền form, `form_submit` gửi form,
`lang_switch` đổi ngôn ngữ), `channel` là kênh (zalo, call, messenger, form), `location` là chỗ bấm (hero, sticky, results…),
`in_app` = 1 khi mở trong ứng dụng Facebook, `utm_source` là nguồn của link (ví dụ `facebook`). Đây là
số liệu cho lần xem lại sau 3 tháng (spec §15): ô Messenger và chữ trên nút.

## 7. Đăng nhập CMS bằng GitHub (anh Trí)

Cách đăng nhập hiện nay: nút **Đăng nhập bằng GitHub** ở `https://linglot.vn/admin/cms/`. Nút này mở
một cửa sổ nhỏ qua máy chủ của chính website (`/api/cms-auth`, D-055), không qua Netlify.

1. **OAuth App** (đã tạo trong tổ chức `Linglotedu`): tổ chức → **Settings** → **Developer settings** →
   **OAuth Apps**, với các ô:
   - **Application name**: `Linglot website editor`
   - **Homepage URL**: `https://linglot.vn`
   - **Authorization callback URL**: `https://linglot.vn/api/cms-auth/callback`
   - **Enable Device Flow**: để tắt.

   Client ID (`Ov23liCSF7gMYrHso28c`, không phải bí mật) đã nằm trong `wrangler.jsonc`, ô
   `GITHUB_CLIENT_ID`. Nếu tạo lại app, sửa ô này.
2. **Client secret**: trong trang OAuth App, bấm **Generate a new client secret**. Anh Trí tự dán mã
   này vào Cloudflare → **Workers & Pages** → `linglot-website` → **Settings** → **Variables and
   secrets** → **Add** → loại **Secret**, tên `GITHUB_CLIENT_SECRET`. Không ghi mã vào tệp nào, không gửi
   qua chat. Thiếu mã này thì `https://linglot.vn/api/cms-auth/auth?provider=github` trả lỗi 503.
3. **Quyền của cô Hà**: anh Trí mời tài khoản GitHub của cô làm **thành viên (member) của tổ chức
   `Linglotedu`** (tổ chức → **People** → **Invite member**). Lời mời này chưa cho cô quyền ghi vào kho.
   Sau khi cô nhận lời mời, anh Trí cấp quyền: kho `linglot-website` → **Settings** → **Collaborators and
   teams** → **Add people** → chọn tài khoản của cô (lúc này đã là thành viên) → vai trò **Write**.
   Cách khác: mời cô làm **Owner** ngay từ đầu (bước 9 cũng làm vậy).
4. **Thử**: mở `https://linglot.vn/admin/cms/` → **Đăng nhập bằng GitHub** → GitHub hỏi cấp quyền cho
   “Linglot website editor” → **Authorize**. Cửa sổ nhỏ tự đóng và CMS hiện danh sách nội dung.

CMS chỉ xin quyền `public_repo` (ghi vào kho công khai mà tài khoản có quyền) và `read:user`, không xin
`repo` (mọi kho riêng tư), vì kho website là công khai. Mỗi lần lưu ghi đúng tên tài khoản của cô.

**Cách dự phòng** nếu nút GitHub lỗi: cô tự tạo mã truy cập: ảnh đại diện → **Settings** → **Developer
settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**: chủ sở hữu
`Linglotedu`, chỉ kho `linglot-website`, quyền **Contents: Read and write**, hạn 90 ngày; rồi dán vào nút
**Đăng nhập bằng mã truy cập** của CMS. Mã này chỉ dùng được khi cô là thành viên tổ chức (không phải
cộng tác viên ngoài). Nếu tổ chức yêu cầu duyệt mã, anh Trí duyệt ở Settings của tổ chức → **Personal
access tokens** → **Pending requests**.

### Để sau: đăng nhập bằng tên và mật khẩu (Sveltia CMS Additions)

Khi muốn cô Hà đăng nhập không cần tài khoản GitHub:

1. Tạo một chuỗi bí mật quản trị dài ít nhất 32 ký tự (dùng lệnh ở bước 2) và lưu vào trình quản lý
   mật khẩu.
2. Mở `https://sveltiacms.app/docs/additions/setup`, bấm **Deploy to Cloudflare**, chọn tài khoản
   Linglot, nhập chuỗi bí mật vào `ADMIN_SECRET`.
3. Cloudflare → **Workers & Pages** → Worker vừa tạo → **Domains** → bật địa chỉ **workers.dev**.
   Chép địa chỉ (dạng `https://….workers.dev`).
4. Trong `public/admin/cms/config.yml`, bỏ dấu `# ` trước `auth_type: additions`, thay `base_url` bằng
   địa chỉ vừa chép và xóa dòng `auth_endpoint`, rồi đăng lên `main` (hoặc nhờ trợ lý AI).
5. Mở `https://linglot.vn/admin/cms/` → **Use Admin Secret** → nhập chuỗi bí mật. Làm theo hướng dẫn:
   tạo tài khoản quản trị cho anh Trí, thêm tên miền `linglot.vn`, tạo GitHub App và cài vào **chỉ**
   kho `Linglotedu/linglot-website`.
6. **Administration** → **Users** → **Add User**: tài khoản cho cô Hà, vai trò **editor**. Gửi cô mật
   khẩu tạm; cô đổi ở lần đăng nhập đầu.

Cùng lúc với bước 4, thu hẹp chính sách bảo mật của CMS về đúng địa chỉ đó: trong `worker/headers.ts`
(`CMS_HEADERS`) và `public/_headers` (khối `/admin/*`), thay `https://*.workers.dev
wss://*.workers.dev` bằng `https://<địa chỉ>` và `wss://<địa chỉ>` (nhờ trợ lý AI). Bước kiểm tra tự
động báo lỗi nếu quên. Đây là thay đổi mã, nên cần anh Trí duyệt khi triển khai.

## 8. Bảo vệ nhánh `main` (anh Trí; ruleset `main` đã tạo ngày 19/12/2026)

Ruleset `main` đã có từ 19/12/2026. Phần dưới đây ghi lại cách tạo, để kiểm tra hoặc tạo lại:
GitHub → **Settings** → **Rules** → **Rulesets** → **New branch ruleset**: tên `main`, nhắm nhánh mặc
định, bật **Restrict deletions** và **Block force pushes**. **Không** bật “Require a pull request”: CMS
và trợ lý AI lưu thẳng vào `main`. Nội dung lỗi không lên được website vì bước Deploy kiểm tra trước,
và thay đổi mã chờ anh Trí duyệt (bước 1).

Báo lỗi triển khai và kiểm tra hoạt động: kho mã → **Settings** → **Secrets and variables** →
**Actions** → tab **Variables** → **New repository variable**: tên `ALERT_ASSIGNEE`, giá trị là tên tài
khoản GitHub của anh Trí. Khi một lần triển khai trên `main` hoặc một lần kiểm tra hoạt động bị lỗi,
GitHub mở (hoặc thêm bình luận vào) một issue giao cho anh Trí, và GitHub gửi email cho người được
giao. Email “workflow lỗi” của GitHub chỉ đến người đẩy thay đổi (với lần lưu từ CMS là tài khoản của
cô Hà hoặc ứng dụng CMS), nên không dựa vào nó. Sau khi bật `UPTIME_CHECK` dưới đây, chạy thử một lần
**Uptime** bằng tay để chắc chắn không lỗi. GitHub tự tắt lịch kiểm tra nếu kho mã 60 ngày không có
thay đổi nào; khi đó GitHub gửi email báo trước, và chỉ cần bật lại ở tab Actions.

Bật kiểm tra website mỗi 30 phút (sau khi website đã chạy): kho mã → **Settings** → **Secrets and
variables** → **Actions** → tab **Variables** → **New repository variable**: tên `UPTIME_CHECK`, giá
trị `on`. Khi website không trả lời, issue báo lỗi ở trên được mở và giao cho anh Trí. Ngoài ra, trong mùa tuyển sinh, website
tự gửi email nếu 2 ngày liền không có đăng ký nào (không tính đăng ký nghi spam). Mỗi sáng thứ Hai,
website gửi tới `ALERT_TO` một email “Tuần qua: …” chỉ có các con số, kể cả khi đều là 0; thứ Hai nào
không có email đó nghĩa là email báo đăng ký có thể đã ngừng gửi (`xem-dang-ky.md`).

## 9. Tài khoản có hai người quản lý (anh Trí)

- Cloudflare → **Manage Account** → **Members** → **Invite**: email của cô Hà, vai trò **Super
  Administrator**. Cả hai người bật xác thực hai bước (**My Profile** → **Authentication**).
- GitHub: tổ chức `Linglotedu` có ít nhất hai **Owner** (anh Trí và cô Hà), cả hai bật 2FA.
- Zalo OA (nếu có) và trang Facebook: thêm cô Hà làm quản trị viên.

## 9b. Bảo mật tên miền (anh Trí, không bắt buộc)

DNSSEC: P.A Việt Nam bán DNSSEC như dịch vụ trả phí. Nếu gia hạn, nhập bản ghi DS sau ở P.A rồi bật
DNSSEC trong Cloudflare: `2371 13 2 DDBDB1AC8DD506A538EF403A46D74B0ED24990402616300C65BFA46649A703BB`.
Không gia hạn thì bỏ qua, website vẫn chạy bình thường.

Kiểm tra thông tin chủ thể tên miền `linglot.vn` ở P.A là công ty hoặc anh Trí, còn đúng.

## 10. Mạng Việt Nam (anh Trí hoặc nhân viên, bằng điện thoại)

1. Mở `https://linglot.vn` và `https://linglot.vn/cdn-cgi/trace` trên mạng **VNPT**, **Viettel**,
   **FPT** (wifi nhà) và **4G**. Trang phải mở trong vài giây; dòng `colo=` thường là `SIN` hoặc `HKG`.
2. Nếu VNPT không mở được hoặc rất chậm: Cloudflare → `linglot.vn` → **SSL/TLS** → **Edge
   Certificates** → tắt **Encrypted Client Hello (ECH)** nếu có mục này, thử lại.
3. Nếu vẫn lỗi: báo phiên làm việc trên máy anh Trí (phương án dự phòng: gói Pro, hoặc chuyển tạm sang
   máy chủ tĩnh khác).

## 11. Trước khi quảng bá (bắt buộc)

- Chân trang và trang `https://linglot.vn/thong-tin-phap-ly` hiện **tên công ty, mã số thuế, địa chỉ
  đăng ký và email**. Chưa có thì chưa đăng link website lên Facebook, Zalo (bước 13).
- Thử trên điện thoại thật như dưới đây.
- **Duyệt bản tiếng Anh** (spec §9, §17.1.8): anh Trí cùng cô Hà đọc mọi trang tiếng Anh (`/en`,
  `/en/online-classes`, `/en/english`, `/en/maths`, `/en/results`, `/en/teachers` và hồ sơ giáo viên
  đã công khai, `/en/about`, `/en/contact`, `/en/privacy`) và trang cảm ơn `/en/thank-you`, sửa chỗ chưa ổn,
  rồi ghi “Đã duyệt bản tiếng Anh, ngày …, người duyệt …” vào `docs/launch-checklist.md`.

### Thử trên điện thoại thật

Trên từng trình duyệt: **Chrome Android**, **trình duyệt trong Facebook**, **trong Zalo**, **Safari
iPhone**, **trong Messenger**:

- gửi form (một lần có mạng tốt, một lần bật chế độ máy bay giữa chừng rồi tắt);
- bấm các nút **Nhắn Zalo**, **Gọi**, **Messenger**;
- bấm **English** / **Tiếng Việt**;
- dán link vào Zalo và Facebook, xem ảnh và tiêu đề xem trước;
- trang không giật khi tải (chữ tiêu đề không nhảy dòng), mở trong khoảng 2 giây trên 4G;
- mở lần thứ hai: tiêu đề hiện đúng phông Be Vietnam Pro;
- trên Android 12 trở lên: lần đầu mở trên mạng chậm, tiêu đề hiện phông thay thế đậm cùng cỡ.

Ghi kết quả vào `docs/launch-checklist.md` (phiên làm việc trên máy anh Trí giữ tệp này).

## 12. Kết nối kênh (cô Hà)

- Trang Facebook Linglot → **Chỉnh sửa nút** → **Tìm hiểu thêm** → `https://linglot.vn/?utm_source=facebook&utm_medium=page-button`.
- Zalo OA (nếu có): menu → link `https://linglot.vn/?utm_source=zalo&utm_medium=oa-menu`.
- Bài đăng thành tích mới: dẫn link tới đúng thẻ của kết quả đó,
  `https://linglot.vn/thanh-tich?utm_source=facebook&utm_medium=post#ket-qua-<tên tệp>`. Tên tệp là
  phần cuối địa chỉ khi mở thành tích đó trong CMS (ví dụ `ielts-nguyen-chuong`). Bài chung cho cả
  nhóm giải thì bỏ phần `#ket-qua-…`.
- Số Zalo của trung tâm: vào **Cài đặt** → **Quyền riêng tư** → cho phép người lạ tìm bằng số điện
  thoại. Nhờ một người chưa kết bạn thử tìm.
- Tin nhắn tự động ngoài giờ (Zalo OA hoặc Zalo Business, và Messenger): “Linglot đã nhận tin nhắn
  của anh/chị. Thầy cô sẽ trả lời trước 9 giờ sáng mai.” cho tin đến ngoài 8h–22h. Nếu số Zalo là tài
  khoản cá nhân không có tính năng này, dùng Zalo Business hoặc Zalo OA.

## 13. Nội dung còn thiếu (cô Hà)

Gửi các thông tin trong `D:\Linglot\cau-hoi-cho-trung-tam.md` (tệp chỉ có trên máy anh Trí) (tên công ty, mã số thuế, địa chỉ, email,
cách tính học phí, hồ sơ giáo viên, số Zalo chính thức). Tên công ty, mã số thuế, địa chỉ và email là
điều kiện để quảng bá (bước 11). Có thể tự điền trong CMS (`sua-noi-dung.md`) hoặc nhờ
trợ lý AI.

## Để dành, không làm bây giờ

- Các tên miền phụ `.io.vn`, `.xyz`, `.cloud`, `.store`, `.online` để hết hạn tháng 6/2027.

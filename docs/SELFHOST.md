# Sổ tay chạy WhereToGo trên laptop (Supabase tự host)

Sổ tay này hướng dẫn dựng và vận hành phần máy chủ của WhereToGo trên laptop Ubuntu: Supabase (cơ sở dữ liệu, đăng nhập Google, ảnh), Tailscale (đường HTTPS ra Internet) và sao lưu hằng ngày. Kế hoạch gốc: [PLAN-SELFHOST-1.md](PLAN-SELFHOST-1.md).

> **Quy ước:**
> - `<host>` là tên máy công khai dạng `<máy>.<tailnet>.ts.net`, lấy ở mục 4.
> - `<publishable>` là khoá `sb_publishable_…` của bản tự host (nằm trong `~/wheretogo/supabase-project/.env`, biến `SUPABASE_PUBLISHABLE_KEY`).
> - `~/wheretogo` là `/home/ctuav/wheretogo` trên laptop. User Linux là `ctuav` (từ 2026-12-31; trước đó là `vein` trên laptop cũ).
>
> **Bảo mật:** KHÔNG gửi file `.env` cho ai, KHÔNG dán giá trị bí mật (mật khẩu, khoá `sb_secret_…`, JWT secret, Client secret Google, URI có mật khẩu DB) vào chat. Khi cần gửi kết quả cho Claude, chỉ gửi đúng phần ghi trong từng mục.
>
> **Nơi chạy lệnh:** mọi lệnh chạy trên **laptop Ubuntu** (terminal hoặc SSH), trừ khi ghi rõ "trên máy Windows".

---

## 1. Thông tin máy

```bash
lsb_release -ds; uname -r; nproc; free -h; df -h ~; python3 --version; id
```

**Mong đợi:** Ubuntu, Python từ 3.10 trở lên, `id` có `uid=…(ctuav)`. Gửi nguyên kết quả cho Claude.

## 2. Không ngủ, không tắt khi gập máy (P22)

```bash
sudo systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target
sudo mkdir -p /etc/systemd/logind.conf.d
printf '[Login]\nHandleLidSwitch=ignore\nHandleLidSwitchExternalPower=ignore\nHandleLidSwitchDocked=ignore\n' | sudo tee /etc/systemd/logind.conf.d/wheretogo-lid.conf
```

**Mong đợi:** lệnh `mask` in 4 dòng `Created symlink … → /dev/null`; lệnh `tee` in lại 4 dòng của file.

Cấu hình gập máy có hiệu lực sau lần khởi động lại ở mục 11.

**Mạng (P28).** Nên cắm dây mạng (Acer Nitro ANV15-41 có sẵn cổng mạng dây). Nếu dùng Wi-Fi, đặt máy gần điểm phát và tắt tiết kiệm điện Wi-Fi (bật thì trễ và rớt gói lớn, Studio và app tải mãi không xong):

```bash
printf '[connection]\nwifi.powersave = 2\n' | sudo tee /etc/NetworkManager/conf.d/wifi-powersave-off.conf
sudo systemctl restart NetworkManager
```

**Mong đợi:** lệnh `tee` in lại 2 dòng của file; mạng rớt vài giây rồi tự nối lại. Kiểm: `ping -c 10 -s 1400 <địa chỉ router>` mất 0%.

## 3. Cài Docker

1. Làm theo trang chính thức "Install Docker Engine on Ubuntu", cách **apt repository**: https://docs.docker.com/engine/install/ubuntu/
2. Cho user `ctuav` dùng Docker không cần `sudo`:
   ```bash
   sudo usermod -aG docker ctuav
   ```
   Rồi **đăng xuất và đăng nhập lại** (SSH thì thoát ra và vào lại).
3. Kiểm tra:
   ```bash
   docker run --rm hello-world
   docker compose version
   ```
   **Mong đợi:** dòng `Hello from Docker!`; `docker compose version` từ **2.24.4** trở lên (cú pháp `!override` ở mục 5 cần bản này).
4. Cài git:
   ```bash
   sudo apt install -y git
   ```

## 4. Cài Tailscale

1. Cài bằng lệnh một dòng trên trang https://tailscale.com/download/linux:
   ```bash
   curl -fsSL https://tailscale.com/install.sh | sh
   sudo tailscale up
   ```
   `tailscale up` in một đường link: mở link trong trình duyệt và đăng nhập.
2. Ở https://login.tailscale.com/admin/dns bật **MagicDNS** và **HTTPS Certificates**.
3. Lấy `<host>`:
   ```bash
   tailscale status --self
   tailscale dns status
   ```
   `<host>` là tên đầy đủ của laptop dạng `<máy>.<tailnet>.ts.net`. Ghi lại để dùng ở các mục sau.
4. **Trên máy Windows:** cài Tailscale từ https://tailscale.com/download/windows và đăng nhập **cùng tài khoản**. Cần để mở Studio (P10).

## 5. Cài Supabase (P19)

1. Tạo thư mục:
   ```bash
   mkdir -p ~/wheretogo && cd ~/wheretogo
   ```
2. Tải bộ Supabase và ghi lại mã commit vào mục 13 (Nhật ký):
   ```bash
   git clone --depth 1 https://github.com/supabase/supabase
   git -C supabase rev-parse HEAD
   ```
3. Tạo thư mục chạy:
   ```bash
   mkdir supabase-project && cp -rf supabase/docker/* supabase-project && cp supabase/docker/.env.example supabase-project/.env
   ```
4. Tạo khoá (nếu script hỏi có cập nhật `.env` không thì chọn **có**):
   ```bash
   cd supabase-project
   sh utils/generate-keys.sh
   sh utils/add-new-auth-keys.sh --update-env
   ```
5. Sửa `.env` bằng `nano .env` theo bảng dưới. Các giá trị bí mật do script tạo thì **KHÔNG sửa**.

   | Biến | Giá trị |
   |---|---|
   | `SUPABASE_PUBLIC_URL` | `https://<host>` |
   | `API_EXTERNAL_URL` | `https://<host>/auth/v1` |
   | `SITE_URL` | `https://bui-tung-hung.github.io/WhereToGo/` |
   | `ADDITIONAL_REDIRECT_URLS` | `https://bui-tung-hung.github.io/WhereToGo/**,http://localhost:5173/**` |
   | `DISABLE_SIGNUP` | `true` khi cài. Đổi thành `false` khi mở đăng ký (mục 12.1) |
   | `ENABLE_EMAIL_SIGNUP`, `ENABLE_PHONE_SIGNUP`, `ENABLE_ANONYMOUS_USERS` | `false` |
   | `DASHBOARD_USERNAME`, `DASHBOARD_PASSWORD` | Bạn tự đặt, mật khẩu mạnh |
   | `GOOGLE_ENABLED` | `true` (bỏ dấu `#` đầu dòng) |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_SECRET` | Client ID và Client secret Google đang dùng (bỏ dấu `#` đầu dòng) |
   | `COMPOSE_FILE` | `docker-compose.yml:docker-compose.localonly.yml` |

6. Trong `docker-compose.yml`, dịch vụ `auth`: bỏ dấu `#` ở 4 dòng `GOTRUE_EXTERNAL_GOOGLE_ENABLED`, `GOTRUE_EXTERNAL_GOOGLE_CLIENT_ID`, `GOTRUE_EXTERNAL_GOOGLE_SECRET`, `GOTRUE_EXTERNAL_GOOGLE_REDIRECT_URI`. **KHÔNG** bỏ `#` ở dòng `SKIP_NONCE_CHECK`.
7. Chép `docker-compose.localonly.yml` (file của repo, chỉ mở cổng cho chính laptop):
   - **Trên máy Windows**, trong thư mục repo:
     ```powershell
     scp selfhost/docker-compose.localonly.yml ctuav@10.5.10.165:~/wheretogo/supabase-project/
     ```
   - Hoặc mở file trên GitHub (sau khi đã push) rồi tạo lại bằng `nano`.
   - Lần cài đầu (GATE B) code chưa push, nên dùng `scp`.
8. Chạy:
   ```bash
   sh run.sh start
   ```
9. Cất một bản sao `.env` ra ngoài laptop (trình quản lý mật khẩu hoặc USB). Bản sao lưu hằng ngày ở mục 10 **không** chứa file này.

**Kiểm tra** (trong `~/wheretogo/supabase-project`):

| Lệnh | Mong đợi |
|---|---|
| `docker compose ps` | Mọi dịch vụ `running` hoặc `healthy` |
| `ss -tln \| grep -E ':(8000\|5432\|6543) '` | Chỉ thấy `127.0.0.1:…`, không có `0.0.0.0` hay `[::]` |
| `grep -c '^#GOTRUE_JWT_KEYS' docker-compose.yml` | `0` |

Gửi cho Claude kết quả 3 lệnh kiểm tra (không gửi `.env`).

## 6. Mở ra Internet (P9, P10)

```bash
sudo tailscale funnel --bg --set-path=/auth/v1 http://127.0.0.1:8000/auth/v1
sudo tailscale funnel --bg --set-path=/rest/v1 http://127.0.0.1:8000/rest/v1
sudo tailscale funnel --bg --set-path=/storage/v1 http://127.0.0.1:8000/storage/v1
sudo tailscale serve --bg --https=8443 http://127.0.0.1:8000
tailscale funnel status
```

Lần đầu chạy `funnel`, Tailscale có thể in một đường link để bật Funnel cho tailnet: mở link, bật, rồi chạy lại lệnh đó.

**Mong đợi:** `tailscale funnel status` liệt kê 3 đường `/auth/v1`, `/rest/v1`, `/storage/v1` ở cổng 443 (Funnel on) và cổng 8443 (chỉ tailnet).

**Kiểm tra trên máy Windows** (PowerShell, dùng `curl.exe`):

| Lệnh | Mong đợi |
|---|---|
| `curl.exe -s https://<host>/auth/v1/.well-known/jwks.json` | JSON có `"keys"` và `"kty":"EC"` |
| `curl.exe -s https://<host>/auth/v1/settings -H "apikey: <publishable>"` | Có `"google":true`; `"disable_signup"` là `true` khi đang đóng đăng ký, `false` khi đang mở (mục 12.1) |
| `curl.exe -s -o NUL -w "%{http_code}" https://<host>/rest/v1/places` | `401` |
| `curl.exe -s -o NUL -w "%{http_code}" https://<host>/` | `404` (Studio không lộ ra Internet) |
| `curl.exe -s -o NUL -w "%{http_code}" https://<host>:8443/` | `401` (Studio đòi mật khẩu, chỉ trong tailnet) |

Gửi cho Claude kết quả 5 lệnh (khoá `<publishable>` không phải bí mật, nhưng không cần gửi).

**Cách dự phòng:** nếu lệnh 1 ra `404`, Tailscale đã cắt tiền tố đường dẫn khác dự đoán. Khi đó:

```bash
sudo tailscale funnel reset
sudo tailscale funnel --bg --set-path=/auth/v1 http://127.0.0.1:8000
sudo tailscale funnel --bg --set-path=/rest/v1 http://127.0.0.1:8000
sudo tailscale funnel --bg --set-path=/storage/v1 http://127.0.0.1:8000
sudo tailscale serve --bg --https=8443 http://127.0.0.1:8000
```

Rồi kiểm lại cả 5 lệnh. Vẫn sai thì dừng, gửi kết quả cho Claude.

## 7. Google Cloud (P24)

1. https://console.cloud.google.com → **APIs & Services → Credentials** → client **WhereToGo Web** → **Authorized redirect URIs**: **THÊM** `https://<host>/auth/v1/callback`. Giữ nguyên URI của Supabase cloud. Save.
2. **Google Auth Platform → Data Access**: bỏ scope `…/auth/drive.file`. Save.

**Mong đợi:** Save thành công. Nếu Console báo lỗi tên miền thì dừng, gửi ảnh chụp màn hình cho Claude.

## 8. Chuyển dữ liệu từ cloud

Từ bước này tới khi chuyển hẳn (GATE E), **không thêm hay sửa dữ liệu trên app**.

1. Cài Supabase CLI: tải bản `.deb` mới nhất cho `linux_amd64` ở https://github.com/supabase/cli/releases, rồi trong thư mục chứa file:
   ```bash
   sudo apt install ./supabase_*_linux_amd64.deb
   supabase --version
   ```
2. Ở dashboard Supabase cloud → **Connect → Session pooler**: chép URI, thay `[YOUR-PASSWORD]` bằng mật khẩu DB. Ký tự đặc biệt trong mật khẩu phải mã hoá URL (ví dụ `@` thành `%40`).
3. Chạy **PHẦN 0** của `supabase/checks/20261208000100_verify.sql` trong SQL Editor của **cloud**. Lưu kết quả.
4. Tạo thư mục và nhập URI (không hiện ra màn hình, không lưu vào lịch sử lệnh):
   ```bash
   mkdir -m 700 -p ~/wheretogo/migration && cd ~/wheretogo/migration
   read -rsp 'URI: ' OLD_DB_URL; echo
   ```
5. Dump 3 lần:
   ```bash
   supabase db dump --db-url "$OLD_DB_URL" -f roles.sql --role-only
   supabase db dump --db-url "$OLD_DB_URL" -f schema.sql
   supabase db dump --db-url "$OLD_DB_URL" -f data.sql --use-copy --data-only --schema auth,public
   ```
   Nếu CLI báo không có cờ `--db-url`: dừng, gửi kết quả `supabase db dump --help` cho Claude.
   Cảnh báo `--db-url is deprecated` (CLI 3.x) là bình thường, cứ chạy tiếp.
   Dữ liệu chỉ lấy `auth` và `public`: Storage trên cloud rỗng (ảnh cũ ở Drive), và `postgres` trên bản tự host không có quyền ghi vào một số bảng nội bộ của `storage` (lần chạy ngày 2026-12-08 lỗi `permission denied for table buckets_vectors`).
6. Xoá URI khỏi phiên:
   ```bash
   unset OLD_DB_URL
   ```
7. Chép file dump vào container:
   ```bash
   docker cp ~/wheretogo/migration supabase-db:/tmp/
   ```
8. Restore (toàn bộ trong một giao dịch):
   ```bash
   docker exec -it supabase-db psql -h 127.0.0.1 -U postgres -d postgres --single-transaction --variable ON_ERROR_STOP=1 --file /tmp/migration/roles.sql --file /tmp/migration/schema.sql --command 'SET session_replication_role = replica' --file /tmp/migration/data.sql
   ```
   Nếu hỏi mật khẩu thì nhập giá trị `POSTGRES_PASSWORD` trong `.env`.
9. Xoá file dump trong container:
   ```bash
   docker exec supabase-db rm -rf /tmp/migration
   ```
10. Mở Studio **trên máy Windows** ở `https://<host>:8443` (đăng nhập bằng `DASHBOARD_USERNAME`/`DASHBOARD_PASSWORD`) → **SQL Editor**, chạy **PHẦN 0**, so với kết quả cloud ở bước 3.

**Mong đợi:** bước 8 kết thúc không có `ERROR`; PHẦN 0 trên laptop giống hệt trên cloud.

Lỗi ở bước 8: toàn bộ được huỷ (single-transaction), DB laptop không đổi. **KHÔNG sửa tay**; gửi nguyên thông báo lỗi cho Claude.

## 9. Ảnh và môi trường thử trên máy Windows

**Thứ tự** (trong Studio → SQL Editor):

1. Chạy **PHẦN TRƯỚC**. Lưu kết quả vào `~/wheretogo/migration/photo-map.txt` (dán bằng `nano`) và gửi bảng cho Claude. Mong đợi: số dòng bằng `photos` ở PHẦN 0 (9 dòng).
2. Dán toàn bộ `supabase/migrations/20261208000100_photos_to_storage.sql` → **Run**. Chạy đúng **một** lần. Rồi dán toàn bộ `supabase/migrations/20261209000100_fix_place_photos_insert_policy.sql` → **Run** (P30). Rồi dán toàn bộ `supabase/migrations/20261209000200_list_orphan_photo_paths.sql` → **Run** (P33).
   Cài mới: chạy tiếp phần đợt 2a (`docs/PLAN-SELFHOST-2A.md`). Dán toàn bộ `supabase/migrations/20261211000100_shared_catalog_roles.sql` → **Run**, rồi chạy đoạn **đặt chủ** dưới đây (thay `<owner_id>` bằng id tài khoản chính; dòng vai trò trước, dòng chủ sau), rồi dán toàn bộ `supabase/migrations/20261211000200_drop_personal_columns.sql` → **Run** (chỉ khi web 0.4.0 trở lên đã lên). Rồi chạy phần đợt 2b (`docs/PLAN-SELFHOST-2B.md`): dán toàn bộ `supabase/migrations/20261215000100_review_versions_audit.sql` → **Run**, rồi dán toàn bộ `supabase/migrations/20261215000200_place_writes_via_functions.sql` → **Run** (chỉ khi web 0.5.0 trở lên đã lên).

   ```sql
   insert into public.user_roles (user_id, role) values ('<owner_id>', 'admin');
   insert into public.app_owner (user_id) values ('<owner_id>');
   ```
3. Chạy **PHẦN SAU-1**. Mong đợi: `bucket` = `false`, `26214400`, 3 loại ảnh; `policy_anh` = 3; `cot_drive_file_id` = 0; `bang_google_credentials` = `true`; `anh_khong_duong_dan` = 0.

**Ảnh cũ (P29).** 9 ảnh cũ trên Drive chỉ là ảnh thử nên **không chuyển**. Xoá 9 dòng của chúng trên laptop (bản gốc vẫn còn ở DB cloud, file `~/wheretogo/migration/data.sql` và Drive):

```sql
delete from public.photos returning id, storage_path;
```

**Mong đợi:** trả về đúng 9 dòng. Trên laptop không hoàn tác được.

Rồi chạy **PHẦN SAU-2**. Mong đợi: chỉ còn dòng `file_mo_coi` = 0.

**Môi trường thử trên máy Windows (GATE D)** — bạn tự sửa 2 file (Claude không mở các file này):

- `web/.env.local`:
  - `VITE_SUPABASE_URL=https://<host>`
  - `VITE_SUPABASE_PUBLISHABLE_KEY=<publishable>`
  - `VITE_API_BASE_URL=http://localhost:8000`
- `server/.env`, chỉ còn 3 dòng:
  - `SUPABASE_URL=https://<host>`
  - `ALLOWED_ORIGINS=http://localhost:5173`
  - `LOG_LEVEL=INFO`
- Chạy API trong một terminal riêng, trong thư mục `server/`:
  ```powershell
  .venv\Scripts\python -m uvicorn app:app --port 8000
  ```

## 10. Sao lưu (P21)

Làm sau khi code đợt 1 đã push lên GitHub.

1. Tải repo về laptop:
   ```bash
   git clone https://github.com/Bui-Tung-Hung/WhereToGo ~/wheretogo/repo
   ```
2. Cài service và timer:
   ```bash
   sudo cp ~/wheretogo/repo/selfhost/systemd/wheretogo-backup.* /etc/systemd/system/
   ```
3. Chạy thử một lần:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl start wheretogo-backup.service
   ```
4. Xem log:
   ```bash
   journalctl -u wheretogo-backup.service -n 30 --no-pager
   ```
   **Mong đợi:** có dòng `backup_done`, không có `backup_failed`.
5. Xem bản sao lưu:
   ```bash
   sudo ls -la ~/wheretogo/backups/*/
   ```
   **Mong đợi:** một thư mục tên dạng `2026-12-08_103000` chứa `db.dump`, `manifest.json`, thư mục `storage`.
6. Kiểm file dump đọc được:
   ```bash
   sudo sh -c 'docker exec -i supabase-db pg_restore --list < "$(ls -d /home/ctuav/wheretogo/backups/2* | tail -1)/db.dump"' | head -20
   ```
   **Mong đợi:** danh sách đối tượng (bảng, hàm…), không có lỗi.
7. Bật lịch chạy mỗi ngày:
   ```bash
   sudo systemctl enable --now wheretogo-backup.timer
   systemctl list-timers wheretogo-backup.timer
   ```
   **Mong đợi:** cột `NEXT` là 03:00 sắp tới.

Gửi cho Claude: log ở bước 4, kết quả bước 5, 20 dòng ở bước 6.

Cập nhật code sao lưu về sau:

```bash
git -C ~/wheretogo/repo pull
```

## 11. Khởi động lại

1. `sudo reboot`. Sau khi máy khởi động, **KHÔNG đăng nhập**, gập máy lại, đợi 3 phút.
2. Trên iPhone tắt Wi-Fi (dùng 4G), mở app: phải đăng nhập được và thấy dữ liệu, ảnh.
3. Rồi mở máy, đăng nhập laptop và kiểm:
   ```bash
   cd ~/wheretogo/supabase-project && docker compose ps
   tailscale funnel status
   ```
   **Mong đợi:** mọi dịch vụ `running`/`healthy`; Funnel vẫn còn 3 đường như mục 6.

Gửi cho Claude kết quả 2 lệnh và kết quả thử trên iPhone.

## 12. Vận hành hằng ngày

Các lệnh chạy trong `~/wheretogo/supabase-project`:

| Việc | Lệnh |
|---|---|
| Xem trạng thái | `sh run.sh status` |
| Xem log | `sh run.sh logs` |
| Dừng hẳn | `sh run.sh stop` |
| Chạy lại sau khi dừng hẳn | `sh run.sh start` |

- Tắt máy bình thường thì **KHÔNG** cần lệnh gì: bật máy là Supabase và Tailscale tự chạy.
- Khi laptop tắt, app trên iPhone vẫn mở được dữ liệu đã lưu tạm (tối đa 7 ngày), nhưng không tải được dữ liệu mới và ảnh chưa từng xem, không lưu được gì. App ghi "Máy chủ đang nghỉ. Chỉ xem được quán đã lưu trên máy này." Laptop chạy lại thì dòng này tự mất trong khoảng 30 giây, chậm nhất khoảng 1 phút rưỡi, và app tự tải lại dữ liệu.
- Bản sao lưu nằm ở `~/wheretogo/backups` (chủ sở hữu là root, xem bằng `sudo ls -la ~/wheretogo/backups`). Giữ 14 bản mới nhất.
- Xem lịch sao lưu: `systemctl list-timers wheretogo-backup.timer`. Xem kết quả lần chạy gần nhất: `journalctl -u wheretogo-backup.service -n 30 --no-pager`.
- Mỗi lần mở app (đã đăng nhập), app tự xoá file ảnh mồ côi của chính bạn: file trên Storage không có dòng `photos`, tạo trước đó hơn 1 giờ. File kiểu này thường do iPhone không nhận được câu trả lời lúc tải ảnh lên (P33).
- Duyệt quán và đề xuất, khôi phục quán đã xoá, đổi vai trò, chặn tài khoản, xem nhật ký: làm trong app (Cài đặt → nhóm "Quản lý"), không cần Studio. Khôi phục bản cũ của một quán: làm ở trang chi tiết quán đó. Studio chỉ còn cho việc xoá hẳn và xoá tài khoản (mục 12.3).

### 12.1 Mở / đóng đăng ký

Mở thì người lạ có tài khoản Google đăng nhập được ngay, vai trò "Người dùng". Đóng thì chỉ tài khoản đã có đăng nhập được; các tài khoản đó không bị ảnh hưởng.

1. `nano .env`, sửa đúng một dòng: `DISABLE_SIGNUP=false` để mở, `DISABLE_SIGNUP=true` để đóng.
2. Tạo lại dịch vụ đăng nhập (người đang dùng không bị đăng xuất):
   ```bash
   sh run.sh recreate auth
   ```
3. Kiểm bằng lệnh `settings` ở bảng kiểm mục 6: `"disable_signup"` là `false` khi mở, `true` khi đóng.

`ENABLE_EMAIL_SIGNUP`, `ENABLE_PHONE_SIGNUP`, `ENABLE_ANONYMOUS_USERS` luôn để `false`.

### 12.2 Khi có người dùng phá

- **Chặn:** app → Cài đặt → Người dùng → bấm tên người đó → "Chặn tài khoản". Người đó mất quyền thêm quán, sửa, gửi đề xuất, tải ảnh ngay; bị đăng xuất trong tối đa 1 giờ. Quản lý và quản trị viên phải hạ vai trò trước rồi mới chặn được.
- Quán và đề xuất đang chờ của người đó vẫn ở hàng chờ: từ chối từng mục trong "Hàng chờ duyệt".
- Nhiều tài khoản cùng phá: đóng đăng ký (mục 12.1).

Giới hạn có sẵn trong database (chỉ áp cho vai trò "Người dùng", trừ hai dòng cuối):

| Giới hạn | Số | Nằm ở hàm |
|---|---|---|
| Quán mới mỗi 24 giờ | 20 | `enforce_contribution_limits` |
| Đề xuất mỗi 24 giờ | 30 | `enforce_contribution_limits` |
| Lần sửa quán của mình mỗi 24 giờ | 100 | `enforce_contribution_limits` |
| File ảnh đang lưu mỗi người | 300 | `photo_quota_available` |
| Cả kho ảnh (mọi người) | 5 GB | `photo_quota_available` |
| Mỗi file ảnh (mọi người) | 10 MB | Cấu hình bucket `place-photos` |

Đổi số nào thì viết migration mới định nghĩa lại hàm đó. Trước khi tăng kho ảnh, xem ổ đĩa còn trống (`df -h ~`): mỗi 1 GB ảnh chiếm khoảng 15 GB vì có 14 bản sao lưu.

### 12.3 Yêu cầu xoá tài khoản

**KHÔNG** dùng nút xoá người dùng của Studio: nút đó xoá luôn mọi quán đã duyệt của người ấy, và đánh giá của người khác về các quán đó.

1. Người dùng gửi "Mã tài khoản" (8 ký tự, trong Cài đặt).
2. Studio → SQL Editor: chạy `supabase/ops/erase_account/1_xem_truoc.sql` (sửa một chỗ: mã hoặc email). Phải ra đúng 1 dòng.
3. Gửi email xác nhận tới địa chỉ trong kết quả đó, chờ người ấy trả lời từ chính địa chỉ này. Mã tài khoản không chứng minh được ai là chủ tài khoản.
4. Chạy `supabase/ops/erase_account/2_xoa.sql` (sửa một chỗ: id đầy đủ từ bước 2). **Không hoàn tác được.**
5. Studio → Storage → `place-photos`: xoá các file mà bước 4 liệt kê.

Quán đã duyệt được giữ lại, người tạo ghi là "Người dùng đã xoá". Dữ liệu cũ còn trong các bản sao lưu tối đa 14 ngày. Người đó đăng nhập lại thì thành tài khoản mới, trống.

### 12.4 Sau khi khôi phục từ bản sao lưu

Khôi phục có thể tạo lại bảng với quyền mặc định của Supabase, rộng hơn mức app cần. Vì vậy chạy lại **PHẦN SAU** của `supabase/checks/20261223000100_verify.sql` và đối chiếu các mục về quyền, hàm, policy (số dòng dữ liệu thì có thể khác). Sai mục quyền thì chạy lại phần **H** của `supabase/migrations/20261223000100_open_registration.sql`, rồi chạy lại PHẦN SAU.

## 13. Nhật ký cài đặt

KHÔNG ghi bí mật vào bảng này.

| Ngày | Việc | Commit Supabase | `docker compose version` | `tailscale version` | Ghi chú |
|---|---|---|---|---|---|
| 2026-12-08 | Cài Supabase tự host, mở Funnel (mục 1–7, GATE B) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.4 | Ubuntu 22.04.5, Docker 29.10.1, Postgres 17.6.1.136; `<host>` = `wheretogo.tail9c1e44.ts.net` |
| 2026-12-09 | Chuyển dữ liệu, migration ảnh + P30, chuyển hẳn web/API (mục 8–9, GATE C–E) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.4 | 9 ảnh cũ là ảnh thử, không chuyển (P29); Wi-Fi laptop yếu, user chấp nhận (P28, P32) |
| 2026-12-09 | Sao lưu, khởi động lại, xoá secret cũ (mục 10–11, GATE F) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.4 | Bản sao lưu đầu `2026-12-09_123502`; timer 03:00 mỗi ngày; khởi động lại không đăng nhập vẫn phục vụ iPhone |
| 2026-12-09 | Thêm hàm dọn file ảnh mồ côi (P33) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.4 | Migration `20261209000200`; lần mở app 22:47 giờ VN đã xoá file thử, bucket còn 0 object |
| 2026-12-14 | Đợt 2a: danh mục chung, vai trò, dữ liệu riêng từng người (`docs/PLAN-SELFHOST-2A.md`) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.4 | Migration `20261211000100` chạy 11/12 (Studio báo lỗi `category_map` sau commit, dữ liệu đúng); migration `20261211000200` chạy 14/12 sau khi iPhone lên web 0.4.0; chủ là admin |
| 2026-12-19 | Đợt 2b: duyệt quán, phiên bản, nhật ký; mọi lần ghi quán qua hàm (`docs/PLAN-SELFHOST-2B.md`) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.4 | Sao lưu trước `2026-12-15_144616`; migration `20261215000100` chạy 16/12; migration `20261215000200` chạy 19/12 sau khi iPhone lên web 0.5.0; P1, P2 thử đã xoá mềm |
| 2026-12-22 | Đợt 2c: giao diện quản lý và đề xuất (`docs/PLAN-SELFHOST-2C.md`) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.4 | Sao lưu trước `2026-12-22_231150`; migration `20261221000100` (2 hàm đọc) chạy 22/12, trước khi web lên 0.6.0; P1 thử khôi phục rồi xoá mềm lại |
| 2026-12-23 | Đợt 2d: mở đăng ký cho người lạ; giới hạn, chặn, xoá tài khoản (`docs/PLAN-SELFHOST-2D.md`) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.4 | Sao lưu trước `2026-12-23_090036`; migration `20261223000100` chạy trước khi web lên 0.7.0; `DISABLE_SIGNUP=false` từ 09:23; đã chạy thử việc xoá tài khoản với một tài khoản thử |
| 2026-12-24 | Đợt 2e: vá 4 chỗ hở sau khi mở đăng ký (`docs/PLAN-SELFHOST-2E.md`) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.4 | Laptop mất Wi-Fi từ 12:23 ngày 23/12, khởi động lại khoảng 08:03 ngày 24/12; sao lưu trước `2026-12-24_082551`; migration `20261223000200` chạy trước khi web lên 0.7.1 |
| 2026-12-26 | Bộ lọc 6 tầng cho quán (`docs/PLAN-Y8.md`) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.4 | Sao lưu trước `2026-12-26_222438`; migration `20261226000100` chạy trước khi web lên 0.13.0; bấm Run lần hai báo `column "facet" already exists`, không đổi gì |
| 2026-12-31 | Chuyển máy chủ sang laptop mới Acer Nitro ANV15-41, user `ctuav` (`docs/PLAN-MIGRATE-LAPTOP.md`) | `f88693deb5b14792d36854164d8b7c254e727f44` | v5.8.1 | 1.106.6 | Chép nguyên `supabase-project` + volume `db-config` lúc Supabase dừng, giữ `.env` và tên `wheretogo`; số đếm khớp; sao lưu đầu `2026-12-31_102933`; laptop cũ đã xoá đồ dự án và gỡ khỏi tailnet |

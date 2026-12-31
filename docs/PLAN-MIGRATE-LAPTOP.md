# Kế hoạch chuyển máy chủ sang laptop mới (2026-12-31)

Laptop máy chủ cũ (`vein`, Asus Zenbook 14) phải trả trong ngày 2026-12-31. Chuyển toàn bộ máy chủ (Supabase tự host, ảnh, Tailscale Funnel, sao lưu) sang laptop mới (`ctuav`, Acer Nitro ANV15-41), giữ nguyên địa chỉ `wheretogo.tail9c1e44.ts.net`, rồi xoá dữ liệu dự án trên laptop cũ.

Không đổi database, không đổi web, không đổi API. Không cần đổi GitHub Variables, Vercel, Google Cloud.

---

## 1. Hiện trạng (đọc ngày 2026-12-30 và 2026-12-31)

| | Laptop cũ | Laptop mới |
|---|---|---|
| Đăng nhập | `vein`, VPN `10.10.0.42`, Tailscale `100.126.22.57` | `ctuav`, LAN `10.5.10.165` (alias `nitro` trong `~/.ssh/config` của máy Windows), VPN `10.10.0.53` (alias `nitro-vpn`) |
| Hệ điều hành | Ubuntu 22.04.5, 16 nhân, 30 GB RAM | Ubuntu 22.04.5, kernel 6.8.0-163, 12 nhân, 30 GB RAM, ổ 477 GB còn 426 GB |
| Phần mềm | Docker 29.10.1 + Compose v5.8.1, Tailscale 1.106.4, Supabase commit `f88693de…`, ảnh `supabase/postgres:17.6.1.136` | Chỉ có `curl`, Python 3.10.12. Chưa có Docker, git, Tailscale |
| sudo | Cần mật khẩu | Cần mật khẩu |
| Mạng | Wi-Fi, đã tắt tiết kiệm điện | Wi-Fi `CTGROUP-F5` (sóng 63 %, profile dùng cho mọi người dùng, mật khẩu lưu hệ thống nên nối được trước khi đăng nhập), tiết kiệm điện ĐANG BẬT, card MediaTek MT7921; có cổng dây RTL8111 (không dùng) |
| Cổng đang mở | 127.0.0.1:8000/5432/6543 (Supabase) | Không có 8000/5432/6543 |

Laptop cũ, thư mục `~/wheretogo`: `supabase-project/` (`.env`, `.env.old`, `docker-compose.yml`, `docker-compose.yml.old`, `docker-compose.localonly.yml`, `volumes/db/data`, `volumes/storage`, …), `backups/` (14 bản, của root), `migration/` (dump database cloud cũ), `repo/` (dừng ở `28cab09`), `supabase/` (bộ cài), `supabase_3.5.0_linux_amd64.deb`. Volume Docker có tên: `supabase_db-config` (gắn vào `/etc/postgresql-custom` của container db, chứa khoá pgsodium), `supabase_deno-cache` (tạo lại được). Ngoài `~/wheretogo`: `/etc/systemd/system/wheretogo-backup.{service,timer}`, `/etc/systemd/logind.conf.d/wheretogo-lid.conf`, `/etc/NetworkManager/conf.d/wifi-powersave-off.conf`, 4 target ngủ bị `mask`, Tailscale Funnel 3 đường + Serve 8443.

Dữ liệu: bản sao lưu `2026-12-31_030003` có `db.dump` 609 160 byte, 10 file ảnh 1 924 090 byte.

**Vướng:** từ 2026-12-31, máy Windows KHÔNG SSH được vào laptop cũ nữa (`Permission denied (publickey,password)` ở cả `10.10.0.42` lẫn `100.126.22.57`). Vì vậy mọi lệnh trên laptop cũ do user chạy ở terminal của laptop cũ và dán kết quả cho Claude.

## 2. Quyết định (đã chốt ở INNOVATE, cụ thể hoá)

- **M1 (A1).** Chép nguyên `~/wheretogo/supabase-project` bằng `sudo tar --numeric-owner -p` khi Supabase cũ ĐÃ DỪNG. Bỏ `.env.old` và `docker-compose.yml.old`. Chép thêm nội dung volume `supabase_db-config`. Không chép `supabase_deno-cache`.
- **M2 (B1).** Giữ tên `wheretogo`. Laptop mới vào tailnet với tên tạm `nitro`. Lúc chuyển hẳn: tắt Funnel/Serve của laptop cũ, đổi tên laptop cũ thành `wheretogo-cu` trong trang quản lý Tailscale, rồi đổi tên laptop mới thành `wheretogo` cũng trong trang đó. Laptop cũ còn trong tailnet tới bước xoá (để quay lui được).
- **M3 (C1).** Giữ nguyên `.env` cũ. Phiên đăng nhập trên iPhone còn hiệu lực, web và API không đổi.
- **M4 (D1).** Laptop cũ `scp` thẳng sang `ctuav@nitro` qua Tailscale, user gõ mật khẩu `ctuav`. File tạm nằm ở `~` hai máy, xoá sau khi giải nén.
- **M5 (E1).** Hai lần chép: **lần thử** (dừng laptop cũ khoảng 3 phút rồi chạy lại) để dựng và kiểm laptop mới; **lần cuối** (dừng hẳn laptop cũ) ngay trước khi đổi tên. App ngừng khoảng 20 phút ở lần cuối.
- **M6 (F1).** Sửa 3 đường dẫn `/home/vein` → `/home/ctuav` trong `selfhost/systemd/wheretogo-backup.service` và các chỗ ghi riêng laptop cũ trong `docs/SELFHOST.md` (mục 4 bên dưới). Repo trên laptop mới clone từ `main` mới nhất SAU khi user push.
- **M7.** `docs/PLAN-Y7.md` đang stage sẵn (Kết quả Y7) được user commit RIÊNG trước, để commit của kế hoạch này chỉ có file của nó.
- **M8 (G).** Laptop mới dùng Wi-Fi: tắt tiết kiệm điện, không ngủ, gập máy không tắt (giống SELFHOST mục 2). Không chép 14 bản sao lưu cũ; sao lưu trên laptop mới bắt đầu từ lần chạy thử ở bước 20.
- **M9 (H1).** Trên laptop cũ chỉ xoá đồ của dự án: container, ảnh và volume Docker của Supabase, `~/wheretogo`, file tạm, 3 file cấu hình hệ thống, gỡ `mask` 4 target ngủ, gỡ gói `supabase` (CLI), khoá SSH `~/.ssh/id_ed25519*`, lịch sử lệnh, Funnel/Serve, đăng xuất Tailscale và xoá máy khỏi trang quản lý. Giữ Docker Engine và Tailscale đã cài. Bên Windows của laptop cũ không đụng.
- **M10.** Quay lui (chỉ dùng nếu GATE 3 không đạt): mục 6.
- **M11.** Claude chỉ chạy lệnh không cần sudo trên laptop mới qua SSH (`ssh nitro`), không đọc `.env`. Lệnh có `sudo` do user chạy ở terminal laptop mới.

## 3. Câu đếm dùng chung (Q)

Chạy trong thư mục bất kỳ, trên laptop có Supabase đang chạy:

```bash
docker exec supabase-db psql -U postgres -d postgres -At -F ' ' -c "select 'users', count(*) from auth.users union all select 'places', count(*) from public.places union all select 'photos', count(*) from public.photos union all select 'objects', count(*) from storage.objects union all select 'versions', count(*) from public.place_versions union all select 'proposals', count(*) from public.place_proposals union all select 'audit', count(*) from public.audit_log union all select 'swipes', count(*) from public.swipe_events union all select 'roles', count(*) from public.user_roles"; docker exec supabase-storage find /var/lib/storage -type f | wc -l
```

Kết quả 10 dòng (9 dòng đếm + số file ảnh).

## 4. File trong repo thay đổi

| File | Thay đổi |
|---|---|
| `selfhost/systemd/wheretogo-backup.service` | Dòng 8 và 9: cả 3 chỗ `/home/vein/` → `/home/ctuav/` |
| `docs/SELFHOST.md` dòng 8 | `` `~/wheretogo` là `/home/vein/wheretogo` trên laptop. User Linux là `vein`. `` → `` `~/wheretogo` là `/home/ctuav/wheretogo` trên laptop. User Linux là `ctuav` (từ 2026-12-31; trước đó là `vein` trên laptop cũ). `` |
| `docs/SELFHOST.md` dòng 22 | `uid=…(vein)` → `uid=…(ctuav)` |
| `docs/SELFHOST.md` dòng 36 | `(Zenbook 14 cần bộ chuyển USB-C sang Ethernet)` → `(Acer Nitro ANV15-41 có sẵn cổng mạng dây)` |
| `docs/SELFHOST.md` dòng 48 và 50 | `vein` → `ctuav` (2 chỗ) |
| `docs/SELFHOST.md` dòng 121 | `vein@10.10.0.42` → `ctuav@10.5.10.165` |
| `docs/SELFHOST.md` dòng 302 | `/home/vein/` → `/home/ctuav/` |
| `docs/SELFHOST.md` mục 13 | Thêm 1 dòng cuối bảng (bước 27): `\| 2026-12-31 \| Chuyển máy chủ sang laptop mới Acer Nitro ANV15-41, user ctuav (docs/PLAN-MIGRATE-LAPTOP.md) \| f88693de… \| <Compose> \| <Tailscale> \| <ghi chú> \|`, điền phiên bản thật đọc ở bước 9 và kết quả GATE |
| `docs/PLAN-MIGRATE-LAPTOP.md` | File này; bước 27 thêm mục "Kết quả" |

Các dòng nhật ký cũ trong mục 13 giữ nguyên (lịch sử của laptop cũ).

## 5. Các bước

Ký hiệu: **[USER-CŨ]** user chạy ở terminal laptop cũ; **[USER-MỚI]** user chạy ở terminal laptop mới; **[USER]** việc khác của user; **[CLAUDE]** Claude làm.

### Chặng 0. Repo

1. **[USER]** Trên máy Windows: `git commit -m "docs: ghi kết quả Y7"` (chỉ `docs/PLAN-Y7.md` đang stage), KHÔNG `git add .`.
2. **[CLAUDE]** Sửa các file ở mục 4 (trừ dòng nhật ký mục 13), `git add selfhost/systemd/wheretogo-backup.service docs/SELFHOST.md docs/PLAN-MIGRATE-LAPTOP.md`, kiểm `git diff --cached --stat` đúng 3 file, không có CR.
3. **[USER]** `git commit -m "chore(selfhost): chuyển máy chủ sang laptop mới"` rồi `git push`. Claude đọc CI qua API công khai GitHub (không chặn bước sau).

### Chặng 1. Dựng laptop mới

4. **[USER-MỚI]** Cài Docker theo cách apt repository (trang https://docs.docker.com/engine/install/ubuntu/) và git:
   ```bash
   sudo apt-get update
   sudo apt-get install -y ca-certificates curl git
   sudo install -m 0755 -d /etc/apt/keyrings
   sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
   sudo chmod a+r /etc/apt/keyrings/docker.asc
   echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
   sudo apt-get update
   sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
   sudo usermod -aG docker ctuav
   ```
5. **[USER-MỚI]** Cài Tailscale và vào tailnet với tên tạm `nitro` (đăng nhập cùng tài khoản Tailscale của laptop cũ):
   ```bash
   curl -fsSL https://tailscale.com/install.sh | sh
   sudo tailscale up --hostname=nitro
   ```
6. **[USER-MỚI]** Không ngủ, gập máy không tắt, tắt tiết kiệm điện Wi-Fi:
   ```bash
   sudo systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target
   sudo mkdir -p /etc/systemd/logind.conf.d
   printf '[Login]\nHandleLidSwitch=ignore\nHandleLidSwitchExternalPower=ignore\nHandleLidSwitchDocked=ignore\n' | sudo tee /etc/systemd/logind.conf.d/wheretogo-lid.conf
   printf '[connection]\nwifi.powersave = 2\n' | sudo tee /etc/NetworkManager/conf.d/wifi-powersave-off.conf
   sudo systemctl restart NetworkManager
   ```
   (Mất SSH vài giây khi NetworkManager khởi động lại là bình thường.)
7. **[USER-MỚI]** Đăng xuất khỏi phiên terminal/SSH đang mở rồi vào lại (để nhóm `docker` có hiệu lực). Claude cũng mở phiên SSH mới.
8. **[USER-MỚI]** Clone repo (sau bước 3):
   ```bash
   mkdir -p ~/wheretogo && git clone https://github.com/Bui-Tung-Hung/WhereToGo ~/wheretogo/repo
   ```
9. **[CLAUDE]** Kiểm qua `ssh nitro`: `docker run --rm hello-world` có `Hello from Docker!`; `docker compose version` ≥ 2.24.4; `tailscale version`; `tailscale status --self` có tên `nitro`; `systemctl is-enabled docker` = `enabled`; `cat /etc/NetworkManager/conf.d/wifi-powersave-off.conf`; `systemctl is-enabled sleep.target` = `masked`; `git -C ~/wheretogo/repo log -1 --oneline` = commit ở bước 3; `grep -c /home/ctuav ~/wheretogo/repo/selfhost/systemd/wheretogo-backup.service` = `2`. Ghi phiên bản Compose và Tailscale để điền nhật ký.

**GATE 1:** đủ các mục bước 9.

### Chặng 2. Chép thử (laptop cũ vẫn phục vụ app)

10. **[USER-CŨ]** Đếm, dừng, đóng gói, chạy lại, gửi:
    ```bash
    cd ~/wheretogo/supabase-project
    <câu Q ở mục 3>
    sh run.sh stop
    sudo tar --numeric-owner -cpzf ~/wtg-move.tgz -C ~/wheretogo --exclude=supabase-project/.env.old --exclude=supabase-project/docker-compose.yml.old supabase-project
    sudo tar --numeric-owner -cpzf ~/wtg-dbconfig.tgz -C /var/lib/docker/volumes/supabase_db-config/_data .
    sudo chown vein:vein ~/wtg-move.tgz ~/wtg-dbconfig.tgz
    sh run.sh start
    sha256sum ~/wtg-move.tgz ~/wtg-dbconfig.tgz; ls -la ~/wtg-*.tgz
    scp ~/wtg-move.tgz ~/wtg-dbconfig.tgz ctuav@nitro:~/
    ```
    Gửi cho Claude: 10 dòng của câu Q, 2 dòng `sha256sum`, 2 dòng `ls`. KHÔNG gửi nội dung file.
    **Mong đợi:** `sh run.sh start` kết thúc không lỗi (các dịch vụ healthy); `scp` hỏi mật khẩu `ctuav` rồi chép xong 2 file.
11. **[CLAUDE]** Qua `ssh nitro`: `sha256sum ~/wtg-move.tgz ~/wtg-dbconfig.tgz` khớp bước 10.
12. **[USER-MỚI]** Giải nén, tạo container (chưa chạy), nạp volume `db-config`, chạy:
    ```bash
    sudo tar --numeric-owner -xpzf ~/wtg-move.tgz -C ~/wheretogo
    cd ~/wheretogo/supabase-project
    docker compose up --no-start
    sudo tar --numeric-owner -xpzf ~/wtg-dbconfig.tgz -C /var/lib/docker/volumes/supabase_db-config/_data
    sh run.sh start
    ```
    `docker compose up --no-start` tải khoảng 11 GB ảnh Docker qua Wi-Fi, mất 5–20 phút.
13. **[CLAUDE]** Qua `ssh nitro`, trong `~/wheretogo/supabase-project`:
    - `docker compose ps`: mọi dịch vụ `running`/`healthy`.
    - `docker inspect supabase-db --format '{{.Config.Image}}'` = `supabase/postgres:17.6.1.136`.
    - `ss -tln | grep -E ':(8000|5432|6543) '`: chỉ `127.0.0.1:…`.
    - Câu Q: 10 dòng giống hệt bước 10.
    - `curl -s http://127.0.0.1:8000/auth/v1/.well-known/jwks.json` giống hệt `curl.exe -s https://wheretogo.tail9c1e44.ts.net/auth/v1/.well-known/jwks.json` chạy trên máy Windows (đang do laptop cũ phục vụ).
    - `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/rest/v1/places` = `401`.
14. **[USER-MỚI]** Dừng lại để chờ lần cuối: `cd ~/wheretogo/supabase-project && sh run.sh stop`.

**GATE 2:** đủ các mục bước 11, 13 và bước 14 đã chạy.

### Chặng 3. Chuyển hẳn (app ngừng khoảng 20 phút)

15. **[USER-CŨ]** Đếm, dừng hẳn, tắt Funnel, đóng gói lại, gửi:
    ```bash
    cd ~/wheretogo/supabase-project
    <câu Q ở mục 3>
    sh run.sh stop
    sudo tailscale serve reset
    tailscale funnel status
    sudo rm -f ~/wtg-move.tgz ~/wtg-dbconfig.tgz
    sudo tar --numeric-owner -cpzf ~/wtg-move.tgz -C ~/wheretogo --exclude=supabase-project/.env.old --exclude=supabase-project/docker-compose.yml.old supabase-project
    sudo tar --numeric-owner -cpzf ~/wtg-dbconfig.tgz -C /var/lib/docker/volumes/supabase_db-config/_data .
    sudo chown vein:vein ~/wtg-move.tgz ~/wtg-dbconfig.tgz
    sha256sum ~/wtg-move.tgz ~/wtg-dbconfig.tgz
    scp ~/wtg-move.tgz ~/wtg-dbconfig.tgz ctuav@nitro:~/
    ```
    Gửi: 10 dòng câu Q, kết quả `tailscale funnel status` (mong đợi: `No serve config`), 2 dòng `sha256sum`.
16. **[USER-MỚI]** Thay bản thử bằng bản cuối:
    ```bash
    cd ~ && sudo rm -rf ~/wheretogo/supabase-project
    sudo tar --numeric-owner -xpzf ~/wtg-move.tgz -C ~/wheretogo
    sudo sh -c 'rm -rf /var/lib/docker/volumes/supabase_db-config/_data/* /var/lib/docker/volumes/supabase_db-config/_data/.[!.]*'
    sudo tar --numeric-owner -xpzf ~/wtg-dbconfig.tgz -C /var/lib/docker/volumes/supabase_db-config/_data
    cd ~/wheretogo/supabase-project && sh run.sh start
    ```
17. **[USER]** Trang https://login.tailscale.com/admin/machines:
    1. Máy `wheretogo` (laptop cũ) → `…` → **Edit machine name** → tắt "Auto-generate from OS hostname" nếu có → đặt `wheretogo-cu` → Update.
    2. Máy `nitro` (laptop mới) → `…` → **Edit machine name** → tắt "Auto-generate from OS hostname" nếu có → đặt `wheretogo` → Update.
18. **[USER-MỚI]** Mở Funnel và Serve (giống SELFHOST mục 6):
    ```bash
    sudo tailscale funnel --bg --set-path=/auth/v1 http://127.0.0.1:8000/auth/v1
    sudo tailscale funnel --bg --set-path=/rest/v1 http://127.0.0.1:8000/rest/v1
    sudo tailscale funnel --bg --set-path=/storage/v1 http://127.0.0.1:8000/storage/v1
    sudo tailscale serve --bg --https=8443 http://127.0.0.1:8000
    tailscale funnel status
    ```
    **Mong đợi:** `https://wheretogo.tail9c1e44.ts.net (Funnel on)` với 3 đường và `:8443 (tailnet only)`, giống laptop cũ. Nếu tên vẫn khác `wheretogo.tail9c1e44.ts.net`: dừng, gửi kết quả cho Claude.
19. **[CLAUDE]** Qua `ssh nitro`: câu Q = 10 dòng của bước 15; `docker compose ps` healthy. Trên máy Windows: 5 lệnh kiểm của SELFHOST mục 6 (jwks có `"kty":"EC"` và giống bước 13; `settings` có `"google":true` và `"disable_signup":false`; `/rest/v1/places` = `401`; `/` = `404`; `:8443/` = `401`). Lần gọi đầu có thể chậm vài giây vì chứng chỉ HTTPS mới được cấp.

**GATE 3 (iPhone):** [USER] tắt Wi-Fi iPhone (dùng 4G), đóng hẳn app rồi mở:
1. Không bị đưa về trang Đăng nhập, không có dòng "Máy chủ đang nghỉ".
2. Mở một quán có ảnh: ảnh hiện.
3. Bấm Yêu thích một quán rồi bấm lại để bỏ: cả hai lần không báo lỗi.
Không đạt mục nào → mục 6 (quay lui).

### Chặng 4. Sao lưu và khởi động lại trên laptop mới

20. **[USER-MỚI]** Cài và chạy thử sao lưu (giống SELFHOST mục 10):
    ```bash
    sudo cp ~/wheretogo/repo/selfhost/systemd/wheretogo-backup.* /etc/systemd/system/
    sudo systemctl daemon-reload
    sudo systemctl start wheretogo-backup.service
    journalctl -u wheretogo-backup.service -n 30 --no-pager
    sudo ls -la ~/wheretogo/backups/*/
    sudo systemctl enable --now wheretogo-backup.timer
    systemctl list-timers wheretogo-backup.timer
    ```
    Gửi kết quả cho Claude. **Mong đợi:** có `backup_done`, không có `backup_failed`; một thư mục có `db.dump`, `manifest.json`, `storage`; `NEXT` là 03:00 sắp tới.
21. **[CLAUDE]** Qua `ssh nitro`: `cat ~/wheretogo/backups/*/manifest.json` có `storage_files` = số file ảnh ở bước 15 và `db_dump_bytes` > 0 (nếu không đọc được vì quyền root thì dùng kết quả user gửi ở bước 20).
22. **[USER-MỚI]** Khởi động lại (giống SELFHOST mục 11): `sudo reboot`, KHÔNG đăng nhập, gập máy, đợi 3 phút; iPhone (4G) mở app thấy dữ liệu và ảnh.
23. **[CLAUDE]** Qua `ssh nitro`: `docker compose ps` healthy; `tailscale funnel status` như bước 18; `nmcli -t -f DEVICE,STATE dev` có `wlp3s0:connected`.

**GATE 4:** bước 20–23 đạt.

### Chặng 5. Xoá laptop cũ (chỉ sau GATE 4)

24. **[USER-CŨ]**
    ```bash
    cd ~
    docker compose -f ~/wheretogo/supabase-project/docker-compose.yml down 2>/dev/null
    docker rm -f $(docker ps -aq) 2>/dev/null
    docker volume rm supabase_db-config supabase_deno-cache
    docker image prune -a -f
    sudo systemctl disable --now wheretogo-backup.timer
    sudo rm -f /etc/systemd/system/wheretogo-backup.service /etc/systemd/system/wheretogo-backup.timer
    sudo systemctl daemon-reload
    sudo rm -f /etc/systemd/logind.conf.d/wheretogo-lid.conf /etc/NetworkManager/conf.d/wifi-powersave-off.conf
    sudo systemctl unmask sleep.target suspend.target hibernate.target hybrid-sleep.target
    sudo apt-get remove -y supabase
    sudo rm -rf ~/wheretogo ~/wtg-move.tgz ~/wtg-dbconfig.tgz
    rm -f ~/.ssh/id_ed25519 ~/.ssh/id_ed25519.pub
    sed -i '/laptop@Veinnn/d' ~/.ssh/authorized_keys
    sudo tailscale serve reset
    sudo tailscale logout
    history -c && rm -f ~/.bash_history
    ```
25. **[USER-CŨ]** Kiểm và gửi:
    ```bash
    ls -la ~ | grep -E 'wheretogo|wtg-'; docker ps -a; docker images; docker volume ls; ls /etc/systemd/system | grep wheretogo; systemctl is-enabled sleep.target; tailscale status
    ```
    **Mong đợi:** không có dòng `wheretogo`/`wtg-`; `docker ps -a`, `docker images`, `docker volume ls` chỉ còn dòng tiêu đề; `sleep.target` không còn `masked` (`static`); `tailscale status` báo đã đăng xuất (`Logged out`).
26. **[USER]** https://login.tailscale.com/admin/machines: máy `wheretogo-cu` → `…` → **Remove** (nếu còn).
    **[USER]** Đến bước này máy Windows hết cần vào laptop cũ; Claude chạy `ssh-keygen -R 10.10.0.42` và `ssh-keygen -R 100.126.22.57` trên máy Windows.
    **[USER-MỚI]** `rm -f ~/wtg-move.tgz ~/wtg-dbconfig.tgz`.

**GATE 5:** bước 25 đúng mong đợi, máy `wheretogo-cu` không còn trong trang quản lý.

### Chặng 6. Ghi kết quả

27. **[CLAUDE]** Thêm mục "Kết quả" vào file này và dòng nhật ký vào `docs/SELFHOST.md` mục 13, `git add` đúng 2 file; cập nhật ghi nhớ (bỏ địa chỉ laptop cũ, ghi `ctuav@10.5.10.165`). **[USER]** commit + push.

## 6. Quay lui (chỉ khi GATE 3 không đạt)

1. **[USER-MỚI]** `sudo tailscale serve reset`; `cd ~/wheretogo/supabase-project && sh run.sh stop`.
2. **[USER]** Trang quản lý Tailscale: đổi `wheretogo` (laptop mới) → `nitro`, rồi `wheretogo-cu` (laptop cũ) → `wheretogo`.
3. **[USER-CŨ]** `cd ~/wheretogo/supabase-project && sh run.sh start`, rồi chạy lại 4 lệnh Funnel/Serve của bước 18.
4. **[CLAUDE]** 5 lệnh kiểm SELFHOST mục 6 trên máy Windows; báo user và quay về PLAN.

Dữ liệu ghi trên laptop mới trong lúc thử (nếu có) sẽ không có trên laptop cũ.

## 7. Rủi ro đã biết

- Card Wi-Fi MT7921 cùng dòng với card từng treo trên laptop cũ (`mt7921e … firmware own failed`). Cách cứu đã biết: tắt hẳn, rút sạc, giữ nút nguồn 40 giây.
- Tải ảnh Docker 11 GB qua Wi-Fi (bước 12) là bước lâu nhất; làm trước giờ chuyển hẳn nên không làm app ngừng.
- `.env` chỉ có một bản (trên laptop cũ, giờ đi theo sang laptop mới). Bản sao lưu hằng ngày không có file này.

---

IMPLEMENTATION CHECKLIST:
1. (mục 5, bước 1) [USER] Commit riêng `docs/PLAN-Y7.md` đang stage ("docs: ghi kết quả Y7").
2. (mục 5, bước 2) [CLAUDE] Sửa `selfhost/systemd/wheretogo-backup.service` và `docs/SELFHOST.md` theo mục 4; `git add` đúng 3 file; kiểm không có CR.
3. (mục 5, bước 3) [USER] Commit "chore(selfhost): chuyển máy chủ sang laptop mới" và push; Claude đọc CI.
4. (mục 5, bước 4) [USER-MỚI] Cài Docker + git, thêm `ctuav` vào nhóm docker.
5. (mục 5, bước 5) [USER-MỚI] Cài Tailscale, `tailscale up --hostname=nitro`.
6. (mục 5, bước 6) [USER-MỚI] Không ngủ, gập máy không tắt, tắt tiết kiệm điện Wi-Fi.
7. (mục 5, bước 7) [USER-MỚI] Đăng xuất và vào lại phiên.
8. (mục 5, bước 8) [USER-MỚI] Clone repo vào `~/wheretogo/repo`.
9. (mục 5, bước 9) [CLAUDE] Kiểm GATE 1 qua `ssh nitro`.
10. (mục 5, bước 10) [USER-CŨ] Câu Q, dừng, đóng gói, chạy lại, `scp` sang `nitro`; gửi kết quả.
11. (mục 5, bước 11) [CLAUDE] So `sha256sum` trên laptop mới.
12. (mục 5, bước 12) [USER-MỚI] Giải nén, `docker compose up --no-start`, nạp `db-config`, `sh run.sh start`.
13. (mục 5, bước 13) [CLAUDE] Kiểm GATE 2 (dịch vụ, ảnh postgres, cổng, câu Q, jwks, 401).
14. (mục 5, bước 14) [USER-MỚI] `sh run.sh stop`.
15. (mục 5, bước 15) [USER-CŨ] Câu Q, dừng hẳn, `tailscale serve reset`, đóng gói lại, `scp`; gửi kết quả.
16. (mục 5, bước 16) [USER-MỚI] Thay bằng bản cuối, nạp lại `db-config`, `sh run.sh start`.
17. (mục 5, bước 17) [USER] Đổi tên máy trong Tailscale: cũ → `wheretogo-cu`, mới → `wheretogo`.
18. (mục 5, bước 18) [USER-MỚI] Mở Funnel 3 đường + Serve 8443, gửi `tailscale funnel status`.
19. (mục 5, bước 19) [CLAUDE] Câu Q + 5 lệnh kiểm SELFHOST mục 6.
20. (mục 5, GATE 3) [USER] GATE 3 trên iPhone (4G): không về Đăng nhập, ảnh hiện, Yêu thích bật/tắt được.
21. (mục 5, bước 20) [USER-MỚI] Cài, chạy thử và bật lịch sao lưu; gửi kết quả.
22. (mục 5, bước 21) [CLAUDE] Kiểm manifest sao lưu.
23. (mục 5, bước 22) [USER-MỚI] Khởi động lại không đăng nhập, thử iPhone.
24. (mục 5, bước 23) [CLAUDE] Kiểm GATE 4 qua `ssh nitro`.
25. (mục 5, bước 24) [USER-CŨ] Chạy khối lệnh xoá ở bước 24 của mục 5.
26. (mục 5, bước 25) [USER-CŨ] Chạy lệnh kiểm bước 25, gửi kết quả.
27. (mục 5, bước 26) [USER] Xoá `wheretogo-cu` trong trang quản lý Tailscale; [USER-MỚI] xoá 2 file tạm; [CLAUDE] `ssh-keygen -R` 2 địa chỉ cũ trên máy Windows.
28. (mục 5, bước 27) [CLAUDE] Ghi "Kết quả" + nhật ký SELFHOST mục 13, `git add` 2 file, cập nhật ghi nhớ; [USER] commit + push.

---

## Kết quả (2026-12-31)

**Đã chuyển xong.** Máy chủ chạy trên laptop mới `ctuav` (Acer Nitro ANV15-41) ở đúng địa chỉ `wheretogo.tail9c1e44.ts.net`. Laptop cũ đã xoá đồ dự án và ra khỏi tailnet. GATE 1–5 đều đạt.

- Commit: `0c79cb6` (Kết quả Y7, riêng), `af27f98` (file service, SELFHOST.md, kế hoạch này).
- Laptop mới: Docker Compose v5.8.1, Tailscale 1.106.6, Supabase commit `f88693deb5b14792d36854164d8b7c254e727f44`, ảnh `supabase/postgres:17.6.1.136`.
- Số đếm (lần thử = lần cuối = laptop mới): users 6, places 13, photos 5, objects 8, versions 30, proposals 5, audit 56, swipes 24, roles 2, file ảnh 10. Không có ghi mới giữa hai lần chép.
- Bản đóng gói: lần thử `wtg-move.tgz` 17 354 470 byte; sha256 lần cuối `7578a80b…b4029e` (`wtg-move.tgz`), `6de7118c…10394e` (`wtg-dbconfig.tgz`), khớp hai đầu. `/etc/postgresql-custom` có `pgsodium_root.key`.
- JWKS laptop mới trùng bản laptop cũ (sha256 `4a70cfcd…`); 5 lệnh kiểm SELFHOST mục 6 đạt (`"google":true`, `"disable_signup":false`, 401, 404, 401).
- GATE 3: iPhone (4G) không bị đăng xuất, ảnh hiện, bật/tắt Yêu thích được.
- Sao lưu đầu trên laptop mới: `2026-12-31_102933` (db 609 322 byte, 10 file ảnh 1 924 090 byte); lần sau 03:00 ngày 2027-01-01.
- Khởi động lại 10:34 không đăng nhập: 11 dịch vụ healthy, Funnel còn, Wi-Fi tự nối, iPhone dùng được.
- Laptop cũ: xoá 11,1 GB ảnh Docker, 2 volume, `~/wheretogo`, file tạm, 3 file cấu hình, gỡ `mask` 4 target ngủ (`sleep.target` = `static`), gỡ gói `supabase`, xoá khoá SSH, lịch sử lệnh, `tailscale logout`; máy `wheretogo-cu` đã gỡ khỏi trang quản lý (tailnet còn `wheretogo` và `veinnn`).

**Lệch so với kế hoạch (đã báo trong lúc làm):**

1. Bước 2 sửa file trước khi user làm bước 1; `git add` sau bước 1.
2. Bước 10 lần đầu chạy nhầm trên laptop mới, sinh 2 file gần rỗng của root ở `/home/ctuav`. Thêm bước 10a (`sudo rm -f` 2 file) và 10b (laptop cũ chỉ chạy lại dòng `scp`, vì bản đóng gói đã tạo lúc Supabase dừng), user duyệt.
3. Bước 12 lần đầu lỗi `permission denied … docker.sock` vì terminal mở trước khi vào nhóm `docker` (bước 7 chưa áp dụng cho cửa sổ đó); chạy lại 4 dòng sau dòng giải nén trong terminal mới.
4. Bước 13: so JWKS bằng sha256; Claude tạo rồi xoá file tạm `/tmp/jwks_new.json` trên laptop mới.
5. Bước 17 lần đầu đặt nhầm tên `wheretogo-cu` cho máy Windows. Thêm bước 17a (Windows về `veinnn`, laptop cũ → `wheretogo-cu`, laptop mới → `wheretogo`), user duyệt.
6. Bước 18 lần đầu tên laptop mới gõ nhầm `whetertogo`, Funnel mở ở tên sai và còn cấu hình dưới tên `nitro`. Thêm bước 18a (đổi tên đúng, `sudo tailscale serve reset`, mở lại 4 lệnh), user duyệt.
7. Bước 19: khoá `publishable` cho lệnh `settings` lấy từ bản web trên Pages (không mở `.env`).
8. Bước 26: `known_hosts` của máy Windows chỉ có `10.10.0.42`; `100.126.22.57` không có (trước đây dùng `HostKeyAlias`).

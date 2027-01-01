---
name: sync-skills-github
description: Đồng bộ cấu hình global (skills, rules, agents) với repo GitHub tmdkhac12/claude-config (pull mới, nếu local có thay đổi thì soát bí mật → duyệt → rebase & push), sau đó setup và đồng bộ hoàn chỉnh cho cả Claude Code (~/.claude) và Antigravity (~/.gemini/config/plugins/claude-workflow) để cả hai luôn giống nhau. Chỉ gọi thủ công qua /sync-skills-github; thêm `list` để chỉ xem thay đổi.
argument-hint: "[list]"
disable-model-invocation: true
---

# Đồng bộ & Setup cấu hình Claude Code & Antigravity

Repo `~/.claude` (`origin`: `tmdkhac12/claude-config`) là nguồn chuẩn duy nhất lưu cấu hình global cho **cả hai công cụ**:
- **Claude Code**: `CLAUDE.md`, `agents/`, `rules/`, `skills/`, `hooks/`, `settings.json` chạy trực tiếp từ `~/.claude/`.
- **Antigravity**: bản mirror trong repo đặt tại `~/.claude/antigravity/claude-workflow/` và bản chạy thật được setup tại `~/.gemini/config/plugins/claude-workflow/`.

Repo này **public**: mọi thứ được push thì ai cũng đọc được và vẫn nằm lại trong lịch sử Git dù sau đó có xoá.

Chọn nhánh theo param:

- **`list`** (hoặc `--list`) → chỉ làm mục **Chế độ `list`** rồi dừng.
- **Không có param** → chạy bước 1 đến bước 5.
- **Param khác** → báo user là skill chỉ có param `list` rồi dừng.

User gọi skill này không kèm param là đã cho phép chạy trọn luồng **sync repo → setup cả Claude Code và Antigravity**, riêng bước commit & push chỉ chạy sau khi user duyệt ở bước 3.

## Chế độ `list`

Chế độ **chỉ đọc**: mọi file, stage và commit giữ nguyên như trước khi gọi. `git fetch` được phép vì nó chỉ cập nhật thông tin về GitHub.

```bash
cd ~/.claude && git fetch origin
echo "## GitHub có, máy này chưa có"; git log --oneline HEAD..origin/main; git diff --stat HEAD...origin/main
echo "## Máy này có, GitHub chưa có"; git log --oneline origin/main..HEAD; git diff --stat origin/main...HEAD; git status --porcelain -uall
echo "## Antigravity đang chạy khác repo"; diff -rq antigravity/claude-workflow ~/.gemini/config/plugins/claude-workflow
echo "## Skill chỉ có ở một công cụ"; diff <(ls skills | grep -vE '^(synced|THIRD-PARTY-LICENSES.md)/?$') <(ls antigravity/claude-workflow/skills)
```

Đọc nội dung thay đổi của từng file được liệt kê (`git diff HEAD...origin/main`, `git diff origin/main...HEAD`, `git diff HEAD`, `diff` giữa hai bản Antigravity; file untracked thì đọc thẳng file), rồi báo user theo 4 nhóm trên. Mỗi file ghi thêm/sửa/xoá và một câu nói đổi gì; nhóm trống thì ghi "không có". `fetch` lỗi thì nói rõ phần so với GitHub là theo lần fetch trước.

Xong khi mọi file trong kết quả lệnh đều có mặt trong báo cáo. Kết bằng một câu nhắc gọi `/sync-skills-github` không kèm param để đồng bộ thật.

## 1. Kiểm tra & Kéo bản mới từ repo

```bash
cd ~/.claude && git fetch origin && git status -sb
```

1. **Gom thay đổi cục bộ (nếu có)** giữa bản Antigravity đang chạy và repo `~/.claude`:
   - Nếu `~/.gemini/config/plugins/claude-workflow/` tồn tại, so sánh với `~/.claude/antigravity/claude-workflow/` (`diff -rq`).
   - Nếu bản đang chạy có chỉnh sửa cục bộ mới hơn (và repo chưa pull bản mới đè lên) → cập nhật ngược phần thay đổi đó vào `~/.claude/antigravity/claude-workflow/` (chỉ gồm `plugin.json`, `rules/`, `agents/`, `skills/`, `THIRD-PARTY-LICENSES.md`; không copy file cache/auth/log).
   - Đối chiếu `skills/`, `rules/`, `agents/` dùng chung giữa `~/.claude/` và `~/.claude/antigravity/claude-workflow/`: nếu có skill hoặc quy tắc mới/cập nhật ở một bên thì đồng bộ sang bên còn lại trong repo, **giữ nguyên phần thích ứng riêng của từng nền tảng**:
     - Antigravity: `plugin.json`, `agents/implementer.md` (`subagent: true`, `mainAgent: false`, `tools: [...]`), `rules/claude.md` (`trigger: always_on`, `invoke_subagent`/`ask_question`/`send_message`, `.agents/worktrees/`), `rules/antigravity-conventions.md` (`trigger: glob`), đường dẫn `./scripts/` trong `acceptance-qa`.
     - Claude Code: `CLAUDE.md`, `agents/implementer.md` (format Claude), `rules/claude-conventions.md`, `hooks/`, `settings.json`.
2. **Phân nhánh theo trạng thái local:**
   - **Local KHÔNG có thay đổi mới** (`git status --porcelain` trống): chạy `git pull --ff-only origin main` để kéo bản mới nhất từ GitHub, rồi **nhảy thẳng sang Bước 5 (Setup cho cả Claude Code và Antigravity)**.
   - **Local CÓ thay đổi mới**: đi tiếp **Bước 2 → 3 → 4** (soát bảo mật, duyệt, commit + pull rebase + push lên repo), sau đó chạy **Bước 5**.

## 2. Soát bảo mật trước khi đưa lên

1. **Skill là symlink**: kiểm tra `find ~/.claude/skills ~/.claude/antigravity/claude-workflow/skills -maxdepth 1 -type l 2>/dev/null`. Skill cài bằng công cụ ngoài thường chỉ là symlink nên sang máy khác sẽ hỏng — thay bằng file thật và ghi nguồn cùng giấy phép vào `THIRD-PARTY-LICENSES.md`.
2. **Stage có chọn lọc & đọc toàn bộ diff**: kiểm tra `git status --porcelain` trước; không tự ý stage file untracked rác nằm ngoài danh sách cấu hình. Sau khi stage, đọc toàn bộ `git diff --cached`. Tìm: mật khẩu, token, API key, email cá nhân/công ty, IP nội bộ, tên khách hàng, tên dự án nội bộ, đường dẫn cứng chứa tên user của máy.
3. **File lạ**: thấy file nằm ngoài danh sách mở trong `.gitignore` (hoặc credentials, `auth.json`, `remote_auth.json`, `history.jsonl`) → dừng và hỏi. Giữ nguyên `.gitignore`, không dùng `git add -f`.

Xong khi: đã đọc hết diff và mỗi chỗ nghi ngờ đều được ghi lại để hỏi user.

## 3. User duyệt (khi có thay đổi cần push)

Báo danh sách file thêm/sửa/xoá (phân rõ nhóm **Claude Code** và **Antigravity**), mỗi file một câu nói đổi gì, kèm các chỗ nghi ngờ (nếu có). Hỏi user có commit và push không bằng tool hỏi của nền tảng (`ask_question` trên Antigravity / `AskUserQuestion` trên Claude Code). User chưa đồng ý thì `git reset` để bỏ stage và dừng.

## 4. Pull (rebase) & Push lên repo

```bash
cd ~/.claude
git config user.email      # phải là 139139210+tmdkhac12@users.noreply.github.com, không dùng email cá nhân/công ty
git commit -m "<English commit message describing the actual change>"
git pull --rebase origin main
git push origin main
```

- Conflict khi `pull --rebase` → dừng, cho user xem hai bản và hỏi giữ bản nào.
- Push bị từ chối quyền → máy này chưa gắn deploy key cho `tmdkhac12/claude-config`, chỉ user mục "Cho phép một máy push" trong `README.md`.

## 5. Setup & Đồng bộ hoàn chỉnh cho cả Claude Code và Antigravity

Bước này **luôn chạy** sau khi repo `~/.claude` đã đồng bộ xong với `origin/main` (cả khi chỉ pull về lẫn sau khi push lên), để bảo đảm **Claude Code và Antigravity trên máy đang dùng đúng cùng một bộ cấu hình mới nhất**:

1. **Setup Claude Code (`~/.claude/`):**
   - Xác nhận nhánh `main` sạch và khớp `origin/main` (`git -C ~/.claude status -sb`), đã có đủ `CLAUDE.md`, `rules/`, `agents/`, `skills/`, `hooks/`, `settings.json`.
   - Đảm bảo không có skill nào bị symlink gãy.
2. **Setup Antigravity (`~/.gemini/config/plugins/claude-workflow/`):**
   - Tạo thư mục `~/.gemini/config/plugins/` nếu chưa tồn tại.
   - Chép sạch toàn bộ từ `~/.claude/antigravity/claude-workflow/` sang `~/.gemini/config/plugins/claude-workflow/` (xoá thư mục đích cũ trước khi chép để bỏ luôn các skill/file cũ đã bị xoá trên repo):
     ```bash
     mkdir -p ~/.gemini/config/plugins
     rm -rf ~/.gemini/config/plugins/claude-workflow
     cp -a ~/.claude/antigravity/claude-workflow ~/.gemini/config/plugins/claude-workflow
     ```
   - **Kiểm tra plugin migrate cũ (`~/.gemini/config/plugins/migrated-settings`):** nếu thư mục này còn tồn tại, cảnh báo user vì nó chứa bản cũ sẽ đè hoặc nạp trùng rule/skill với `claude-workflow` — hỏi user trước khi xoá hoặc tắt `migrated-settings` trong `~/.gemini/config/config.json`.
   - **Nếu máy có cài T3 Code:** kiểm tra profile Antigravity trong `~/.t3/userdata/providers/antigravity/` đã có `config/plugins.json` trỏ vào `~/.gemini/config/plugins` chưa; nếu chưa thì báo user (hoặc nhắc dùng bản T3 đã vá tự đồng bộ `plugins.json`).
3. **Kiểm chứng đồng bộ giữa 2 công cụ:**
   - So sánh `diff -rq ~/.claude/antigravity/claude-workflow ~/.gemini/config/plugins/claude-workflow` phải trống hoàn toàn.
   - Kiểm tra danh sách thư mục con trong `~/.claude/skills/` (bỏ qua `synced`, `.trash`) khớp với `~/.gemini/config/plugins/claude-workflow/skills/`.

Xong khi: `git -C ~/.claude status -sb` sạch, khớp `origin/main`, và cả Claude Code lẫn Antigravity đều đã được setup cùng một bộ cấu hình đồng bộ. Báo tóm tắt cho user những gì đã kéo về, đã đẩy lên và trạng thái setup của cả hai công cụ.

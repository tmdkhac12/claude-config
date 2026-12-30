---
name: sync-skills-github
description: Đồng bộ cấu hình global (skills, rules, agents) của cả Claude Code (~/.claude) và Antigravity (~/.gemini/config/plugins/claude-workflow) chung một repo GitHub tmdkhac12/claude-config - kéo bản mới, đồng bộ hai chiều, soát bí mật, cho user duyệt rồi commit và push. Chỉ gọi thủ công qua /sync-skills-github.
disable-model-invocation: true
---

# Đồng bộ cấu hình Claude Code & Antigravity với GitHub

Repo `~/.claude` (`origin`: `tmdkhac12/claude-config`) là nơi lưu chung cấu hình global cho **cả hai công cụ**:
- **Claude Code**: `CLAUDE.md`, `agents/`, `rules/`, `skills/`, `hooks/`, `settings.json` nằm trực tiếp trong `~/.claude/`.
- **Antigravity**: plugin `claude-workflow` được lưu bản mirror tại `~/.claude/antigravity/claude-workflow/` và chạy thật tại `~/.gemini/config/plugins/claude-workflow/`.

Repo này **public**: mọi thứ được push thì ai cũng đọc được và vẫn nằm lại trong lịch sử Git dù sau đó có xoá.

User gọi skill này là đã cho phép commit và push trong lượt này, sau khi duyệt ở bước 4.

## 1. Kéo bản mới

```bash
cd ~/.claude && git fetch origin && git status -sb
```

- Nếu máy chưa có thay đổi nào ở cả `~/.claude` lẫn `~/.gemini/config/plugins/claude-workflow`: chạy `git pull --ff-only`, sau đó đồng bộ từ `~/.claude/antigravity/claude-workflow/` sang `~/.gemini/config/plugins/claude-workflow/` (nếu có bản mới từ remote), báo kết quả rồi dừng.
- Nếu có thay đổi cục bộ ở một trong hai bên → đi tiếp bước 2, việc rebase với `origin/main` nằm ở bước 5.

## 2. Đồng bộ hai chiều giữa Claude và Antigravity

Trước khi stage, đối chiếu thay đổi giữa bản Antigravity đang chạy (`~/.gemini/config/plugins/claude-workflow/`) với bản lưu trong repo (`~/.claude/antigravity/claude-workflow/`) và với `~/.claude/`:

1. **Đồng bộ Antigravity plugin vào repo**:
   - So sánh `diff -rq ~/.gemini/config/plugins/claude-workflow ~/.claude/antigravity/claude-workflow`.
   - Nếu bản đang chạy ở `~/.gemini/config/plugins/claude-workflow/` mới hơn → cập nhật sang `~/.claude/antigravity/claude-workflow/` (chỉ gồm `plugin.json`, `rules/`, `agents/`, `skills/`, `THIRD-PARTY-LICENSES.md`; không copy file cache/auth/log).
   - Ngược lại, nếu mới kéo bản mới từ `origin/main` vào `~/.claude/antigravity/claude-workflow/` → chép ra `~/.gemini/config/plugins/claude-workflow/` để Antigravity dùng bản mới nhất.
2. **Đối chiếu skills/rules dùng chung giữa Claude và Antigravity**:
   - Nếu có skill mới hoặc cập nhật ở một bên (`~/.claude/skills/` hoặc `~/.gemini/config/plugins/claude-workflow/skills/`), báo rõ cho user và đồng bộ sang bên còn lại.
   - **Giữ nguyên phần thích ứng riêng của từng nền tảng**:
     - Antigravity: `plugin.json`, `agents/implementer.md` (`subagent: true`, `mainAgent: false`, `tools: [...]`), `rules/claude.md` (`trigger: always_on`, `invoke_subagent`/`ask_question`/`send_message`, `.agents/worktrees/`, Linux bash), `rules/antigravity-conventions.md` (`trigger: glob`), đường dẫn `./scripts/` trong `acceptance-qa`.
     - Claude Code: `CLAUDE.md`, `agents/implementer.md` (format Claude), `rules/claude-conventions.md`, `hooks/`, `settings.json`.

## 3. Soát bảo mật trước khi đưa lên

1. **Skill là symlink**: kiểm tra `find ~/.claude/skills ~/.claude/antigravity/claude-workflow/skills -maxdepth 1 -type l 2>/dev/null`. Skill cài bằng công cụ ngoài thường chỉ là symlink nên sang máy khác sẽ hỏng — thay bằng file thật và ghi nguồn cùng giấy phép vào `THIRD-PARTY-LICENSES.md`.
2. **Stage có chọn lọc & đọc toàn bộ diff**: kiểm tra `git status --porcelain` trước; không tự ý stage file untracked rác nằm ngoài danh sách cấu hình. Sau khi stage, đọc toàn bộ `git diff --cached`. Tìm: mật khẩu, token, API key, email cá nhân/công ty, IP nội bộ, tên khách hàng, tên dự án nội bộ, đường dẫn cứng chứa tên user của máy.
3. **File lạ**: thấy file nằm ngoài danh sách mở trong `.gitignore` (hoặc credentials, `auth.json`, `remote_auth.json`, `history.jsonl`) → dừng và hỏi. Giữ nguyên `.gitignore`, không dùng `git add -f`.

Xong khi: đã đọc hết diff và mỗi chỗ nghi ngờ đều được ghi lại để hỏi user.

## 4. User duyệt

Báo danh sách file thêm/sửa/xoá (phân rõ nhóm **Claude Code** và **Antigravity**), mỗi file một câu nói đổi gì, kèm các chỗ nghi ngờ (nếu có). Hỏi user có push không bằng tool hỏi của nền tảng (`ask_question` trên Antigravity / `AskUserQuestion` trên Claude Code). User chưa đồng ý thì `git reset` để bỏ stage và dừng.

## 5. Commit và push

```bash
cd ~/.claude
git config user.email      # phải là 139139210+tmdkhac12@users.noreply.github.com, không dùng email cá nhân/công ty
git commit -m "<English commit message describing the actual change>"
git pull --rebase origin main
git push origin main
```

- Sau khi `pull --rebase`, nếu `antigravity/claude-workflow/` có thay đổi từ remote, đồng bộ lại ra `~/.gemini/config/plugins/claude-workflow/`.
- Conflict khi rebase → cho user xem hai bản và hỏi giữ bản nào.
- Push bị từ chối quyền → máy này chưa đăng nhập `gh` hoặc chưa có deploy key, chỉ user mục "Cho phép một máy push" trong `README.md`.

Xong khi: `git status -sb` sạch (không còn file staged hay lệch với `origin/main`) và `~/.gemini/config/plugins/claude-workflow/` khớp với `~/.claude/antigravity/claude-workflow/`. Báo user những gì đã đẩy lên và những gì vừa kéo về.

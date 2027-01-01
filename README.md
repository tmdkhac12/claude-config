# claude-config

Cấu hình Claude Code và Antigravity dùng chung cho mọi máy. Repo này nằm thẳng trong `~/.claude`, nên sửa ở đâu là sửa bản đang chạy ở đó (riêng plugin Antigravity đồng bộ giữa `antigravity/claude-workflow/` và `~/.gemini/config/plugins/claude-workflow/`).

- `CLAUDE.md`: quy chuẩn phản hồi và quy trình làm việc (Claude Code)
- `agents/`, `skills/`, `rules/`, `hooks/`, `settings.json`
- `antigravity/claude-workflow/`: plugin Antigravity (rules, subagent `implementer` và skills đã thích ứng)

`.gitignore` chặn tất cả rồi chỉ mở các mục trên. Thông tin đăng nhập, lịch sử chat và memory không được đưa lên.

## Cài trên máy mới

Cài Claude Code và đăng nhập trước, rồi chạy trong Git Bash hoặc terminal:

```bash
mkdir -p ~/.claude && cd ~/.claude
for f in CLAUDE.md settings.json; do [ -e "$f" ] && cp "$f" "$f.bak"; done
git init -b main
git remote add origin https://github.com/tmdkhac12/claude-config.git
git fetch origin
git checkout -f -B main origin/main
```

Lệnh cuối ghi đè các file trùng tên. `CLAUDE.md` và `settings.json` cũ được giữ ở file `.bak`.

Để cài luôn plugin cho Antigravity trên máy mới:

```bash
mkdir -p ~/.gemini/config/plugins
rm -rf ~/.gemini/config/plugins/claude-workflow
cp -a ~/.claude/antigravity/claude-workflow ~/.gemini/config/plugins/claude-workflow
```

## Cập nhật

- Lấy bản mới: `git -C ~/.claude pull --ff-only`
- Chỉ xem có gì thay đổi, không sửa gì: gọi `/sync-skills-github list`
- Đẩy thay đổi lên: gọi `/sync-skills-github` trong Claude Code

## Cho phép một máy push

Mỗi máy dùng một deploy key riêng, chỉ có quyền trên repo này:

```bash
ssh-keygen -t ed25519 -N "" -C "claude-config $(hostname)" -f ~/.ssh/claude_config_deploy
cd ~/.claude
git config core.sshCommand "ssh -i ~/.ssh/claude_config_deploy -o IdentitiesOnly=yes"
git remote set-url origin git@github.com:tmdkhac12/claude-config.git
git config user.name "tmdkhac12"
git config user.email "139139210+tmdkhac12@users.noreply.github.com"
cat ~/.ssh/claude_config_deploy.pub
```

Dán dòng cuối vào Settings → Deploy keys → Add deploy key của repo và tick **Allow write access**. Khi không dùng máy đó nữa thì xoá key.

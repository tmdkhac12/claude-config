---
name: sync-skills-github
description: Đồng bộ cấu hình global của Claude Code (~/.claude) với repo GitHub cá nhân claude-config - kéo bản mới về, cho user xem thay đổi, rồi commit và push. Chỉ gọi thủ công qua /sync-skills-github.
disable-model-invocation: true
---

# Đồng bộ ~/.claude với GitHub

`~/.claude` là một repo Git, remote `origin` là `tmdkhac12/claude-config`. Repo này **public**: mọi thứ được push thì ai cũng đọc được và vẫn nằm lại trong lịch sử Git dù sau đó có xoá.

User gọi skill này là đã cho phép commit và push trong lượt này, sau khi duyệt ở bước 3.

## 1. Kéo bản mới

```bash
cd ~/.claude && git fetch origin && git status -sb
```

- Không có thay đổi ở máy → `git pull --ff-only`, báo kết quả rồi dừng.
- Có thay đổi ở máy → đi tiếp, việc gộp với bản trên GitHub nằm ở bước 4.

## 2. Soát trước khi đưa lên

1. **Skill là symlink**: `find skills -maxdepth 1 -type l`. Skill cài bằng công cụ ngoài thường chỉ là symlink nên sang máy khác sẽ hỏng. Thay bằng file thật, và ghi nguồn cùng giấy phép vào `skills/THIRD-PARTY-LICENSES.md`.
2. `git add -A`, rồi đọc toàn bộ `git diff --cached`. Tìm: mật khẩu, token, key, email, IP, tên khách hàng, tên dự án hoặc thông tin nội bộ của công ty, đường dẫn chứa tên user của máy.
3. File lạ nằm ngoài danh sách trong `.gitignore` → dừng và hỏi. Giữ nguyên `.gitignore`, không dùng `git add -f`.

Xong khi: đã đọc hết diff và mỗi chỗ nghi ngờ đều được ghi lại để hỏi user.

## 3. User duyệt

Báo danh sách file thêm/sửa/xoá, mỗi file một câu nói đổi gì, kèm các chỗ nghi ngờ. Hỏi user có push không bằng AskUserQuestion. User chưa đồng ý thì `git reset` để bỏ stage và dừng.

## 4. Commit và push

```bash
git config user.email      # phải là địa chỉ users.noreply.github.com, không phải email công ty
git commit -m "<mô tả đúng thay đổi, ví dụ: Update skill: clone-ui>"
git pull --rebase origin main
git push origin main
```

- Conflict khi rebase → cho user xem hai bản và hỏi giữ bản nào.
- Push bị từ chối quyền → máy này chưa có deploy key, chỉ user mục "Cho phép một máy push" trong `README.md`.

Xong khi: `git status -sb` sạch và không còn lệch với `origin/main`. Báo user những gì đã đẩy lên và những gì vừa kéo về.

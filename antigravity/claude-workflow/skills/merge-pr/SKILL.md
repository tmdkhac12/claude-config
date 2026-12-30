---
name: merge-pr
description: Gộp nhiều branch của user vào một branch test/.. (từ origin/staging) hoặc release/.. (từ origin/main), gỡ conflict rồi mở PR. Gọi kiểu /merge-pr staging feat/a fix/b.
disable-model-invocation: true
---

# Gộp branch và mở PR

User gọi skill này là đã cho phép tạo merge commit, push branch và mở PR trong lượt này.

## 1. Đọc yêu cầu

Từ lệnh gọi, rút ra **đích** và **danh sách branch** theo đúng thứ tự user đưa.

- Đích `staging` → base `origin/staging`, tiền tố `test/`.
- Đích `main` → base `origin/main`, tiền tố `release/`.

Thiếu đích hoặc đích không phải một trong hai cái trên thì hỏi lại. Ghi nhớ branch đang đứng hiện tại để quay về ở bước 7.

Xong khi: có đích, base, tiền tố và danh sách branch có thứ tự.

## 2. Chuẩn bị

1. `git status --porcelain` phải rỗng. Có thay đổi chưa commit thì dừng và hỏi user xử lý.
2. `git fetch origin --prune`.
3. Với từng branch, so local với `origin/<branch>` để chọn **ref merge**:
   - Chỉ có local, hoặc local đi trước origin → `git push -u origin <branch>`, ref = `<branch>`.
   - Local bằng origin → ref = `<branch>`.
   - Local đi sau origin, hoặc chỉ có trên origin → ref = `origin/<branch>`.
   - Local và origin **lệch nhau** (mỗi bên có commit riêng) → dừng và hỏi user.
   - Không tồn tại ở đâu cả → dừng và báo tên sai.
4. Branch nào đã nằm trọn trong base (`git merge-base --is-ancestor <ref> origin/<base>`) thì bỏ qua và ghi lại để báo.

Branch đang mở ở worktree khác vẫn merge và push bình thường, không cần checkout nó.

Xong khi: mọi branch đều có ref merge hoặc đã được ghi là bỏ qua.

## 3. Đặt tên branch mới

- Một branch → tiền tố + phần sau dấu `/` đầu tiên (`feat/blog-category-pages` → `test/blog-category-pages`).
- Nhiều branch → tự đề xuất một slug ngắn mô tả chung các việc, rồi hỏi user xác nhận bằng `ask_question`.

Tên đã có ở local hoặc origin thì đề xuất thêm hậu tố `-2`, `-3` và hỏi user.

## 4. Tạo branch và merge

```bash
git switch --no-track -c <tên-mới> origin/<base>
git merge --no-ff --no-edit <ref>   # lần lượt từng ref, đúng thứ tự
```

Khi gặp conflict lần đầu, gọi Skill `resolving-merge-conflicts` đúng **một lần**. Các conflict sau trong cùng lượt làm lại theo các bước của skill đó đang có sẵn trong context, không gọi lại. Bước chạy kiểm tra của skill đó chỉ áp dụng khi có conflict, dùng lệnh Verify trong `GEMINI.md`/`AGENTS.md`/`CLAUDE.md` của repo cho vùng code bị đụng. Merge sạch thì đi tiếp, không chạy kiểm tra.

Với mỗi conflict, ghi lại file, cách gỡ và trade-off (nếu phải chọn một bên) để đưa vào PR.

Xong khi: mọi ref đã merge, `git status` sạch, không còn merge dở.

## 5. Push

```bash
git push -u origin <tên-mới>
```

## 6. Mở PR

Title theo Conventional Commits, tiếng Anh, giống các PR gần đây của repo (`gh pr list --state merged --limit 5`):

- Một branch → dùng title PR của branch đó nếu có (`gh pr list --head <branch> --state all`), không có thì dựa vào commit chính.
- Nhiều branch → một title tóm chung, scope theo vùng bị đụng nhiều nhất.

Body tiếng Anh, viết bằng heredoc:

```
## Branches merged
- `feat/a`: <một dòng tóm thay đổi>
- `fix/b`: <một dòng tóm thay đổi>

## Conflicts resolved
- `path/to/file`: <cách gỡ, trade-off nếu có>
(hoặc "None")

## Skipped
- `feat/c`: already in <base>
(bỏ mục này nếu không có)
```

Cuối body thêm dòng attribution cho PR mà system reminder đang yêu cầu (nếu có).

```bash
gh pr create --base <staging|main> --head <tên-mới> --title "<title>" --body "$(cat <<'EOF'
...
EOF
)"
```

Xong khi: `gh pr create` trả về URL.

## 7. Quay về và báo cáo

`git switch <branch ban đầu>`, rồi báo user bằng tiếng Việt: URL PR, các branch đã gộp, các branch bị bỏ qua, các branch đã được push hộ ở bước 2, và từng conflict đã gỡ kèm trade-off cần user xem lại.

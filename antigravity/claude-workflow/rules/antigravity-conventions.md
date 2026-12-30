---
trigger: glob
globs: "**/.agents/**, **/.gemini/config/**, **/.claude/skills/**, **/.claude/agents/**, **/.claude/rules/**, **/.claude/settings*.json"
---

# Quy ước khi tạo/sửa skill, subagent, rule, plugin trên Antigravity (và đồng bộ với Claude)

Rule này chỉ có hiệu lực khi đang đọc hoặc sửa file cấu hình trong `.agents/`, `~/.gemini/config/` hoặc `.claude/` — không load ở các phiên làm việc không liên quan.

## Khi tạo Skill mới

- Luôn tạo dạng thư mục: `skills/<ten-skill>/SKILL.md` (trong `.agents/skills/` của workspace hoặc `~/.gemini/config/plugins/<plugin>/skills/`) — KHÔNG tạo file `.md` phẳng trực tiếp trong `skills/` vì Antigravity chỉ nhận diện `skills/<name>/SKILL.md`.
- Frontmatter YAML bắt buộc có `name` (trùng đúng tên thư mục, lowercase kebab-case) và `description` rõ ràng, nêu rõ làm gì và khi nào dùng để agent tự kích hoạt đúng lúc.
- Đặt script hỗ trợ trong `scripts/` và tài liệu chi tiết trong `references/` cùng thư mục skill, liên kết bằng đường dẫn tương đối (`./scripts/...`).
- Chỉ tạo Skill cho quy trình chạy theo nhu cầu; không dùng Skill cho ràng buộc cần đúng ở mọi lúc (đó là việc của Rule).

## Khi tạo Subagent mới

- Đặt tại `agents/<ten>.md` trong plugin (ví dụ `~/.gemini/config/plugins/claude-workflow/agents/<ten>.md`).
- Frontmatter bắt buộc khai báo `name`, `description`, `subagent: true`, `mainAgent: false`, và `tools: [...]` giới hạn đúng quyền cần thiết theo tên tool chuẩn của Antigravity (`read_file`, `edit_file`, `write_file`, `run_command`, `manage_task`, `search_web`) — không cấp `edit_file`/`write_file`/`run_command` nếu vai trò chỉ cần đọc/review.
- Không đặt tên trùng với built-in subagent (`self`, `research`, `image-generator`).
- Không ghi cứng `model` hay `color` trong frontmatter; khi gọi subagent bằng `invoke_subagent`, truyền tham số `Model` theo quy định trong `rules/claude.md`.

## Khi tạo Rule mới

- Trong workspace: dùng `GEMINI.md` hoặc `AGENTS.md` đặt ở thư mục tương ứng.
- Trong plugin (`rules/*.md`): luôn khai báo `trigger` trong frontmatter:
  - `trigger: always_on` chỉ dùng cho ràng buộc ảnh hưởng đến mọi quyết định ở mọi phiên làm việc.
  - `trigger: glob` kèm `globs: "pattern1, pattern2"` (một chuỗi ngăn cách bằng dấu phẩy, không dùng mảng YAML và không dùng brace `{a,b}`) khi rule chỉ áp dụng cho một nhóm file/thư mục cụ thể.
  - `trigger: model_decision` kèm `description` khi chỉ cần nạp theo ngữ cảnh.
- Giữ mỗi file rule dưới 24 KB (`24,000` bytes) để tránh bị cắt nội dung.

## Khi sửa file JSON cấu hình (`plugin.json`, `hooks.json`, `mcp_config.json`, `config.json`, `settings.json`)

- Tất cả đều là JSON thuần — KHÔNG thêm comment `//` hay `/* */` hay dấu phẩy thừa ở cuối, vì file lỗi cú pháp sẽ bị bỏ qua.
- Với plugin: `hooks.json` và `mcp_config.json` đặt trực tiếp ở thư mục gốc của plugin, cùng cấp với `plugin.json`.
- Không ghi cứng secret/token vào file công khai hoặc repo đồng bộ; dùng `variables` trong `mcp_config.json` hoặc biến môi trường cục bộ.

---
paths: [".claude/skills/**", ".claude/agents/**", ".claude/rules/**", ".claude/settings*.json"]
---

# Quy ước khi tạo/sửa skill, agent, rule, settings.json

Rule này chỉ có hiệu lực khi đang đọc/sửa file khớp các path trên — không load ở các lúc làm việc khác.

## Khi tạo Skill mới

- Luôn tạo dạng thư mục: `.claude/skills/<ten-skill>/SKILL.md` — KHÔNG tạo file `.md` phẳng trực tiếp trong `skills/` (sẽ không được nhận diện).
- Frontmatter bắt buộc có `name` và `description` rõ ràng, đủ để Claude tự quyết định khi nào nên gọi tự động.
- Chỉ tạo Skill cho việc **chạy 1 lần hoặc thỉnh thoảng mới cần**, không dùng Skill cho ràng buộc cần đúng ở mọi thời điểm (đó là việc của Rule).
- Nếu chỉ muốn gọi thủ công, không cho Claude tự ý gọi, thêm `disable-model-invocation: true` vào frontmatter.

## Khi tạo Sub-agent mới

- Frontmatter bắt buộc khai `tools:` giới hạn đúng quyền cần thiết cho vai trò đó — không cấp `Edit`/`Write` nếu vai trò chỉ cần đọc/review (vd agent `reviewer`).
- Đặt tại `.claude/agents/<ten>.md` (file phẳng, không cần thư mục riêng như skill).
- Tên và mô tả (`description`) phải đủ cụ thể để Claude không nhầm vai trò giữa các sub-agent với nhau.

## Khi tạo Rule mới

- Nếu rule chỉ áp dụng cho 1 nhóm file/thư mục cụ thể, LUÔN khai `paths:` trong frontmatter — tránh load toàn cục không cần thiết, tốn context ở mọi session không liên quan.
- Chỉ để rule không có `paths:` (load mọi lúc) cho ràng buộc ảnh hưởng đến mọi quyết định, không riêng 1 loại file nào (vd "luôn dùng TypeScript strict mode").

## Khi sửa `settings.json`/`settings.local.json`

- Đây là JSON thuần — KHÔNG được thêm comment `//` hay `/* */`, file sẽ bị coi là không hợp lệ và có thể không được nạp mà không có cảnh báo rõ ràng.
- Pattern chặn file theo tên (vd bảo mật `.env`) nên dùng bare filename (`Read(.env)`) thay vì anchor path cụ thể (`Read(./.env)`), để khớp được ở mọi độ sâu thư mục.

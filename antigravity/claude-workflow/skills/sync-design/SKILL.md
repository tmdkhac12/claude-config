---
name: sync-design
description: Đối chiếu 1 URL đã clone từ team thiết kế (bằng skill `clone-ui`) với bản source code Next.js/React hiện tại, để phát hiện chính xác team thiết kế đã sửa content/ảnh/layout/animation gì sau feedback ở staging — liệt kê theo từng section để user tự đối chiếu, rồi tự sửa code sau khi được duyệt. Dùng khi user đưa 1 URL kèm ý muốn "check xem trang này đổi gì so với code", "audit lại content trang X", "so sánh site sống với code hiện tại", "team thiết kế vừa sửa lại, xem có gì khác không". Chỉ quét đúng URL được đưa, KHÔNG tự bò xuống các URL con/liên kết nội bộ tìm thấy trên trang. Không dùng để clone 1 trang hoàn toàn mới chưa từng làm (đó là skill `clone-ui`) hay để review chất lượng/bug của code (đó là skill `code-review`).
---

# Đối chiếu design đã sửa với source code hiện tại

Bối cảnh: sau khi `clone-ui` dựng xong 1 trang và deploy lên staging, nhiều người
trong công ty vào xem và feedback. Team thiết kế sửa lại bản public của họ — đôi
khi chỉ đổi vài chữ, đôi khi đổi ảnh, đôi khi đổi hẳn layout hay animation của 1
section. Việc của skill này là tìm ra **chính xác** những gì đã đổi, để việc sửa
lại code sau đó chỉ còn là thao tác nhanh, không phải đọc lại từng dòng của cả
site để mò. Skill này là global, chạy được ở bất kỳ dự án nào — không tự đoán cấu
trúc thư mục hay quy ước riêng của dự án, luôn đọc lại từ Bước 0.

**Nguyên tắc xuyên suốt: đối chiếu trực tiếp URL sống ↔ code hiện tại, không qua
bất kỳ bản chụp/tài liệu trung gian nào** (không dùng lại HTML đã lưu từ lần
clone trước, không dựa vào trí nhớ về lần audit gần nhất). Tài liệu trung gian có
thể đã lỗi thời hoặc không khớp 100% với code thật — chỉ có 2 nguồn duy nhất được
tin: HTML/CSS/JS fetch **ngay lúc chạy skill** và các file trong repo đang mở.

**Yêu cầu độ chính xác cao hơn `clone-ui`**: `clone-ui` sai 1 chi tiết nhỏ thì lần
sau sửa được; skill này mà báo sai (báo có đổi nhưng thực ra không, hoặc bỏ sót
chỗ thật sự đổi) thì user sẽ mất công verify lại thủ công đúng thứ mà skill này
sinh ra để tránh. Vì vậy Bước 3 (verify chéo) là bắt buộc, không được bỏ qua dù
finding "trông có vẻ chắc chắn đúng".

## Bước 0 — Xác định trang đích và dựng lại bản đồ section từ code hiện tại

1. Đọc `GEMINI.md`, `AGENTS.md`, `CLAUDE.md`, `.agents/rules/` / `.claude/rules/` (nếu có) của dự án đang mở để
   biết: bảng Routes, cấu trúc lưu nội dung (`lib/marketing/` hay tương đương),
   quy ước Atomic Design, lệnh verify sau khi sửa code (`npm run typecheck`,
   `npm run lint`, hoặc tương đương ghi trong `package.json`).
2. Từ URL user đưa, khớp với đúng 1 route trong bảng Routes → xác định
   template/organism/file nội dung liên quan tới route đó.
3. **Dựng lại bản đồ section từ chính code hiện tại** (đọc file template — mỗi
   organism nó gọi theo thứ tự chính là 1 section), KHÔNG lấy lại bản đồ section
   từ tài liệu clone cũ (`CLAUDE.local.md`, ADR...) vì tài liệu đó có thể đã lỗi
   thời so với code thật sau nhiều lần sửa tay.
4. Không khớp được route nào (URL không tương ứng trang nào đã clone) → dừng lại,
   hỏi user thay vì đoán bừa.

## Bước 1 — Lấy bản sống mới nhất

**Dùng `curl` qua terminal (`run_command`), KHÔNG dùng tool rút gọn web** — lý do giống hệt `clone-ui`: cần
giữ chính xác thẻ HTML, class, toàn bộ CSS/JS, không chấp nhận bản tóm tắt.

1. `curl -sL "<url>"` lấy HTML thô đúng URL user đưa — **chỉ đúng URL này**,
   không tự theo các link nội bộ tìm thấy trong HTML để quét thêm trang khác.
2. Theo `<link rel="stylesheet">`/`<script src>` để `curl` tiếp CSS/JS liên quan
   (kể cả file dùng chung toàn site như `style.css`/`main.js`).
3. Cùng dấu hiệu SPA/JS-render như `clone-ui` Bước 1 → dừng lại, xin user tự lưu
   HTML đã render (Ctrl+U/Copy outerHTML) nếu gặp phải, không đoán nội dung thiếu.

## Bước 2 — So sánh từng section, đối chiếu trực tiếp với code

Với mỗi section trong bản đồ đã dựng ở Bước 0, đối chiếu đúng 4 khía cạnh — bỏ
sót 1 trong 4 là báo cáo không đầy đủ:

1. **Content**: text hiển thị trong đoạn HTML sống của section đó so với field
   tương ứng trong file nội dung (`lib/marketing/*.ts` hay tương đương). Copy
   verbatim để so, không diễn giải lại rồi so ý.
2. **Ảnh**: `src`/`alt` trong HTML sống so với ảnh đang tham chiếu trong
   component + file thật trong `public/`. Nghi ngờ ảnh cùng đường dẫn nhưng nội
   dung hình đã đổi (design thay file mới cùng tên) → tải cả 2 bản về rồi dùng
   Read để xem trực tiếp và so sánh bằng mắt, đừng chỉ so tên file.
3. **Layout/CSS**: so class/style trong HTML+CSS sống với className hiện tại
   trong component — màu, spacing, breakpoint, số cột, thứ tự phần tử trong
   section đó có đổi không.
4. **Animation**: giống `clone-ui` Bước 4 — kiểm tra cả CSS thuần
   (`transition`/`@keyframes`) LẪN animation điều khiển bằng JS (`data-reveal`,
   `IntersectionObserver`, thư viện scroll-reveal) trong HTML+CSS+JS sống, so
   với cách component hiện tại đang animate section đó.

Trang có từ 2 section trở lên → nên fan-out mỗi section 1 agent chạy song song
(Agent tool, hoặc Workflow nếu user đã bật) thay vì tự đọc tuần tự — vừa nhanh
hơn, vừa mỗi agent giữ phạm vi hẹp (1 section) nên ít lẫn lộn thông tin giữa các
section với nhau.

## Bước 3 — Verify chéo (bắt buộc, không được bỏ qua)

Mỗi khác biệt Bước 2 tìm được, trước khi đưa vào báo cáo cuối phải tự verify độc
lập lại — grep/curl trực tiếp giá trị đó thêm 1 lần trên chính bản HTML/CSS/JS
vừa fetch, không tin thẳng báo cáo của 1 agent hay của chính lượt đọc đầu tiên.
Đây là bước sống còn để đạt yêu cầu "đúng 100%":

- Finding "trông vô lý" hoặc mâu thuẫn với trí nhớ về lần audit trước cũng phải
  verify trước khi loại bỏ — đôi khi finding đúng và chính hiểu biết cũ mới lỗi
  thời (site nguồn có thể đã tự đổi nội dung nhiều lần giữa các lượt audit).
- Loại trừ false positive do khác biệt whitespace/encoding/thứ tự thuộc tính HTML
  không ảnh hưởng gì tới hiển thị — chỉ báo khác biệt có ảnh hưởng thật.

## Bước 4 — Báo cáo theo section, DỪNG LẠI chờ duyệt

Liệt kê **toàn bộ section** theo đúng thứ tự render trên trang, không chỉ liệt kê
phần có đổi:

- Section có thay đổi → nêu rõ **thay đổi CÁI GÌ**: nội dung cũ → nội dung mới
  (verbatim), ảnh nào → ảnh nào, layout/CSS chỗ nào → giá trị đúng, animation
  khác ra sao — kèm `file:dòng` hiện tại trong code để user bấm vào xem ngay.
- Section khớp/không đổi → nêu ngắn gọn 1 dòng xác nhận đã quét và khớp, không
  im lặng bỏ qua — user cần biết đã quét đủ mọi section chứ không chỉ phần tìm
  thấy khác biệt.
- **Dừng lại ở đây chờ user duyệt** — hỏi rõ muốn sửa toàn bộ, sửa 1 vài mục chỉ
  định, hay chỉ dừng ở việc biết thông tin. Không tự ý sang Bước 5 khi chưa có
  xác nhận.

## Bước 5 — Tự sửa sau khi được duyệt

1. Với đúng những mục user đã duyệt: sửa file nội dung/component/asset tương ứng
   đã xác định ở Bước 0–2, giữ nguyên toàn bộ quy ước code của dự án (comment
   tiếng Việt giải thích lý do, không tự thêm abstraction, v.v. — đọc lại
   `GEMINI.md`/`AGENTS.md`/`CLAUDE.md` nếu chưa chắc).
2. Sau khi sửa xong, chạy đúng lệnh verify của dự án đã xác định ở Bước 0
   (`typecheck`/`lint` hoặc tương đương) — không tự ý chạy `dev`/`build` trừ khi
   dự án quy định đó là bước verify chuẩn.
3. Báo lại: mục nào đã sửa, mục nào user chọn bỏ qua (giữ nguyên, không sửa).

## Trước khi báo hoàn thành

Tự hỏi lại: có section nào bị bỏ sót không liệt kê (kể cả section không đổi)? Có
bỏ qua animation điều khiển bằng JS vì chỉ nhìn CSS không? Mỗi finding đưa vào
báo cáo đã thực sự verify chéo ở Bước 3 hay mới chỉ dừng ở lượt đọc đầu tiên? Có
lỡ tự bò sang quét thêm URL con nào ngoài đúng URL user đưa không? Có bỏ qua
checkpoint chờ duyệt ở Bước 4 mà tự sửa luôn không? Nếu có, quay lại làm đúng thứ
tự trước khi báo cho user.

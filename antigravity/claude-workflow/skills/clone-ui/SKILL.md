---
name: clone-ui
description: Clone y hệt 1 trang HTML tĩnh (content, layout, CSS, animation) từ 1 URL do team thiết kế public, cắt thành component theo Atomic Design (mỗi section = 1 organism) rồi ghép vào dự án Next.js đích theo đúng quy ước riêng của dự án đó. Dùng khi user nói "clone giao diện trang này", "clone url [link] về Next.js", "cắt trang này thành component", hoặc đưa 1 link kèm ý muốn đưa layout đó vào code y như thiết kế. Không dùng cho việc thiết kế mới (đó là skill `design`) hay tối ưu SEO sau khi đã clone xong (đó là 1 bước/skill khác, làm riêng sau khi site đã clone xong và được review).
---

# Clone giao diện sang Atomic Design

Bối cảnh: team thiết kế chốt final rồi public HTML lên 1 domain, team tech clone
lại **y hệt** — content, layout, CSS, cả animation — sang Next.js, cắt theo Atomic
Design (atoms → molecules → organisms → templates → pages) để phần tái dùng ở
nhiều trang không bị chép lại. Skill này là global, chạy được ở bất kỳ dự án nào —
vì vậy không tự đoán cấu trúc thư mục hay quy ước riêng của dự án, luôn đọc lại từ
Bước 0.

**Nguyên tắc xuyên suốt cả 7 bước: giống thật, không giống theo trí nhớ.** Mọi giá
trị (màu, spacing, thời gian animation, easing) phải lấy đúng từ CSS/JS gốc đã
fetch được, không tự làm tròn, không đoán theo "nhìn có vẻ giống". Không tìm ra
được giá trị chính xác thì nói rõ đang ước lượng, không âm thầm bịa số.

## Bước 0 — Đọc quy ước của dự án đích

Trước khi đọc bất kỳ HTML nào, đọc `GEMINI.md`, `AGENTS.md`, `CLAUDE.md`, và `.agents/rules/` / `.claude/rules/`
(nếu có) của dự án đang mở để biết:

- Tên thư mục atomic thật (có thể không phải `components/atoms|molecules|organisms|templates` — dự án khác có thể đặt khác).
- Luật phụ thuộc 1 chiều, luật "1 trang 1 template", luật barrel file.
- Cách viết style: Tailwind utility thuần, CSS Module, hay styled-component — clone CSS phải ra đúng hình thức này, không tự đổi cách viết style của dự án.
- Luật thêm dependency (hầu hết dự án đều có luật "không tự thêm tuỳ tiện, phải nêu lý do") — quan trọng cho Bước 4 khi gặp animation phức tạp.
- Framework version cụ thể (Next.js 13/14/15/16 có khác nhau về App Router, `next/font`, route convention) — đọc `package.json` để biết chắc, không suy từ ký ức.

Không tìm thấy quy ước rõ ràng nào (dự án mới, chưa có `GEMINI.md`/`AGENTS.md`/`CLAUDE.md`) → hỏi user
trước khi tự quyết cấu trúc, đừng bịa ra 1 cấu trúc atomic mặc định rồi áp đặt.

## Bước 1 — Lấy nguồn HTML/CSS/JS thô

**Dùng `curl` qua terminal (`run_command`), KHÔNG dùng tool rút gọn web.** Các tool tóm tắt trang web rút gọn nội dung thành dạng
tóm tắt/markdown để tiết kiệm context — mất chính xác thẻ HTML, class, và toàn bộ
CSS/JS. Yêu cầu "giống y hệt" không chấp nhận được sự rút gọn đó.

1. `curl -sL "<url>" -o /tmp/page.html` — lấy HTML thô, đúng như Ctrl+U.
2. Đọc file, tìm mọi `<link rel="stylesheet" href="...">` và `<script src="...">`,
   `curl` lấy tiếp từng file đó (resolve URL tương đối theo domain gốc).
3. Gộp cả `<style>` nội tuyến trong HTML vào tập CSS đang có.
4. **Kiểm tra dấu hiệu SPA/JS-render trước khi đi tiếp**: `<body>` gần như rỗng,
   chỉ có 1 `<div id="root">`/`<div id="app">` không có text con, hoặc phần lớn nội
   dung nằm trong `<script type="application/json">` — nếu thấy, **dừng lại**, báo
   user, xin họ tự mở trang, Ctrl+U (hoặc dùng DevTools → Elements → Copy outerHTML
   sau khi trang đã render xong) lưu file rồi đưa lại đường dẫn file đó. Không tự
   đoán nội dung bị thiếu.
5. Ghi chú lại toàn bộ ảnh (`<img src>`, `background-image` trong CSS) và
   `@font-face`/link Google Fonts gặp được — cần ở Bước 5.

## Bước 2 — Cấu hình Tailwind toàn cục (chỉ khi dự án chưa có)

Chạy đúng 1 lần cho cả dự án, không lặp lại mỗi khi clone thêm 1 trang khác của
cùng site đó.

1. Đọc file CSS toàn cục hiện tại của dự án đích (`globals.css` hoặc tương đương).
   Có sẵn khối tương đương `@theme` (Tailwind v4) hoặc `tailwind.config` (v3) với
   token màu/font chưa?
2. **Chưa có** → trích từ CSS gốc đã fetch ở Bước 1: font-family thật (kèm trọng số
   — weight nào thực sự được dùng trong trang, đừng import cả 9 weight nếu trang
   chỉ dùng 3), bảng màu (brand color, semantic color như success/error/warning nếu
   có), radius, shadow hay dùng lại nhiều lần. Viết thành token dùng chung, đặt tên
   theo vai trò (`--color-brand`, `--color-text-muted`) không đặt theo giá trị hex.
3. **Đã có sẵn** (dự án đã từng clone trang khác trước) → chỉ bổ sung token còn
   thiếu, **không ghi đè** token đã tồn tại — trang đã clone trước có thể đang phụ
   thuộc giá trị cũ.
4. Font ngoài: nếu là Google Fonts, chuyển sang `next/font/google`
   thay vì để nguyên `<link>` — giữ đúng subset và đúng bộ
   weight đã xác định ở bước 2.

## Bước 3 — Dựng bản đồ section, DỪNG LẠI chờ duyệt

Đây là checkpoint quan trọng nhất — sai ở đây thì toàn bộ cây component sinh ra
sau đó đều sai theo.

1. Đọc toàn bộ HTML đã fetch, chia thành các section theo đúng thứ tự xuất hiện
   trên trang (Header, Hero, Feature list, Testimonial, Pricing, CTA, Footer...).
2. Đặt tên rõ nghĩa theo **vai trò nội dung** cho mỗi section (`HeroBanner`,
   `PricingTable`), không đặt theo class CSS mơ hồ của bản gốc (`.sec2`, `.wrap-b`).
3. `Glob`/`Grep` thư mục organism hiện có của dự án đích — nếu đang clone trang thứ
   2+ của cùng 1 site, kiểm tra Header/Footer/component lặp đã tồn tại chưa để đề
   xuất tái dùng thay vì tạo bản mới trùng lặp.
4. Xuất ra **1 danh sách text** (chưa viết code gì cả):
   `<thứ tự>. <tên section trên trang> → <tên organism dự kiến> → <tạo mới | tái dùng OrganismX có sẵn>`.
5. Đưa danh sách này cho user, hỏi rõ có cần đổi tên/gộp/tách section nào không.
   **Không sang Bước 4 khi chưa có xác nhận.**

## Bước 4 — Trích CSS & animation cho từng section đã duyệt

Với mỗi section đã chốt ở Bước 3:

**Giá trị tĩnh**: lấy đúng số từ CSS gốc cho màu, spacing, font-size, breakpoint —
map vào token đã dựng ở Bước 2 nếu khớp, giữ nguyên số thật (không tự làm tròn)
nếu không khớp token nào.

**Animation & interaction — bắt buộc kiểm tra đủ 3 loại, đừng chỉ nhìn CSS:**

1. **Transition/hover thuần CSS** (hover lift của card, đổi màu khi hover, focus
   ring) — nằm ngay trong CSS đã fetch, copy verbatim `transform`/`box-shadow`/
   `transition-duration`/easing, không đoán số.
2. **`@keyframes`** đã khai báo trong CSS gốc — copy verbatim, giữ tên hoặc đổi tên
   rõ nghĩa hơn nếu bản gốc đặt tên mơ hồ, nhưng giữ nguyên timing/easing/giá trị.
3. **Scroll-reveal hoặc animation điều khiển bằng JS** — phần dễ bị bỏ sót nhất vì
   không nằm trong CSS. Quét các file JS đã fetch ở Bước 1 tìm dấu hiệu:
   - Thư viện quen: `data-aos` (AOS), `ScrollTrigger`/`gsap` (GSAP), `wow.js`,
     `ScrollReveal()`, `data-scroll` (Locomotive Scroll), `Motion`/`framer-motion`.
   - Tự viết tay: `new IntersectionObserver(...)` thêm/bớt 1 class khi phần tử vào
     viewport, thường đi kèm CSS `opacity`/`transform` ở trạng thái ẩn và trạng
     thái hiện.
   - Ghi lại đúng: khoảng cách trượt (bao nhiêu px), thời gian, easing, điểm kích
     hoạt (threshold/offset khi nào bắt đầu chạy), có lặp lại mỗi lần cuộn qua hay
     chỉ chạy 1 lần.
4. **Không tự thêm dependency animation mới** (AOS/GSAP/Framer Motion...) trừ khi
   `package.json` của dự án đích đã có sẵn — tái tạo hiệu ứng bằng `@keyframes`
   CSS thuần + `IntersectionObserver` viết tay trong component client. Nếu hiệu ứng
   gốc thật sự phức tạp tới mức không tái tạo được bằng CSS/observer thuần (timeline
   nhiều bước, scrub theo % cuộn), báo rõ cho user và hỏi có đồng ý thêm dependency
   tương ứng không — đừng tự thêm rồi giải thích sau.

## Bước 5 — Sinh component theo Atomic Design đã duyệt

1. Theo đúng bản đồ đã duyệt ở Bước 3: mỗi section → 1 organism trong đúng thư mục
   đã xác định ở Bước 0.
2. **Không tách atom/molecule sớm.** Viết thẳng vào organism trước; chỉ rút xuống
   molecule/atom khi có ≥2 organism thực sự lặp lại cùng 1 khối UI (button, badge,
   input) — ba dòng JSX giống nhau vẫn tốt hơn một abstraction sinh non.
3. Template mới ghép các organism theo đúng thứ tự xuất hiện trên trang gốc, tỉ lệ
   1:1 với trang — không dùng lại template của trang khác.
4. Animation từ Bước 4: hiệu ứng CSS thuần (`@keyframes`, `transition`) viết vào
   đúng nơi dự án đích quy định (file CSS toàn cục nếu utility class không đủ diễn
   đạt). Scroll-
   reveal cần `IntersectionObserver` thì tách 1 component/hook client riêng, không
   nhúng side-effect DOM thẳng vào organism nếu dự án đích có quy ước tách riêng.
5. **Ảnh/font ghi chú ở Bước 1 — tải về, đặt đúng thư mục, nén nếu quá nặng:**
   - **Vị trí lưu — chia theo route, không dồn chung 1 thư mục phẳng.** Ảnh nội dung
     riêng của 1 trang nằm trong `public/<route-segment>/` trùng khớp URL của trang
     đó (`public/home/` cho `/`, `public/blog/` cho `/blog`, `public/pricing/` cho
     `/pricing`...). Ảnh dùng lại ở
     NHIỀU trang (logo thương hiệu, badge thanh toán/bảo mật, icon lặp ở header/
     footer) gom hết vào 1 thư mục dùng chung duy nhất, ví dụ `public/logo/` —
     không nhân bản cùng 1 file vào từng thư mục trang.
   - **Đặt tên file mô tả nội dung**, kebab-case, không đặt theo số thứ tự vô nghĩa:
     `hero-jet-bridge-sunlit.jpg` chứ không phải `img1.jpg` hay `photo-01.jpg`.
   - **Giữ định dạng gốc cho ảnh cần nền trong suốt** (`.png`, `.svg` — logo/icon/
     badge) — không ép chúng thành `.jpg` vì mất kênh alpha. Ảnh chụp/photo không
     cần trong suốt thì giữ đúng định dạng gốc đã tải về, không tự đổi định dạng chỉ
     để "cho đồng bộ" khi không thuộc diện phải nén ở mục dưới.
   - **Rule nén bắt buộc**: sau khi tải 1 ảnh về, kiểm tra dung lượng file THẬT (vd
     `ls -la`), không đoán theo cảm quan. Nếu ảnh là `.png` **và** dung lượng
     ≥ 500KB → nén thành `.webp` chất lượng 95, thay thế hẳn file `.png` gốc (xoá đi,
     không giữ song song 2 bản trùng nội dung trong `public/`), và đổi phần mở rộng
     trong MỌI chỗ tham chiếu (`<Image src="...">`, `background-image`, v.v.) sang
     `.webp`. Ảnh `.jpg`/`.svg`, hoặc `.png` dưới 500KB, giữ nguyên — không nén.
     - **Công cụ nén, kiểm tra theo thứ tự**: (1) `sharp` đã có sẵn trong
       `node_modules` của dự án đích hay chưa — đa số dự án Next.js đã có sẵn vì
       chính Next dùng nó để tối ưu ảnh, xác nhận bằng
       `node -e "require.resolve('sharp')"` chạy trong thư mục dự án (không cần
       thêm dependency mới nếu lệnh này chạy được); (2) không có, tìm binary
       `cwebp` sẵn trong PATH; (3) không có cả hai → báo rõ cho user, hỏi có đồng ý
       cài `sharp` làm devDependency không (đúng luật "hỏi trước khi thêm
       dependency" đã đọc ở Bước 0) — TUYỆT ĐỐI không tự ý cài rồi báo sau.
     - Lệnh mẫu khi có `sharp` (chạy qua `run_command`, trong thư mục dự án):
       ```
       node -e "require('sharp')('<path>.png').webp({quality:95}).toFile('<path>.webp')"
       ```
   - Font: Google Fonts xử lý theo Bước 2 (`next/font/google`), không tự tải file
     font thủ công vào `public/`.
   - Đổi mọi tham chiếu ảnh trong component sang đường dẫn nội bộ vừa lưu — không
     giữ URL trỏ thẳng ra domain của team thiết kế (domain đó có thể tắt bất cứ lúc
     nào).
6. Page (`app/.../page.tsx` hoặc tương đương) chỉ gọi đúng 1 template, không viết
   thẻ HTML trực tiếp, không nhúng business logic.

## Bước 6 — Báo cáo & checklist tự kiểm tra

**Không tự chạy `npm run dev`/`build`** — user tự chạy và kiểm tra bằng mắt.

Báo lại:
- Danh sách file đã tạo/sửa, theo tầng atomic (atoms → ... → page).
- Token mới đã thêm ở Bước 2 (nếu có), và lý do không tái dùng token có sẵn.
- Asset đã tải về (ảnh, font) và đường dẫn mới; ảnh nào đã bị nén `.png` → `.webp`
  theo rule ở Bước 5 (kèm dung lượng trước/sau nếu có).
- 1 checklist cụ thể để user tự đối chiếu, tách riêng phần layout/content và phần
  animation — ví dụ: "Section Hero: heading, sub-heading, 2 nút CTA đúng thứ tự và
  đúng chữ" và riêng "Section Pricing: card phải nhấc lên đúng khoảng cách + đổi
  shadow khi hover, đúng thời gian chuyển động" / "Section Feature: mờ dần + trượt
  lên khi cuộn tới, chỉ chạy 1 lần".
- Bất kỳ chỗ nào ở Bước 4 phải ước lượng vì không lấy được giá trị chính xác — nêu
  rõ để user tự verify lại bằng DevTools nếu cần độ chính xác cao hơn.

## Trước khi báo hoàn thành

Tự hỏi lại: có bước nào ở trên bị bỏ qua vì "trông có vẻ đơn giản" không — đặc
biệt là animation JS (dễ bị quét sót nhất vì không nằm trong CSS), và checkpoint ở
Bước 3 (có thật sự dừng lại chờ duyệt, hay đã tự chạy tiếp luôn)? Nếu có, quay lại
làm đúng thứ tự trước khi báo cho user.

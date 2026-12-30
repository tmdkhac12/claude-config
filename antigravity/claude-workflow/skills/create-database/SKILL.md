---
name: create-database
description: Thiết kế database từ đầu (greenfield) cho 1 domain nghiệp vụ hoàn toàn mới - chưa có bảng nào, hoặc cần thêm 1 cụm bảng lớn liên quan chặt với nhau (không phải chỉ 1 bảng lẻ). Đi qua 5 giai đoạn với cổng duyệt giữa mỗi giai đoạn: (1) mô hình hoá thực thể + quan hệ bằng ngôn ngữ thường, kiểu OOP (entity = class, quan hệ = association/composition), CHƯA có cột nào, sơ đồ vẽ bằng mũi tên text thường (không dùng cú pháp mermaid); (2) thiết kế cột + kiểu dữ liệu + ràng buộc cho từng thực thể theo dạng bullet kèm 1 ví dụ dòng dữ liệu thật dạng JSON ngay dưới mỗi bảng, áp checklist chống phải sửa tên/kiểu cột về sau; (3) diễn dữ liệu thật qua từng bảng theo 2-3 tình huống nghiệp vụ cụ thể + đối chiếu từng API/query dự kiến sẽ cần, phát hiện thiếu sót TRƯỚC khi sinh code; (4) sinh migration/schema code thật theo đúng convention của dự án; (5) xuất code DBML cho dbdiagram.io để user copy-paste xem sơ đồ trực quan. Dùng khi user nói "thiết kế database cho X", "tạo db từ đầu cho tính năng Y", "phân tích nghiệp vụ ra bảng", hoặc mô tả 1 domain nghiệp vụ mới muốn lưu trữ mà chưa có bảng nào cho nó. KHÁC `plan-feature` (skill đó giả định DB ĐÃ CÓ SẴN, giai đoạn 1a chỉ khảo sát rồi gợi ý tính năng dựa trên dữ liệu có sẵn, không tự tạo bảng mới) - nếu DB đã tồn tại và chỉ cần thêm 1-2 cột hay 1 bảng phụ nhỏ vào domain đã có, dùng `plan-feature` là đủ, không cần skill này.
---

# Thiết kế database từ đầu (greenfield)

Mục tiêu: 1 DB chạy ổn định lâu dài, về sau chỉ cần thêm bảng mới chứ không phải đổi tên hay đổi
kiểu dữ liệu của cột đã có. Nền tảng: **hiểu OOP thì thiết kế được DB, vì DB chỉ là kho lưu dữ
liệu**. Nguyên tắc: bảng chuẩn cũng là **class chuẩn**, không hơn không kém.

## Nguyên tắc gốc: DB = OOP đổi tên

Ánh xạ trực tiếp, không phải ẩn dụ:

- `Entity` (thực thể nghiệp vụ, ví dụ Booking, Guest, Service) → **class**.
- `1 dòng dữ liệu` (row) → **1 object** của class đó.
- `Cột` (column) → **thuộc tính** (property) của class.
- `Khoá ngoại` (foreign key) → **tham chiếu tới object khác** (composition/aggregation).
- `Bảng nối` (junction table, cho quan hệ N-N) → **danh sách các cặp association**, y hệt việc
  1 class có 1 mảng chứa nhiều instance của class khác.
- `Ràng buộc` (constraint: NOT NULL, UNIQUE, CHECK) → **encapsulation**: bảng tự bảo vệ tính
  đúng đắn của dữ liệu, không phó mặc hết cho code tầng ứng dụng.

Nguyên nhân DB "cứ phải sửa liên tục" gần như luôn quy về 1 trong 2 lỗi: **đặt tên cột / chọn
kiểu dữ liệu trước khi hiểu hết ý nghĩa nghiệp vụ thật của nó**, hoặc **chưa từng diễn dữ liệu
thật qua bảng trước khi coi là xong** nên thiếu sót chỉ lộ ra giữa chừng lúc code, buộc phải
sửa lại tên/kiểu đã trót tạo. Skill này ép đi chậm, đúng thứ tự, để tránh đúng 2 lỗi đó.

**Nguyên tắc xuyên suốt: dừng lại chờ duyệt ở cuối MỖI giai đoạn, không tự động chạy tiếp sang
giai đoạn kế.** Sinh SQL/migration trước khi entity + quan hệ được duyệt là nguyên nhân trực
tiếp của việc phải ALTER TABLE đổi tên/đổi kiểu về sau - đúng thứ user đang muốn tránh.

## Giai đoạn 1 — Mô hình hoá thực thể + quan hệ (chưa có cột nào)

1. Đọc yêu cầu nghiệp vụ (PRD hoặc mô tả tự nhiên). Nếu yêu cầu còn mơ hồ/thiếu case rõ ràng,
   gom các điểm chưa rõ và hỏi user một lượt bằng `ask_question` trước khi mô hình hoá (cần
   soát sâu hơn thì đề xuất user chạy `/grill-me`) - mô hình dựng trên yêu cầu mơ hồ là nguồn
   gốc trực tiếp của việc phải sửa lại sau.
2. Gạch ra danh sách **thực thể** (entity): mỗi thực thể là 1 danh từ nghiệp vụ trung tâm, viết
   theo khuôn `**<TênThựcThể>** — <1 câu định nghĩa bằng nghiệp vụ, không nhắc cột nào>`. Coi
   đây đúng là lúc liệt kê class, chưa liệt kê property.
3. Với MỌI cặp thực thể có liên quan tới nhau, xác định quan hệ theo khuôn:
   `<ThựcThểA> — <1-1 / 1-N / N-N> — <ThựcThểB>: <lý do nghiệp vụ bằng 1 câu>`.
   - Quan hệ N-N BẮT BUỘC phải sinh ra 1 thực thể bảng-nối riêng ngay ở bước này (đặt tên
     luôn), không để ngầm định rồi phát hiện thiếu ở giai đoạn sau.
   - Với quan hệ 1-N, nói rõ chiều nào giữ khoá ngoại (thường là chiều "N").
4. Vẽ sơ đồ ở mức thực thể bằng **mũi tên text thường trong 1 code block**, KHÔNG dùng cú pháp
   mermaid (`erDiagram`... đọc thô rất khó, không trực quan bằng nhìn mũi tên thật) - mỗi quan hệ
   1 dòng, theo khuôn `TênA ──1:N──> TênB` (hoặc `──N:N──>` kèm ghi chú tên bảng nối trong ngoặc
   ngay sau, ví dụ `Reservation ──N:N──> Table (qua bảng nối ReservationTable)`). CHƯA liệt kê cột
   nào trong sơ đồ này.
5. **Cổng duyệt**: dừng lại, hỏi user xác nhận đúng danh sách thực thể + quan hệ, đặc biệt hỏi
   thẳng "có thực thể nào bị thiếu không, có quan hệ nào ghi sai chiều/sai lực lượng (1-N hay
   N-N) không". Không sang Giai đoạn 2 khi chưa được xác nhận - sai sót ở tầng quan hệ mà lọt
   qua giai đoạn này gần như chắc chắn thành việc phải sửa cột/bảng về sau.

## Giai đoạn 2 — Cột, kiểu dữ liệu, ràng buộc (chống phải sửa lại sau)

1. Với mỗi thực thể đã duyệt, liệt kê từng cột theo dạng bullet (KHÔNG dồn chung 1 dòng cách nhau
   bằng dấu chấm giữa `·`, mỗi cột 1 dòng riêng để dễ đọc):
   `- \`tên_cột\` (KIỂU DỮ LIỆU, ràng buộc): ý nghĩa nghiệp vụ - lý do chọn kiểu này`. Phần "lý do
   chọn kiểu" không phải thủ tục - đây là chỗ soát checklist bên dưới. Với FK, ghi rõ
   `FK → TênBảngCha.id`; với cột thuộc khoá chính kép (bảng nối), ghi thêm `thuộc PK kép`.
2. Ngay sau danh sách cột của MỖI bảng, thêm 1 khối ```json chứa 1 ví dụ dòng dữ liệu thật, giá
   trị cụ thể hợp lý theo nghiệp vụ (KHÔNG dùng placeholder kiểu "abc"/"123") - để user hình dung
   trực quan ngay tại đây, không phải đợi tới Giai đoạn 3 mới thấy ví dụ đầu tiên. Ví dụ của các
   bảng có FK nên dùng chung 1 bộ ID nhất quán xuyên suốt (cùng 1 khách hàng, cùng 1 đơn...), để
   Giai đoạn 3 tái sử dụng lại đúng bộ dữ liệu này khi mở rộng thành tình huống đầy đủ, không phải
   bịa ra bộ ID mới không liên quan.
3. **Checklist chống-phải-sửa-sau** (soát từng cột, không bỏ qua):
   - Tiền/số lượng có phần thập phân → kiểu số thập phân chính xác (`DECIMAL`/`NUMERIC`),
     KHÔNG `FLOAT`/`DOUBLE` (sai số làm range tổng tiền lệch dần theo thời gian, không sửa được
     bằng đổi tên cột mà phải viết lại toàn bộ phép tính).
   - Giá trị dạng "trạng thái" mà nghiệp vụ có khả năng thêm giá trị mới trong tương lai (status,
     loại dịch vụ, loại thanh toán...) → dùng bảng lookup riêng hoặc cột chuỗi có validate ở tầng
     ứng dụng, KHÔNG dùng kiểu `ENUM` cứng của DB (thêm 1 giá trị mới vào ENUM đòi ALTER TABLE -
     đúng kiểu "chỉnh sửa liên tục" mà user đang muốn tránh). Chỉ dùng ENUM khi chắc chắn 100%
     tập giá trị đó KHÔNG BAO GIỜ đổi (ví dụ giới tính sinh học 2 giá trị cố định theo luật).
   - Ngày giờ có ý nghĩa xuyên múi giờ (giờ chuyến bay, giờ hẹn quốc tế...) → lưu kèm timezone
     hoặc chuẩn hoá UTC + múi giờ hiển thị riêng, không lưu giờ địa phương trần trụi.
   - Độ dài chuỗi (`VARCHAR(n)`) → chọn `n` dựa trên **giá trị thật lớn nhất có thể xảy ra**
     (tra cứu hoặc hỏi user), không đoán số tròn "cho chắc".
   - Boolean → dùng kiểu boolean thật (hoặc TINYINT(1) theo đúng convention DB đang dùng) chứ
     không lẫn lộn giữa số 0/1 và chuỗi "yes"/"no" giữa các bảng khác nhau trong cùng schema.
   - NULL hay NOT NULL phải có lý do nghiệp vụ rõ ràng ("chưa thanh toán thì payment_id NULL
     được"), không mặc định NULLABLE cho mọi cột "để sau này linh hoạt" - NULL tràn lan là dấu
     hiệu chưa hiểu hết nghiệp vụ, không phải sự linh hoạt.
   - Với mỗi cột hoặc tổ hợp cột không cho phép trùng nhau về nghiệp vụ (mã đơn, email khách,
     cặp `booking_id`+`service_id` trong bảng nối...), gắn `UNIQUE` tường minh ngay ở đây - đừng
     để tầng ứng dụng tự check trùng bằng `SELECT` trước khi `INSERT`, vì đó là race condition
     chứ không phải ràng buộc thật.
4. **Single Responsibility mỗi bảng**: soát lại từng thực thể, tự hỏi "bảng này có đang gánh
   nhiều hơn 1 khái niệm nghiệp vụ không" (ví dụ vừa lưu thông tin khách vừa lưu thông tin thanh
   toán vừa lưu trạng thái đơn). Nếu có, tách thành bảng riêng ngay ở đây - quay lại sửa danh
   sách thực thể của Giai đoạn 1 nếu cần, đừng để 1 bảng kiêm nhiệm rồi tự nhủ "gộp cho gọn".
5. **Chuẩn hoá (normalization)**: rà lại toàn bộ cột vừa liệt kê, tìm dữ liệu nào bị LẶP Ở NHIỀU
   BẢNG mà lẽ ra chỉ nên lưu đúng 1 nơi rồi tham chiếu qua khoá ngoại (ví dụ tên sân bay lưu
   thẳng trong bảng booking thay vì `airport_id` trỏ sang bảng airports). Dữ liệu trùng lặp là
   nguyên nhân trực tiếp của lỗi lệch dữ liệu khi update 1 chỗ quên chỗ khác.
6. **Từ điển đặt tên thống nhất** (naming dictionary): trước khi chốt, liệt kê nhanh các khái
   niệm lặp lại xuyên nhiều bảng (số tiền, thời điểm tạo, thời điểm cập nhật, trạng thái, khoá
   ngoại...) và CHỐT ĐÚNG 1 tên gọi cho mỗi khái niệm, dùng xuyên suốt mọi bảng (luôn `amount`
   không lúc `price` lúc `cost` lúc `total`; luôn `created_at`/`updated_at`; khoá ngoại luôn hậu
   tố `_id`). Từ vựng không nhất quán là nguồn phổ biến của việc phải rename cột về sau khi
   nhận ra 2 bảng đang gọi cùng 1 khái niệm bằng 2 tên khác nhau.
7. **Cổng duyệt**: dừng lại, đưa toàn bộ danh sách bảng + cột + ví dụ JSON + lý do chọn kiểu cho
   user duyệt, hỏi thẳng có cột nào thiếu, cột nào sai kiểu theo checklist trên không. Không sinh
   migration khi chưa được duyệt ở bước này.

## Giai đoạn 3 — Diễn dữ liệu thật (bắt lỗi trước khi có code, không phải sau)

Đây là bước quyết định DB có "chạy ổn định không cần sửa" hay không - **không được bỏ qua dù
schema ở Giai đoạn 2 nhìn có vẻ đã ổn**.

1. Chọn 2-3 tình huống nghiệp vụ CÓ THẬT, càng khác nhau càng tốt (case đơn giản nhất, case có
   nhiều quan hệ N-N cùng lúc, case có huỷ/hoàn/sửa giữa chừng nếu nghiệp vụ có).
2. Với mỗi tình huống, tự tay điền dữ liệu mẫu cụ thể (không phải kiểu trừu tượng "abc", "123")
   vào TỪNG bảng liên quan, theo đúng thứ tự quan hệ (bảng gốc trước, bảng phụ thuộc sau) - viết
   ra thành ví dụ INSERT hoặc bảng dữ liệu mẫu để user nhìn thấy trực quan.
3. Khi điền, chủ động tự hỏi ở MỖI bảng: "bảng này có đủ cột để chứa hết dữ liệu của tình huống
   này chưa, có cột nào thừa không dùng tới trong cả 3 tình huống không".
4. Riêng với tình huống có huỷ/hoàn/sửa giữa chừng: tự hỏi thẳng 3 câu, không được bỏ qua - "dữ
   liệu cũ có bị mất/bị ghi đè không", "tiền hoàn (nếu có) lưu ở đâu, có tách khỏi số tiền gốc
   không", "sửa đơn sau khi đã thanh toán thì lịch sử trạng thái/giá cũ có còn truy lại được
   không hay bị mất". Nếu 1 trong 3 câu chưa trả lời được bằng schema hiện tại, đó là thiếu bảng
   (thường là bảng lưu lịch sử/log riêng), quay lại Giai đoạn 1 bổ sung, không vặn schema hiện
   có cho vừa.
5. Đối chiếu với danh sách API/query dự kiến ứng dụng sẽ cần (nếu đã có từ `plan-feature` Giai
   đoạn 3, dùng lại contract đó; nếu chưa, tự liệt kê nhanh 3-5 truy vấn quan trọng nhất ứng
   dụng chắc chắn cần). Với mỗi truy vấn, tự hỏi: "lấy đúng dữ liệu này có cần JOIN quá nhiều
   bảng không (quá 3-4 bảng cho 1 màn hình đơn giản là dấu hiệu mô hình sai từ Giai đoạn 1)".
6. Nếu phát hiện thiếu cột, sai kiểu, hoặc quan hệ sai ở bước này: **quay lại Giai đoạn 1 hoặc
   2 sửa ngay, đừng vá tạm ở Giai đoạn 4**. Sửa ở đây là sửa trên giấy, miễn phí; sửa sau khi
   đã có migration chạy thật là ALTER TABLE tốn kém - đúng thứ đang cố tránh.
7. **Cổng duyệt**: dừng lại, trình bày các ví dụ dữ liệu đã điền cho user xem trực quan, hỏi có
   khớp đúng tưởng tượng của user về nghiệp vụ không trước khi sinh code thật.

## Giai đoạn 4 — Sinh schema/migration thật

1. Đọc convention thật của dự án hiện tại trước khi viết (đọc `GEMINI.md`/`AGENTS.md`/`CLAUDE.md` nếu có, hoặc file
   schema/migration có sẵn để bắt chước đúng phong cách: ví dụ dự án WordPress dùng
   `Db/Schema.php` + tăng `Schema::VERSION` cho `Migrations` chạy `dbDelta`, dự án khác có thể
   dùng ORM riêng - không áp cứng 1 khuôn cho mọi dự án).
2. Sinh đúng những gì đã duyệt ở Giai đoạn 1-3, không tự ý thêm bảng/cột "phòng xa" ngoài phạm
   vi đã duyệt.
3. Báo lại: đã tạo bao nhiêu bảng, bảng nào thuộc tầng nào theo quan hệ (tầng 1 độc lập, tầng 2
   nối 2 thực thể, tầng 3 nối tiếp từ tầng 2...), và nhắc lại từ điển đặt tên đã chốt ở Giai
   đoạn 2 để lần thêm bảng sau (tính năng mới, không phải sửa bảng cũ) vẫn theo đúng từ vựng đó.

## Giai đoạn 5 — Xuất code DBML cho dbdiagram.io

Xuất thêm 1 khối code DBML (cú pháp của https://dbdiagram.io) để user copy-paste trực tiếp vào
đó xem sơ đồ trực quan, không cần tự vẽ tay. Làm ngay sau Giai đoạn 4 nếu đã sinh schema thật;
nếu user chỉ muốn dừng ở mức thiết kế (chưa sinh code thật), vẫn có thể xuất DBML ngay sau khi
Giai đoạn 3 được duyệt, vì DBML chỉ mô tả cấu trúc chứ không phải code chạy thật.

1. Với mỗi bảng, viết theo cú pháp DBML `Table <tên_bảng> { <cột> <kiểu> [ràng buộc] ... }` -
   ánh xạ đúng kiểu dữ liệu/ràng buộc đã chốt ở Giai đoạn 2: `NOT NULL` → `not null`, `UNIQUE` →
   `unique`, PK tự tăng → `pk, increment`, có `DEFAULT` → `default: <giá trị>`.
2. Với bảng nối có khoá chính kép (composite PK, ví dụ `ReservationTable`), dùng khối
   `indexes { (cột1, cột2) [pk] }` bên trong `Table {}` - KHÔNG gắn `pk` riêng lẻ lên từng cột,
   vì DBML sẽ hiểu nhầm thành 2 khoá chính độc lập của 2 bảng khác nhau thay vì 1 khoá kép.
3. Với MỖI quan hệ khoá ngoại đã xác định ở Giai đoạn 1, thêm 1 dòng riêng ở cuối, theo khuôn
   `Ref: <bảng_con>.<cột_fk> > <bảng_cha>.id` - viết `Ref` ở NGOÀI mọi khối `Table {}`, không
   trộn vào bên trong để tránh sai cú pháp.
4. Đặt TOÀN BỘ output (mọi `Table` + mọi `Ref`) trong ĐÚNG 1 code block ```dbml duy nhất, để
   user copy 1 lần dán thẳng vào dbdiagram.io - không tách rời thành nhiều block nhỏ theo từng
   bảng.
5. Đây là bước XUẤT ĐỊNH DẠNG thuần tuý, không phải bước thiết kế thêm - không tự ý thêm/bớt
   bảng, cột, hay đổi kiểu dữ liệu so với những gì đã duyệt ở Giai đoạn 2-4.

## Trước khi báo hoàn thành mỗi giai đoạn

Tự hỏi lại: giai đoạn này có lỡ sinh cột hoặc SQL nào trước khi entity + quan hệ được duyệt
không? Giai đoạn 1 có lỡ dùng cú pháp mermaid thay vì mũi tên text không? Giai đoạn 2 có bảng
nào thiếu ví dụ JSON, hoặc checklist kiểu dữ liệu bị bỏ qua cột nào không? Giai đoạn 3 có bị lược
bớt xuống còn 1 tình huống thay vì 2-3 không? Có quan hệ N-N nào bị quên tạo bảng nối không? Có
2 bảng nào đang gọi cùng 1 khái niệm bằng 2 tên khác nhau (vi phạm từ điển đặt tên) không? Ở
Giai đoạn 5, code DBML có tự ý thêm/bớt bảng-cột so với đã duyệt không, bảng nối có dùng đúng
`indexes { (...) [pk] }` thay vì gắn `pk` riêng lẻ từng cột không? Nếu có, sửa lại trước khi đưa
cho user, đừng đợi phát hiện lúc code chạy thật rồi mới sửa.

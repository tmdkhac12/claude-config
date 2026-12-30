---
name: plan-feature
description: Lập kế hoạch 1 feature fullstack từ mô tả tự nhiên (có thể chỉ nói chung như "làm 1 cái dashboard cho ops team"), đi qua đúng 4 giai đoạn với cổng duyệt giữa mỗi giai đoạn - không tự chạy liên tục hết 4 giai đoạn. Giai đoạn 1a khảo sát DB thật rồi gợi ý danh sách tính năng khả thi bằng ngôn ngữ thường, đánh dấu rõ tính năng nào cần dữ liệu DB chưa có để hỏi lại trước khi làm, không tự ý thêm bảng/cột mới. Giai đoạn 1b thiết kế section UI + nội dung từng phần cho các tính năng đã chọn, hoàn toàn bằng ngôn ngữ thường, không dùng thuật ngữ kỹ thuật. Giai đoạn 2 implement UI + mock data theo đúng thiết kế đã duyệt. Giai đoạn 3 đề xuất API contract rút thẳng từ TypeScript interface đã viết ở Giai đoạn 2, kèm mock request/response chú thích ngay trong code block (mỗi field nói rõ dùng cho section/cột nào, để làm gì), và ghi rõ mỗi endpoint phục vụ section nào + trigger khi nào. Giai đoạn 4 implement backend khớp đúng contract đã duyệt. Dùng khi user mô tả 1 feature mới cần cả frontend và backend (dashboard, màn quản lý, CRUD...) mà chưa biết bắt đầu từ đâu.
---

# Lập kế hoạch 1 feature fullstack

Bối cảnh: schema có thể có hàng chục bảng, mỗi bảng hàng chục cột, không ai nhớ hết. Khi bắt
đầu từ DB, rất khó **hình dung UI cần hiển thị gì trước khi biết DB có gì** - đây là chiều
nhân-quả BỊ ĐẢO. DB chỉ có nhiệm vụ phục vụ UI đã quyết định
cần, không phải ngược lại. Skill này ép đi đúng chiều: chốt UI cần gì bằng ngôn ngữ thường
trước, rồi mới tra DB xem lấy dữ liệu đó từ đâu, rồi mới viết backend khớp đúng cái đã chốt.

**Nguyên tắc xuyên suốt: dừng lại chờ duyệt ở cuối MỖI giai đoạn, không tự động chạy tiếp
sang giai đoạn kế.** Nếu tự chạy liên tục, user sẽ nhận 1 khối lớn khó chỉnh, mất hết lợi ích
của việc tách giai đoạn.

## Giai đoạn 1a — Khảo sát DB, gợi ý tính năng

1. Đọc schema DB thật (Schema.php hay tương đương) và các ghi chú dự án hiện có (`my-note.md`
   hay tương đương) TRƯỚC khi gợi ý bất kỳ tính năng nào. Không suy đoán dữ liệu có sẵn hay
   không.
2. Với yêu cầu mơ hồ (kiểu "làm 1 cái dashboard"), liệt kê 1 danh sách tính năng ứng viên,
   MỖI tính năng viết đúng khuôn: `**<tên tính năng>** *(<trạng thái>)* — <lý do bằng ngôn ngữ
   nghiệp vụ, nói user làm được gì, không nhắc tên bảng/cột/kỹ thuật>`. Trạng thái là 1 trong:
   `đã có sẵn`, `chưa có, đề xuất làm`, `chưa có, có thể làm sau`, `chưa có, ưu tiên thấp`.
3. Nếu 1 tính năng cần dữ liệu mà DB hiện KHÔNG có chỗ nào lưu (không có bảng, không có cột
   nào chứa thứ đó): KHÔNG được tự ý bỏ qua âm thầm, và KHÔNG được tự suy đoán "chắc thêm được".
   Đánh dấu `*(⚠ cần hỏi lại)*`, nêu lý do bằng ngôn ngữ thường (không nhắc tên bảng), và nói rõ
   cần hỏi lại trước khi làm.
4. Nếu yêu cầu ban đầu đã nói rõ tính năng cần làm (không mơ hồ), có thể bỏ qua bước brainstorm
   này, xác nhận lại tính năng đã nêu là khả thi rồi đi thẳng Giai đoạn 1b.
5. **Cổng duyệt**: dừng lại, hỏi user chọn tính năng nào sẽ làm trong lượt này. Không tự chọn
   thay user, không tự gộp tất cả tính năng vào cùng 1 lượt nếu user không nói rõ.

## Giai đoạn 1b — Thiết kế section + nội dung, chỉ bằng ngôn ngữ thường

1. Chỉ thiết kế cho đúng những tính năng đã được chọn ở cổng duyệt 1a.
2. Với mỗi tính năng, đề xuất 1 hoặc nhiều section (khối màn hình), mỗi section có tên + 1 câu
   nói mục đích.
3. Với mỗi section có dạng bảng/danh sách, tách TỪNG cột/mục nội dung thành 1 dòng riêng, theo
   khuôn: `**<tên cột bằng tiếng người>**: <nó là gì> + <tại sao user cần thấy nó>`. Với section
   dạng chi tiết/form, tách từng khối nội dung theo cùng khuôn.
4. TUYỆT ĐỐI không dùng thuật ngữ kỹ thuật ở giai đoạn này: không tên bảng, không tên field
   camelCase/snake_case, không kiểu dữ liệu, không nói "API trả về gì". Toàn bộ phải đọc như
   mô tả nghiệp vụ thuần, người không biết code vẫn hiểu được.
5. **Cổng duyệt**: dừng lại, chờ user duyệt hoặc yêu cầu sửa section/nội dung. Không tự sang
   Giai đoạn 2 khi chưa có xác nhận.

## Giai đoạn 2 — Implement UI + mock data

1. Dựng component thật + mock data khớp đúng section/nội dung đã duyệt ở Giai đoạn 1b - mock
   data tự bịa hợp lý, chưa cần backend thật.
2. Lặp tự do với user về chi tiết UI/UX (đổi tên cột, đổi format, đổi vị trí, đổi cách trình
   bày...) - đây là chỗ tốn nhiều lượt qua lại nhất trong toàn bộ skill, và không đụng gì tới
   DB/backend trong suốt giai đoạn này.
3. Sau khi UI/UX ổn định, phần type/interface của mock data (TypeScript interface, PropTypes,
   hay tương đương) chính là đặc tả cho Giai đoạn 3 - không cần viết lại đặc tả riêng.
4. **Cổng duyệt**: dừng lại, chờ user xác nhận UI/UX đã ổn (cả hiển thị lẫn hành vi) trước khi
   sang Giai đoạn 3.

## Giai đoạn 3 — Đề xuất API contract

1. Rút field cần thiết thẳng từ type/interface đã viết thật ở Giai đoạn 2 - không tự nghĩ lại
   field mới, không thêm field "cho chắc" mà UI không dùng tới.
2. Với mỗi endpoint cần thiết, viết theo đúng khuôn sau, không thiếu phần nào:
   - 1 dòng đầu: `**<method + route>` — dùng cho **<tên section>**. Trigger: <khi nào FE gọi
     endpoint này - lúc vào trang, lúc đổi filter, lúc bấm vào 1 dòng, lúc submit form...>.
   - 1 code block ```jsonc``` chứa mock request (nếu có query param/body) và mock response, MỖI
     field có chú thích ngay cạnh trong cùng dòng theo khuôn `"field": value, -> <field này để
     làm gì, dùng cho section/cột nào>` (dùng dấu `->`, không dùng `//`).
   - Field nào response có nhưng UI hiện tại chưa có chỗ hiển thị: vẫn liệt kê, nhưng chú thích
     rõ "hiện chưa có chỗ hiển thị - cần xác nhận giữ lại hay bỏ", không tự ý bỏ hay tự ý giữ.
3. Với endpoint POST/PUT/DELETE: mock request body theo đúng field FE sẽ gửi lên, chú thích
   tương tự (field này FE lấy từ đâu trên form/UI).
4. Với mỗi field trong contract, đối chiếu lại DB thật xem đã
   có cột nào chứa sẵn hay cần dựng thêm (ví dụ ghép nhiều cột, hay JOIN qua bảng khác) - nói rõ
   trong phần chú thích nếu field đó cần xử lý thêm ở tầng SQL, không chỉ liệt kê tên field trơn.
5. **Cổng duyệt**: dừng lại, chờ user duyệt contract, hoặc yêu cầu bỏ/thêm/sửa field trước khi
   viết backend thật.

## Giai đoạn 4 — Implement backend

1. Viết Controller + Repository (hay tương đương theo stack của dự án) để trả đúng contract đã
   duyệt ở Giai đoạn 3 - không tự ý thêm/bớt field so với contract.
2. Báo lại: đã implement xong, field nào khớp đúng contract, có field nào phải đổi cách lấy so
   với đề xuất ban đầu ở Giai đoạn 3 (và vì sao) hay không.

## Trước khi báo hoàn thành mỗi giai đoạn

Tự hỏi lại: giai đoạn này có tự ý chạy tiếp sang giai đoạn kế mà chưa có xác nhận của user
không? Giai đoạn 1a/1b có lỡ lẫn thuật ngữ kỹ thuật vào không? Giai đoạn 3 có field nào chưa
được chú thích, hoặc chú thích mà không nói rõ dùng cho section/cột nào? Có tính năng nào cần
dữ liệu DB không có mà bị âm thầm bỏ qua thay vì báo lại user? Nếu có, sửa lại trước khi đưa
cho user, đừng đợi user chỉ ra lần hai.
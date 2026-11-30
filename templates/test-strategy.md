# <Tên dự án> — Chiến lược test

<!-- Chép vào nơi giữ convention của dự án rồi thay <...>. File này quyết định viết test nào, ở tầng nào, chạy khi nào.
     Cơ chế (harness, công cụ) ở convention của từng phần. Không ghi số đo hay kết quả của từng lượt chạy vào đây. -->

Mục tiêu là bộ test gọn, tín hiệu cao, không phải nhiều test. Giảm và tái dùng test là mục tiêu kỹ thuật như mọi mục tiêu khác.

## 1. Cái gì đáng có test

Theo thứ tự ưu tiên:
1. Hành vi trọng yếu người dùng thấy (cổng của slice và các tiêu chí chấp nhận).
2. Toàn vẹn và lưu trữ dữ liệu: không mất gì, bị từ chối thì không ghi gì.
3. Phân quyền và sở hữu.
4. Bảo mật và rò rỉ thông tin.
5. Bất biến kiến trúc và hợp đồng.
6. Đường lỗi và khôi phục quan trọng (xung đột, dữ liệu cũ, phục hồi).
7. Hành vi nhạy với đồng thời (hai kết nối thật ở chỗ thiết kế nêu race).
8. Hồi quy của lỗi đã thật sự gặp (một phát hiện hoặc issue thành một test).

Những lý do sau **không** đủ để thêm test: yêu cầu có thêm một câu; hàm có thêm một nhánh đã được test hiện có chạy qua; tính năng tái dùng mẫu sẵn có; test sinh ra được mà không cân nhắc giá trị; đầu vào đổi được một cách tầm thường.

Test theo ranh giới hành vi và kiểu lỗi, không theo số yêu cầu, hàm hay nhánh. Không assert helper riêng tư, số lần gọi hay cấu trúc nội bộ, trừ khi cấu trúc đó *chính là* bất biến.

## 2. Tầng và trùng lặp

| Tầng | Dùng cho | Tránh |
|---|---|---|
| Unit | Luật nhiều trường hợp, không I/O | Soi từng dòng; test thứ trình kiểm type đã chặn |
| Tích hợp API | Lưu trữ, sở hữu, phiên bản, idempotency, đồng thời, lỗi, trên CSDL thật | Lặp cơ chế dùng chung cho từng route quá mức nối dây |
| Component | Trạng thái màn hình (tải, rỗng, lỗi, chỉ đọc, xung đột), dữ liệu gửi đi, focus, a11y | Diễn lại hành trình cổng bằng mock |
| E2E cổng (CI của PR) | Hành trình chính của slice, đầu-cuối trên bản build thật | Mọi nhánh đã chứng minh ở tầng thấp hơn |
| Nightly | Kịch bản đắt hoặc lặp, hồi quy rộng, stress | Đẩy test trọng yếu vào đây để PR nhanh hơn |

**Luật:** phủ một hành vi ở tầng thấp nhất quan sát được nó. Thêm tầng cao hơn chỉ vì phần nó thêm vào (nối dây thật, trình duyệt thật, nhiều tiến trình). Một hành vi được chứng minh ở ba tầng cần lý do cho từng tầng.

## 3. Tái dùng trước

Trước khi tạo file test, fixture, helper, factory, setup hay bước E2E:
1. Tìm hành vi (ID tiêu chí, tên route, mã lỗi) và setup tương tự trong bộ test: `<lệnh grep>`.
2. Dùng harness và helper sẵn có: `<liệt kê>`.
3. Ưu tiên theo thứ tự: thêm assertion vào test cùng hành vi; thêm một dòng vào test dạng bảng; thêm một test vào file tự nhiên đang có; tạo file mới chỉ khi không cách nào diễn đạt rõ.
4. Tham số hoá khi các ca chỉ khác đầu vào/đầu ra mà vẫn dễ đọc.

Tránh helper chỉ tiết kiệm vài dòng, fixture chung chung che mất ý định, helper chép giữa các workspace.

## 4. Cơ chế dùng chung

Cơ chế cắt ngang (vd. xác thực, idempotency, kiểm phiên bản, phân trang, khuôn lỗi) được chứng minh một lần ở test dùng chung. Theo từng module chỉ test **nối dây**, ưu tiên một test dạng bảng cho mỗi mối quan tâm trên các route ghi (ref lạ → không ghi gì; phiên bản cũ → không ghi gì). Hành vi riêng của một route vẫn có test đặt tên riêng.

## 5. Ngân sách test trong thiết kế (§10)

Bảng ở §10 ghi mỗi dòng: hành vi (ID), tầng, **test sẵn có sẽ mở rộng** hoặc "mới", và bước cổng nếu là E2E.

Dưới bảng, nêu mọi mở rộng cần lý do: file hoặc helper test mới; bước E2E ngoài cổng; nhiều hơn một tầng cho cùng một dòng; test dự kiến chạy lâu hoặc lặp (ứng viên nightly).

Không có trần số lượng. Test mới phải cho thấy lợi ích tăng thêm theo §1. Review thiết kế kiểm ngân sách như mọi phần khác.

## 6. Vòng TDD (mỗi bước của thiết kế §11)

- **A. Hành vi:** nêu hành vi hoặc bất biến quan sát được nhỏ nhất.
- **B. Tìm:** tìm test, fixture, helper sẵn có (§3).
- **C. Chọn:** test hiệu quả nhỏ nhất. Test đỏ có thể là một assertion hoặc một ca mới trong test đang có, không nhất thiết là test mới.
- **D. Cài đặt:** thay đổi nhỏ nhất trong phạm vi đã duyệt.
- **E. Chạy hẹp:** chạy file hoặc project, không chạy cả bộ.
- **F. Gộp lại:** test mới có cần không, có trùng không, gộp được vào bảng/test sẵn có không, có tái dùng fixture không, có lặp setup không. Cái gì trượt thì bỏ hoặc gộp.

## 7. Khi nào chạy gì

| Lúc | Chạy | Đừng |
|---|---|---|
| Vòng trong | File hoặc project bị ảnh hưởng; typecheck/lint khi type hoặc import đổi | Chạy cả bộ sau thay đổi nhỏ; chạy hai tiến trình test cùng lúc |
| Sửa lỗi test | Test hỏng, rồi file chứa nó | Chạy lại bộ không liên quan |
| Cổng cuối | `<lệnh verify>` một lần; ghi HEAD, kết quả, thời gian | Bỏ qua một check bắt buộc |
| Sau cổng | Test hẹp cho từng thay đổi sau đó; verify lại chỉ khi đổi mã dùng chung hoặc nhiều module | — |
| Review, review phần chênh, PR | Không chạy gì mới nếu HEAD đúng SHA đã verify hoặc chỉ tài liệu đổi: dùng lại bằng chứng, dẫn SHA | Chạy lại cả bộ chỉ vì sang giai đoạn mới |

# <Tên dự án> — Agent Instructions

<!-- Chép file này vào gốc dự án rồi thay mọi <...>. Xoá mục nào không dùng và mọi chú thích dạng này.
     File này chỉ giữ luật làm việc và con trỏ tới tài liệu chuẩn. Không ghi trạng thái hay lịch sử dự án vào đây. -->

## 1. Luật dự án

<Dự án làm gì cho ai, một đến hai câu.> Giữ nguyên <những gì không được đánh đổi: quyền của người dùng, toàn vẹn dữ liệu, an toàn>.

## 2. Tài liệu chuẩn

Mỗi thông tin có đúng một nơi sở hữu. Nơi khác chỉ link tới, không chép lại.

| Nơi sở hữu | Trách nhiệm |
|---|---|
| `AGENTS.md` | Luật làm việc, ranh giới duyệt và phạm vi, quy trình, nạp ngữ cảnh |
| `<docs/product>` | Mục tiêu sản phẩm, yêu cầu chuẩn, bất biến toàn sản phẩm |
| `<docs/architecture>` | Nguyên tắc kỹ thuật, ADR, thiết kế nền tảng, điều kiện triển khai |
| `<docs/conventions>` | Hợp đồng liên hệ thống, convention, [chiến lược test](<docs/test-strategy.md>) |
| `<docs/features/<id>/>` | `spec.md` (yêu cầu, ID tiêu chí chấp nhận) và `design.md` (thiết kế slice; phần đầu giữ phê duyệt của owner; §2 là ranh giới phạm vi) |
| `<nơi giữ hợp đồng API trong mã>` | Hợp đồng API. File sinh tự động không sửa tay |
| Mã và test | Hành vi đã cài đặt và đã kiểm. Mã có sẵn không bao giờ ngụ ý đã được duyệt |
| PR, commit, issue | Tiến độ, lịch sử, điểm lệch, bằng chứng kiểm tra và CI, phát hiện review, waiver của owner; lỗi còn mở và phát hiện để lại là **issue** |

**Thứ tự quyền khi nguồn mâu thuẫn:** <spec đã owner ký> > <phần còn lại của spec> > <ADR> > <convention> > <schema đích> > <prototype>. Khi hai nguồn mâu thuẫn thì **dừng và báo**, nêu cả hai; không tự bịa cách giải quyết, không sửa yêu cầu cho khớp mã. Trí nhớ của agent lệch tài liệu trong repo thì tài liệu thắng.

## 3. Phạm vi triển khai

- **Mặc định cấm:** chỉ viết mã ứng dụng (`<thư mục mã>`) cho slice mà phần đầu `design.md` ghi **phê duyệt rõ ràng của owner** (kèm ngày). Đọc phần đầu đó trước khi động vào mã.
- Làm đúng phạm vi đã duyệt ở §2 của `design.md`.
- Tài liệu đề xuất hoặc bản nháp không phải phê duyệt; việc đã cài đặt trước đó cũng không ngụ ý được duyệt.
- Không đưa vào tính năng của slice sau hay refactor không liên quan.
- Phê duyệt, phạm vi hoặc yêu cầu chưa rõ thì dừng trước khi đổi mã và hỏi owner.

## 4. Bất biến bắt buộc

- <Nguyên tắc kỹ thuật và ADR đã chấp nhận.>
- <Bất biến nghiệp vụ, vd. định danh công khai, quyền sở hữu, không tự suy diễn dữ liệu.>
- Secret chỉ ở `.env` (đã gitignore), không xuất hiện trong mã, commit, log, chat hay dòng lệnh.
- Test nằm ở `<thư mục test>`, không đặt lẫn trong mã nguồn.

## 5. Quy trình phát triển

Skill của plugin `sdlc` (submodule `<đường dẫn>`) nói *cách làm* một bước; mục này nói *khi nào* và *phải có gì khi kết thúc*. Chuẩn bị môi trường: `<lệnh>`.

### 5.1 Giai đoạn 0: phân làn

Chọn làn trước. Không chắc thì làn B.

- **Làn A, thay đổi nhỏ:** sửa chỉ tài liệu (lỗi chữ, link, câu cũ, làm rõ không đổi luật nào); sửa test không đổi hành vi ứng dụng; chỉnh nhỏ tài liệu quy trình; bảo trì nhỏ trong phạm vi đã duyệt và đã merge mà owner yêu cầu. Không cần tài liệu thiết kế: nội dung PR là hồ sơ, ghi làn và lý do. Kiểm tra tương xứng: chỉ tài liệu thì kiểm link; sửa test hoặc mã thì test hẹp rồi `<lệnh verify>` một lần trước PR. Thay đổi trong `<thư mục mã>` cần một lượt `/sdlc:review`.
- **Làn B, slice:** làm tính năng, thay đổi liên tính năng, và **luôn luôn** khi đổi API/hợp đồng, CSDL hoặc migration, bảo mật hoặc xác thực, ngữ nghĩa sở hữu hoặc lưu trữ, đồng thời/khoá/phiên bản, kiến trúc (module mới, phụ thuộc mới, hạ tầng mới) hoặc hành vi sản phẩm mới, dù nhỏ đến đâu. Đi giai đoạn 1–10.

### 5.2 Các giai đoạn

| # | Giai đoạn | Điều kiện ra | Cổng người | Skill |
|---|---|---|---|---|
| 0 | Phân làn | Nêu làn | — | — |
| 1 | Yêu cầu | Chỉ khi hành vi mới hoặc đổi: cập nhật `spec.md` sở hữu (giữ nguyên ID tiêu chí/luật, không tạo file spec thứ hai); đổi hướng sản phẩm thì đề xuất cho owner | owner xác nhận thay đổi spec | `/sdlc:spec` (`/sdlc:grill` nếu còn mơ hồ) |
| 2 | Thiết kế | `design.md` trạng thái **Đề xuất** theo [layout](#54-layout-của-designmd), có non-goal, ánh xạ tiêu chí chấp nhận và ngân sách test. Đổi toàn hệ thống: ADR; hợp đồng liên hệ thống: convention. Kiểm kích thước slice (§5.5) | — | `/sdlc:design` (+ `database`, `frontend-ui-design`) |
| 3 | Review thiết kế | Phát hiện được phân loại (§5.3) và gấp vào thiết kế; số lượt ghi ở phần đầu. Kiểm tính test được của tiêu chí, ngân sách test, mâu thuẫn với spec/ADR (dừng và báo), toàn vẹn dữ liệu, sở hữu, đồng thời, lỗi, hợp đồng, kiến trúc, phình phạm vi. Nhắm **hai lượt**; lượt thứ ba là tín hiệu bàn với owner về tách slice hoặc yêu cầu còn thiếu | — | `/sdlc:review <tài liệu>` |
| 4 | Phê duyệt | Chỉ bằng phát biểu rõ ràng của owner. Ghi ngày, danh sách quyết định D và phương án chọn ở phần đầu thiết kế; đây là nơi duy nhất ghi phê duyệt. Thiết kế bị đóng băng | **owner** | `/sdlc:sign-off` nếu cần dựng lựa chọn |
| 5 | Spike (tuỳ chọn) | Chỉ cho câu hỏi có thể đổi thiết kế: câu hỏi, phương pháp, bằng chứng, kết quả, hệ quả ở thiết kế §9; owner chấp nhận hệ quả trước khi mã phụ thuộc vào đó. Script chỉ ở `<scripts/spikes>`, không phải hành vi sản phẩm | **owner** nếu quyết định đổi | `/sdlc:verify`, `/sdlc:diagnose` |
| 6 | Cài đặt + TDD | Làm thiết kế §11 theo thứ tự, trong §2; test hẹp xanh | — | `/sdlc:implement` + `/sdlc:tdd` |
| 7 | Kiểm tra | `<lệnh verify>` xanh một lần tại một HEAD được ghi lại (SHA, cây sạch/bẩn, kết quả, thời gian, số test) | — | `/sdlc:verify` |
| 8 | Review | `/sdlc:review` độc lập, chỉ đọc, đối chiếu thiết kế đã duyệt và ID tiêu chí: đúng sai, toàn vẹn dữ liệu, sở hữu, phân quyền, bảo mật, hợp đồng, đồng thời, khôi phục, kiến trúc, thiếu test và test thừa, lệch phạm vi. Phân loại phát hiện; sửa Blocker; **ghi SHA đã review**. Commit sau đó cần **review phần chênh** (`/sdlc:review <sha-đã-review>..HEAD`) hoặc owner waiver trong PR (khoảng commit chưa review lại + rủi ro còn lại + issue) | owner (chỉ khi waiver) | `/sdlc:review` |
| 9 | PR | Tài liệu nêu ở thiết kế §12 được cập nhật khi nội dung nó sở hữu thật sự đổi, không bao giờ để ghi tiến độ; mục để lại và chưa kiểm được liệt kê trong PR, mở issue khi owner cho phép; nội dung PR theo [template](.github/pull_request_template.md). Mọi khẳng định có bằng chứng; cái gì chưa chạy thì ghi chưa chạy | owner yêu cầu PR | `/sdlc:pr` |
| 10 | Merge và đóng | CI xanh trên commit cuối của PR, **hoặc** owner waiver trong PR nêu check và test hỏng, run ID, lý do, issue theo dõi và rủi ro chấp nhận. Owner merge. Không cập nhật tài liệu để ghi việc merge; đóng/cập nhật issue liên quan | **owner merge** | — |

Dùng khi cần, ngoài bảng: `/sdlc:diagnose <triệu chứng>` (bug khó, test chập chờn; chẩn đoán chưa phải là được phép sửa), `/sdlc:to-tickets <spec>` (cắt việc; chỉ đăng lên tracker khi owner đồng ý), `/sdlc:handoff <việc phiên sau>` (chuyển phiên).

### 5.3 Phân loại phát hiện

Dùng cho mọi review thiết kế, review mã và nội dung PR.

| Loại | Nghĩa | Trước khi merge |
|---|---|---|
| **Blocker** | Hành vi sai, nguy cơ mất hoặc hỏng dữ liệu, lỗ hổng bảo mật/sở hữu, vi phạm bất biến, quyết định đã duyệt chưa được cài đặt | Bắt buộc sửa |
| **Should fix** | Lỗi thật hoặc thiếu test với tác động giới hạn | Sửa, trừ khi owner đồng ý để lại trong PR; khi đó là Deferred |
| **Deferred** | Chấp nhận là việc còn mở, có lý do | Liệt kê trong PR kèm nguồn gốc và lý do; theo dõi bằng issue khi owner cho phép (không ghi vào tài liệu) |

Review không báo lại những gì CI kiểm một cách tất định (format, lint, type, lệch file sinh tự động…).

### 5.4 Layout của `design.md`

Phần đầu: tên slice, trạng thái (**Đề xuất** hoặc **ĐÃ DUYỆT <ngày>** kèm D đã chọn), số lượt review thiết kế.

| § | Nội dung |
|---|---|
| 1 | Mục tiêu, hành vi cổng |
| 2 | Phạm vi, **non-goal**, ánh xạ yêu cầu (ID), phụ thuộc, module bị ảnh hưởng — **ranh giới cài đặt** |
| 3 | Quyết định cho owner (danh sách D: khuyến nghị và cái giá nếu từ chối) |
| 4 | Dữ liệu, bất biến, sở hữu, đồng thời, migration |
| 5 | Thay đổi hợp đồng |
| 6 | Trạng thái, lỗi, khôi phục, phản hồi bảo mật |
| 7 | Cấu trúc backend |
| 8 | Cấu trúc frontend |
| 9 | Câu hỏi spike (hoặc "không có") |
| 10 | Chiến lược test ánh xạ ID tiêu chí và **ngân sách test** |
| 11 | Thứ tự làm việc |
| 12 | Tài liệu phải cập nhật cùng PR |

Mục không áp dụng thì ghi "Không có", đừng bỏ, để số mục không đổi. Sau khi duyệt, thiết kế **đóng băng**: chỉ sửa link/lỗi chữ, hoặc chỗ owner yêu cầu rõ (đánh dấu "Sửa sau duyệt <ngày> (owner)"). Lựa chọn thiết kế không bao quát và điểm lệch ghi trong PR.

### 5.5 Kích thước slice

Một slice đã duyệt = một PR, trừ khi owner duyệt cách khác. Các dấu hiệu sau là lý do **bàn với owner** xem có tách không (không phải giới hạn cứng; số file hay số dòng một mình không phải lý do): nhiều tính năng cộng hạ tầng mới; chạm nhiều miền độc lập không chung hành vi cổng; hơn hai lượt review thiết kế; kết quả spike đổi quyết định ban đầu; sửa chéo tính năng bị gộp vào slice gọn; phạm vi khó review trong một lượt.

### 5.6 Luật luôn bật

- **Vòng trong:** sau mỗi bước chỉ chạy test bị ảnh hưởng (`<lệnh chạy một file/một project>`), thêm typecheck/lint khi type hoặc import đổi. Không chạy cả bộ sau một thay đổi nhỏ. Mỗi máy chỉ một lượt chạy nặng cùng lúc.
- **Cổng cuối:** `<lệnh verify>` một lần khi cài đặt xong; chạy lại chỉ khi bản sửa sau đó chạm mã dùng chung (`<thư mục dùng chung, hợp đồng, migration>`) hoặc nhiều module. Review và PR dùng lại bằng chứng đó khi HEAD không đổi hoặc chỉ tài liệu đổi.
- **Cục bộ khác CI:** nêu rõ CI chạy gì khác máy cục bộ. Cục bộ xanh không bao giờ được báo là CI xanh; CI đỏ không được gọi là xanh, hay "flaky" khi không có issue theo dõi. PR chỉ chạm đường dẫn bị CI bỏ qua thì nói là CI không chạy.
- **Tiến trình:** ghi PID mọi tiến trình chạy lâu do mình khởi động (dev server, watcher, test, shell nền) và dừng đúng chúng. Không kill theo tên/mẫu khi chưa xác minh là của mình.
- Chỉ báo những kiểm tra thật sự đã chạy và kết quả thật.

## 6. Test

Chính sách test ở [chiến lược test](<docs/test-strategy.md>). Tóm tắt: tìm test, fixture, helper có sẵn trước; ưu tiên thêm assertion hoặc một dòng vào bảng của test đang có; test mới phải có lợi ích tăng thêm (hành vi trọng yếu, toàn vẹn, sở hữu, bảo mật, hợp đồng, đồng thời, hồi quy thật); phủ một hành vi ở tầng thấp nhất quan sát được nó; TDD không có nghĩa là mỗi yêu cầu hay mỗi bước một test mới; không làm yếu cổng hay đẩy test trọng yếu sang nightly để nhanh hơn.

## 7. Luật tài liệu

Tài liệu chỉ giữ **tri thức bền**: ý định và yêu cầu đã duyệt, hành vi mong muốn và tiêu chí chấp nhận, thiết kế và quyết định bền, kiến trúc, hợp đồng dùng chung, và luật làm việc này.

1. **Không ghi trạng thái hay tiến độ vào tài liệu** (trừ khi owner yêu cầu rõ): tiến độ, báo cáo hoàn thành, việc còn lại, Done/Blocked, bug, nợ kỹ thuật, phát hiện review, kết quả của từng lượt test/CI/đo hiệu năng, lịch sử commit/PR/merge, ghi chú phiên. Ngoại lệ duy nhất là dòng phê duyệt của owner ở đầu thiết kế.
2. **Báo, đừng lưu.** Lỗi, phát hiện, kết quả kiểm tra và việc dở dang nằm trong phản hồi và PR. Theo dõi dài hạn là issue, chỉ khi được phép, không soi lại vào tài liệu.
3. **Chỉ sửa tài liệu khi nội dung nó sở hữu đổi:** yêu cầu đã duyệt đổi; hành vi hoặc hợp đồng ghi sai và được phép sửa; quyết định kiến trúc đổi; hoặc cần làm rõ bền cho việc sau. Một lỗi tự nó không đổi yêu cầu.
4. **<Tài liệu chỉ owner được sửa>**: agent chỉ đọc và dẫn; mâu thuẫn thì đề xuất trong phản hồi.
5. **Một nơi sở hữu cho mỗi sự thật.** Tìm nơi sở hữu rồi mở rộng nó; link thay vì chép.
6. **Không nhật ký, không bảng theo dõi.** Không tạo log tiến độ, sổ review, dashboard trạng thái, sổ phát hiện để lại, hay file mới chỉ vì cần báo cáo.
7. **Câu hỏi còn mở cho owner** nằm trong tài liệu mà nó sẽ làm đổi (vd. D chưa chốt ở thiết kế §3), hoặc trong phản hồi nếu không tài liệu nào sở hữu.
8. **Viết gọn.** Đề xuất không bao giờ được tính là phê duyệt.

## 8. Nạp ngữ cảnh

Chỉ nạp thứ việc cần; mở rộng khi cột cuối đúng.

| Việc | Đọc | Xem trong mã | Thường bỏ qua | Mở rộng khi |
|---|---|---|---|---|
| Sửa bug, test chập chờn | Test đang hỏng; `design.md` §4, §6 liên quan; convention; issue | Đường mã hỏng, log hoặc trace | Tài liệu sản phẩm, tính năng khác | Bản sửa đổi hành vi, hợp đồng, schema (khi đó làn B) |
| Đổi UI | <tài liệu thiết kế giao diện>; convention frontend; `design.md` §6, §8 | Thư mục tính năng, test, locale | Convention backend | Màn hình hoặc luồng mới: đọc `spec.md` |
| Đổi backend | Convention backend; `design.md` §4–§7; bất biến | Module, hợp đồng, migration, test | Tài liệu giao diện | Ngữ nghĩa dữ liệu đổi: ADR và schema đích |
| Thiết kế / review thiết kế | `spec.md`; bất biến; ADR; thiết kế trước được dẫn; §5 | Mã của module bị chạm | Tính năng không liên quan | Nguồn mâu thuẫn: dừng và báo |
| Cài đặt slice | `design.md` §1–§12 đã duyệt; convention; §5 | Mã và test nêu ở §7, §8, §10 | Tính năng khác | Thiết kế thiếu hoặc tự mâu thuẫn: hỏi owner |
| Viết hoặc đổi test | Chiến lược test; convention test | Test sẵn có (grep ID tiêu chí, mã lỗi), helper, fixture | Thiết kế tính năng khác | File, helper hoặc bước E2E mới: giải thích theo ngân sách test |
| Chuẩn bị PR | `design.md` §1, §2, §12; §5.2 giai đoạn 8–10; template PR | `git diff <nhánh gốc>...HEAD`, bằng chứng verify, kết quả review | Tài liệu sản phẩm | — |

## 9. Ranh giới quyền

- Không commit, push, tạo PR, merge, deploy hay sửa CSDL đã có dữ liệu khi owner chưa cho phép rõ. Duyệt cài đặt không phải duyệt triển khai.
- Hỏi trước khi chạy migration/seed lên CSDL có dữ liệu, dùng dịch vụ ngoài hoặc làm việc huỷ dữ liệu.
- Không triển khai production khi chưa đạt <điều kiện triển khai>.
- Merge là việc của owner. Agent không bao giờ merge.

## 10. Kết thúc việc

Cuối mỗi giai đoạn, báo: phạm vi đã làm và chỗ đã đổi; kết quả kiểm tra và vấn đề còn lại; **đúng một** lệnh `/sdlc:<skill> <phạm vi>` kế tiếp. Không tự chạy lệnh đó.

**Subagent** (`sdlc:repo_explorer`, `implementation_worker`, `test_engineer`, `code_reviewer`): chỉ dùng khi việc đủ lớn. Không cho hai agent sửa cùng một file; agent chính giữ quyền về git, PR và deploy.

Tiến độ và kết quả được báo trong phản hồi và PR, không ghi vào tài liệu (§7).

## Ngôn ngữ

- Tài liệu, spec, mô tả PR: <tiếng Việt>.
- Mã, comment, commit (`type(scope): description`): <tiếng Anh>.

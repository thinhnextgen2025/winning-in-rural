# Winning in Rural · S27

Web báo cáo (chỉ xem, có đăng nhập). Dữ liệu mã hoá AES-256-GCM.

## Sửa qua GitHub
- **Code** sửa tự do rồi push là chạy: `app.js`, `app.css`, `app-body.html`.
- **Dữ liệu** (`data.enc`, `f/*.bin`) đã mã hoá — đổi số liệu phải build lại bằng mật khẩu (chủ repo / Claude).
- **Form mới (từ 22/12)**: `perf.bin` = trang Performance (chỉ Winning in Rural) đã mã hoá. Cập nhật: `node tools/perf-encrypt.js <perf.html>` rồi push; chỉ cần khoá công khai `perf.pub`, không cần mật khẩu. `perf.key` là khoá riêng đã mã hoá bằng khoá dữ liệu. Không commit HTML chưa mã hoá.
- Màn hình cũ (tracking, Issues, 3 nút Input) mở bằng nút "Bản cũ".
- `index.html` là màn hình đăng nhập; sau khi đăng nhập nó giải mã `data.enc` rồi nạp `app.css` + `app-body.html` + `app.js`.

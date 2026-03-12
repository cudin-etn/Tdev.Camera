// Khai báo 2 module ngang hàng thay vì gọi qua thư mục
pub mod usb;
pub mod database;
pub mod download;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init()) // Giữ nguyên plugin cũ của anh
        .invoke_handler(tauri::generate_handler![
            usb::scan_cameras,                  // Gọi thẳng từ usb.rs
            database::get_latest_firmware,     // Gọi thẳng từ database.rs
            download::download_firmware,
            download::transfer_to_sd_card
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
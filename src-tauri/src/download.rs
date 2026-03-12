use reqwest::Client;
use tokio::fs::File;
use tokio::io::AsyncWriteExt;
use futures_util::StreamExt;
use tauri::{AppHandle, Emitter, Manager};
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use zip::ZipArchive;

// Cấu trúc dữ liệu để gửi % tiến trình lên giao diện
#[derive(Clone, Serialize)]
pub struct ProgressPayload {
    pub downloaded: u64,
    pub total: u64,
    pub percentage: f64,
}

#[tauri::command]
pub async fn download_firmware(
    app: AppHandle,
    url: String,
    file_name: String,
) -> Result<String, String> {
    // 1. Xác định thư mục lưu file (Mặc định tải vào thư mục Downloads của máy Mac/Win)
    let download_dir = app.path().download_dir().map_err(|_| "Không tìm thấy thư mục Downloads")?;
    let save_path = download_dir.join(&file_name);

    // 2. Khởi tạo kết nối để tải
    let client = Client::new();
    let res = client.get(&url).send().await.map_err(|e| format!("Lỗi kết nối: {}", e))?;
    
    // Lấy tổng dung lượng file (nếu server có trả về)
    let total_size = res.content_length().unwrap_or(0);

    // 3. Tạo file trống trên ổ cứng để bắt đầu ghi dữ liệu
    let mut file = File::create(&save_path).await.map_err(|e| format!("Lỗi tạo file: {}", e))?;
    let mut downloaded: u64 = 0;
    let mut stream = res.bytes_stream();

    // 4. Bắt đầu tải theo từng cục nhỏ (chunk) và báo cáo %
    while let Some(item) = stream.next().await {
        let chunk = item.map_err(|e| format!("Lỗi đọc dữ liệu: {}", e))?;
        file.write_all(&chunk).await.map_err(|e| format!("Lỗi ghi file: {}", e))?;
        
        downloaded += chunk.len() as u64;

        // Tính % và bắn tín hiệu "download-progress" lên giao diện React
        let percentage = if total_size > 0 {
            (downloaded as f64 / total_size as f64) * 100.0
        } else {
            0.0
        };

        let _ = app.emit("download-progress", ProgressPayload {
            downloaded,
            total: total_size,
            percentage: f64::round(percentage * 10.0) / 10.0, // Làm tròn 1 chữ số thập phân
        });
    }

    // Tải xong trả về đường dẫn chính xác của file
    Ok(save_path.to_string_lossy().to_string())
}
#[tauri::command]
pub async fn transfer_to_sd_card(file_path: String) -> Result<String, String> {
    let original_path = Path::new(&file_path);
    if !original_path.exists() {
        return Err("File tải về không tồn tại!".into());
    }

    // 1. Phân tích đuôi file
    let ext = original_path.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
    let mut firmware_path_to_copy = original_path.to_path_buf();
    let mut temp_extract_dir: Option<PathBuf> = None;

    // 2. NẾU LÀ FILE ZIP -> TỰ ĐỘNG GIẢI NÉN
    if ext == "zip" {
        let file = fs::File::open(&original_path).map_err(|e| format!("Lỗi mở file zip: {}", e))?;
        let mut archive = ZipArchive::new(file).map_err(|e| format!("Lỗi đọc dữ liệu zip: {}", e))?;
        
        // Tạo thư mục tạm trong thư mục Downloads
        let temp_dir = original_path.parent().unwrap().join("tdev_temp_fw");
        fs::create_dir_all(&temp_dir).map_err(|_| "Lỗi tạo thư mục giải nén tạm")?;
        temp_extract_dir = Some(temp_dir.clone());

        let mut found_fw = false;

        // Lục lọi bên trong cục ZIP xem file nào là FW
        for i in 0..archive.len() {
            let mut file = archive.by_index(i).unwrap();
            let outpath = match file.enclosed_name() {
                Some(path) => temp_dir.join(path),
                None => continue,
            };

            if (*file.name()).ends_with('/') {
                fs::create_dir_all(&outpath).unwrap();
            } else {
                if let Some(p) = outpath.parent() {
                    if !p.exists() { fs::create_dir_all(p).unwrap(); }
                }
                let mut outfile = fs::File::create(&outpath).unwrap();
                std::io::copy(&mut file, &mut outfile).unwrap();

                // Lọc lấy đúng file .bin hoặc .dat
                let extracted_ext = outpath.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
                if extracted_ext == "bin" || extracted_ext == "dat" {
                    firmware_path_to_copy = outpath;
                    found_fw = true;
                    break; // Thấy FW rồi thì ngắt luôn, không giải nén file rác (.txt, .pdf hướng dẫn)
                }
            }
        }

        if !found_fw {
            // Dọn rác nếu file ZIP lởm, không có FW
            fs::remove_dir_all(&temp_dir).ok();
            fs::remove_file(&original_path).ok();
            return Err("Không tìm thấy file .bin hoặc .dat hợp lệ bên trong file ZIP!".into());
        }
    } else if ext != "bin" && ext != "dat" {
        // Chặn cửa các file vớ vẩn khác
        return Err(format!("Định dạng .{} chưa được hỗ trợ (Chỉ nhận .bin, .dat, .zip)", ext));
    }

    let fw_file_name = firmware_path_to_copy.file_name().unwrap();

    // 3. CHÉP VÀO THẺ NHỚ VÀ DỌN DẸP CHIẾN TRƯỜNG (Riêng cho macOS)
    #[cfg(target_os = "macos")]
    {
        let volumes = fs::read_dir("/Volumes").map_err(|_| "Không thể đọc danh sách ổ đĩa")?;
        let mut success_path = String::new();

        for entry in volumes.flatten() {
            let path = entry.path();
            if path.is_dir() && path.join("DCIM").exists() {
                let dest_path = path.join(fw_file_name);
                
                // Copy vô thẻ
                fs::copy(&firmware_path_to_copy, &dest_path).map_err(|e| format!("Lỗi ghi vào thẻ nhớ: {}", e))?;
                success_path = path.to_string_lossy().to_string();
                break;
            }
        }

        // --- BƯỚC QUAN TRỌNG: DỌN RÁC ---
        fs::remove_file(&original_path).ok(); // Bắn bỏ file tải về lúc đầu (.zip hoặc .bin)
        if let Some(temp_dir) = temp_extract_dir {
            fs::remove_dir_all(&temp_dir).ok(); // Xóa sổ nguyên cái thư mục giải nén tạm
        }

        if success_path.is_empty() {
            return Err("Không tìm thấy thẻ nhớ! Hãy đảm bảo thẻ đã cắm và có thư mục DCIM.".into());
        } else {
            return Ok(format!("Thành công! Đã dọn dẹp sạch sẽ ổ cứng."));
        }
    }

    #[cfg(target_os = "windows")]
    {
        return Err("Tính năng chép tự động hiện tại mới được tối ưu cho macOS.".to_string());
    }
}
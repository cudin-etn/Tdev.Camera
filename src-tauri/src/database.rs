use reqwest;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Serialize, Deserialize)]
pub struct FirmwareLookupResult {
    pub canonical_model: String,
    pub latest_version: String,
    pub release_date: String,
    pub download_url: String,
    pub notes: String,
}

#[derive(Debug, Deserialize)]
struct FirmwareEntry {
    latest: String,
    release_date: String,
    download_url: String,
    notes: String,
}

const MODELS_URL: &str = "https://raw.githubusercontent.com/cudin-etn/Tdev.Camera/refs/heads/main/api/camera_models.json";
const FIRMWARE_URL: &str = "https://raw.githubusercontent.com/cudin-etn/Tdev.Camera/refs/heads/main/api/firmware_db.json";

#[tauri::command]
pub async fn get_latest_firmware(brand: String, model: String) -> Result<Option<FirmwareLookupResult>, String> {
    
    // --- DATA DỰ PHÒNG ---
    let fallback_models = r#"{
        "Nikon": { "Z f": "Nikon Zf", "DSC D850": "Nikon D850" },
        "Sony": { "ILCE-7M4": "Sony A7 IV" }
    }"#.to_string();

    let fallback_fw = r#"{
        "Nikon Zf": {
            "latest": "v1.2.1",
            "release_date": "15-03-2024",
            "download_url": "https://downloadcenter.nikonimglib.com/en/products/624/Z_f.html",
            "notes": "- Cải thiện hiệu suất lấy nét tự động (AF).\n- Khắc phục lỗi kết nối Wi-Fi chập chờn."
        },
        "Sony A7 IV": {
            "latest": "v3.0.0",
            "release_date": "20-02-2024",
            "download_url": "https://www.sony.com/electronics/support/e-mount-body-ilce-7-series",
            "notes": "- Thêm tính năng Creator's App.\n- Nâng cấp độ ổn định quay Video 4K."
        }
    }"#.to_string();

    // 1. Tải JSON Tên Máy (Xử lý Async chuẩn Rust)
    let models_json = match reqwest::get(MODELS_URL).await {
        Ok(resp) => resp.text().await.unwrap_or(fallback_models.clone()),
        Err(_) => fallback_models,
    };

    // 2. Tải JSON Thông số Firmware (Xử lý Async chuẩn Rust)
    let fw_json = match reqwest::get(FIRMWARE_URL).await {
        Ok(resp) => resp.text().await.unwrap_or(fallback_fw.clone()),
        Err(_) => fallback_fw,
    };

    // 3. Ép kiểu JSON sang Struct Rust
    let models_db: HashMap<String, HashMap<String, String>> = serde_json::from_str(&models_json)
        .map_err(|e| format!("Lỗi dữ liệu Model: {}", e))?;
    let fw_db: HashMap<String, FirmwareEntry> = serde_json::from_str(&fw_json)
        .map_err(|e| format!("Lỗi dữ liệu Firmware: {}", e))?;

    // 4. Chuẩn hóa tên máy
    let canonical_name = if let Some(brand_map) = models_db.get(&brand) {
        brand_map.get(&model).cloned().unwrap_or_else(|| format!("{} {}", brand, model))
    } else {
        format!("{} {}", brand, model)
    };

    // 5. Trả kết quả
    if let Some(entry) = fw_db.get(&canonical_name) {
        Ok(Some(FirmwareLookupResult {
            canonical_model: canonical_name,
            latest_version: entry.latest.clone(),
            release_date: entry.release_date.clone(),
            download_url: entry.download_url.clone(),
            notes: entry.notes.clone(),
        }))
    } else {
        Ok(None) // Không có dữ liệu
    }
}
use rusb::{Context, Device, DeviceDescriptor, UsbContext};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct CameraDevice {
    pub vendor_id: String,
    pub product_id: String,
    pub brand: String,
    pub model: String,
    pub manufacturer: String,
    pub connection_mode: String,
    pub supported: bool,
}

#[derive(Clone, Copy)]
struct BrandRule {
    vendor_id: u16,
    brand: &'static str,
}

const BRAND_RULES: [BrandRule; 6] = [
    BrandRule {
        vendor_id: 0x04CB,
        brand: "Fujifilm",
    },
    BrandRule {
        vendor_id: 0x04B0,
        brand: "Nikon",
    },
    BrandRule {
        vendor_id: 0x054C,
        brand: "Sony",
    },
    BrandRule {
        vendor_id: 0x04A9,
        brand: "Canon",
    },
    BrandRule {
        vendor_id: 0x04DA,
        brand: "Panasonic",
    },
    BrandRule {
        vendor_id: 0x07B4,
        brand: "OM System",
    },
];

#[tauri::command]
pub fn scan_cameras() -> Result<Vec<CameraDevice>, String> {
    let context = Context::new().map_err(|e| format!("USB init failed: {e}"))?;
    let devices = context
        .devices()
        .map_err(|e| format!("USB device enumeration failed: {e}"))?;

    let mut cameras = Vec::new();

    for device in devices.iter() {
        let descriptor = match device.device_descriptor() {
            Ok(desc) => desc,
            Err(err) => {
                eprintln!("[usb] Failed to read descriptor: {err}");
                continue;
            }
        };

        let Some(brand) = detect_brand(descriptor.vendor_id()) else {
            continue;
        };

        let device_info = build_camera_device(&device, &descriptor, brand);
        cameras.push(device_info);
    }

    Ok(cameras)
}

fn detect_brand(vendor_id: u16) -> Option<&'static str> {
    BRAND_RULES
        .iter()
        .find(|rule| rule.vendor_id == vendor_id)
        .map(|rule| rule.brand)
}

fn build_camera_device<T: UsbContext>(
    device: &Device<T>,
    descriptor: &DeviceDescriptor,
    brand: &str,
) -> CameraDevice {
    let vendor_id = descriptor.vendor_id();
    let product_id = descriptor.product_id();

    let mut model = format!("Unknown PID: 0x{product_id:04X}");
    let mut manufacturer = brand.to_string();
    let mut connection_mode = infer_connection_mode(descriptor);

    match device.open() {
        Ok(handle) => {
            match handle.read_manufacturer_string_ascii(descriptor) {
                Ok(value) if !value.trim().is_empty() => {
                    manufacturer = value.trim().to_string();
                }
                Ok(_) => {}
                Err(err) => {
                    eprintln!(
                        "[usb] Manufacturer string unavailable for {:04X}:{:04X}: {err}",
                        vendor_id, product_id
                    );
                }
            }

            match handle.read_product_string_ascii(descriptor) {
                Ok(value) if !value.trim().is_empty() => {
                    model = normalize_model_name(brand, &value);
                }
                Ok(_) => {}
                Err(err) => {
                    eprintln!(
                        "[usb] Product string unavailable for {:04X}:{:04X}: {err}",
                        vendor_id, product_id
                    );
                }
            }

            if connection_mode == "unknown" {
                connection_mode = "usb".to_string();
            }
        }
        Err(err) => {
            eprintln!(
                "[usb] Failed to open device {:04X}:{:04X}: {err}",
                vendor_id, product_id
            );
        }
    }

    CameraDevice {
        vendor_id: format!("0x{vendor_id:04X}"),
        product_id: format!("0x{product_id:04X}"),
        brand: brand.to_string(),
        model,
        manufacturer,
        connection_mode,
        supported: true,
    }
}

fn normalize_model_name(brand: &str, raw: &str) -> String {
    let trimmed = raw.trim();

    let cleaned = match brand {
        "Nikon" => trimmed
            .replace("NIKON DSC ", "")
            .replace("NIKON ", ""),
        "Fujifilm" => trimmed
            .replace("Fujifilm ", "")
            .replace("FUJIFILM ", ""),
        "Sony" => trimmed
            .replace("SONY ", "")
            .replace("Sony ", ""),
        "Canon" => trimmed
            .replace("Canon ", "")
            .replace("Canon Digital Camera ", ""),
        "Panasonic" => trimmed
            .replace("Panasonic ", "")
            .replace("LUMIX ", "LUMIX "),
        "OM System" => trimmed
            .replace("OM SYSTEM ", "")
            .replace("OLYMPUS ", ""),
        _ => trimmed.to_string(),
    };

    let normalized = cleaned.trim();
    if normalized.is_empty() {
        "Unknown Model".to_string()
    } else {
        normalized.to_string()
    }
}

fn infer_connection_mode(descriptor: &DeviceDescriptor) -> String {
    match descriptor.class_code() {
        0x06 => "still-image".to_string(),
        0x08 => "mass-storage".to_string(),
        0xEF => "composite".to_string(),
        0x00 => "usb".to_string(),
        _ => "unknown".to_string(),
    }
}
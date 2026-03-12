// Prevents an additional console window on Windows in release builds.
// This keeps the app behaving like a normal desktop application.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

/**
 * Tauri application entrypoint
 *
 * The real application logic is inside `lib.rs`.
 * This thin wrapper only forwards execution to the library run() function.
 */
fn main() {
    tdevcamera_lib::run();
}

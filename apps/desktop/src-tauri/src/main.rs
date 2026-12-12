// Ẩn cửa sổ console khi chạy bản phát hành trên Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    kotes_desktop_lib::run()
}

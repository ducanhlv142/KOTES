use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, Url, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};

const NOTIFY_SCRIPT: &str = include_str!("../../src/desktop-notify.js");

fn launcher_url() -> &'static str {
    // Trang khởi động đóng gói trong app; origin khác nhau theo hệ điều hành.
    if cfg!(windows) {
        "http://tauri.localhost/index.html?reset"
    } else {
        "tauri://localhost/index.html?reset"
    }
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Mở lần hai thì đưa cửa sổ đang chạy lên trước.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main(app)))
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("KOTES")
                .inner_size(1100.0, 780.0)
                .min_inner_size(380.0, 600.0)
                .initialization_script(NOTIFY_SCRIPT)
                .build()?;

            let open = MenuItem::with_id(app, "open", "Mở KOTES", true, None::<&str>)?;
            let server = MenuItem::with_id(app, "server", "Đổi máy chủ…", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Thoát", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &server, &quit])?;
            TrayIconBuilder::new()
                .icon(app.default_window_icon().expect("thiếu icon").clone())
                .tooltip("KOTES")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => show_main(app),
                    "server" => {
                        if let Some(w) = app.get_webview_window("main") {
                            if let Ok(url) = Url::parse(launcher_url()) {
                                let _ = w.navigate(url);
                            }
                        }
                        show_main(app);
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                        show_main(tray.app_handle());
                    }
                })
                .build(app)?;
            Ok(())
        })
        // Đóng cửa sổ thì ẩn xuống khay để vẫn nhận nhắc nhở; thoát hẳn bằng menu khay.
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let _ = window.hide();
                api.prevent_close();
            }
        })
        .run(tauri::generate_context!())
        .expect("không khởi động được KOTES");
}

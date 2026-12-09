use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager, WindowEvent,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

/// 主窗口的 label，与 tauri.conf.json 里保持一致
const MAIN_WINDOW: &str = "main";
/// 唤出快捷键候选。第一项被占用就往后试——
/// 本机上 Alt+R 已被别的程序注册（RegisterHotKey 返回 1409），
/// 死守一个键等于功能永远不可用。
const SUMMON_CANDIDATES: [&str; 4] = ["Alt+R", "Alt+`", "Ctrl+Alt+R", "Alt+Shift+R"];

#[tauri::command]
fn active_hotkey(hotkey: tauri::State<'_, String>) -> String {
    hotkey.inner().clone()
}

fn show_main(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN_WINDOW) {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let launched_by_autostart = std::env::args().any(|arg| arg == "--autostart");

    tauri::Builder::default()
        // 插件必须在 setup 之前挂到 Builder 上：
        // 在 setup 里用 app.handle().plugin() 现挂、紧接着 register，
        // 插件尚未初始化，注册会静默失败（Alt+R 就是这样一直没生效）。
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        // 已没有独立的搜索面板可切，热键只负责把主窗口叫回来
                        show_main(app);
                    }
                })
                .build(),
        )
        // 开机自启写 HKCU 的 Run 项，任务管理器能直接看到；名字固定 ToolBox。
        // --autostart 让程序知道这次是登录启动，主窗口应静默隐藏。
        .plugin(
            tauri_plugin_autostart::Builder::new()
                .app_name("ToolBox")
                .arg("--autostart")
                .build(),
        )
        // 设置页的 GitHub 链接交给系统默认浏览器打开，不在应用内新开 webview
        .plugin(tauri_plugin_opener::init())
        // 自动更新：签名与 endpoint 在 tauri.conf.json 的 plugins.updater 里
        .plugin(tauri_plugin_updater::Builder::new().build())
        // 安装完成后重启应用
        .plugin(tauri_plugin_process::init())
        .setup(move |app| {
            // 登录启动静默：主窗口立刻隐藏，便签/甘特图浮窗由前端 bootstrap 恢复。
            // 托盘与全局热键仍可把主窗口叫回来。
            if launched_by_autostart {
                if let Some(window) = app.get_webview_window(MAIN_WINDOW) {
                    let _ = window.hide();
                }
            }

            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            // ── 全局热键：窗口隐藏或失焦时也要能唤出 ──
            let mut active = String::new();
            for candidate in SUMMON_CANDIDATES {
                let Ok(shortcut) = candidate.parse::<Shortcut>() else {
                    continue;
                };

                match app.global_shortcut().register(shortcut) {
                    Ok(()) => {
                        active = candidate.to_string();
                        break;
                    }
                    Err(error) => log::warn!("快捷键 {candidate} 注册失败: {error}"),
                }
            }

            if active.is_empty() {
                log::error!("所有候选快捷键都被占用，全局唤出不可用");
            }

            // 前端通过 active_hotkey 命令读取，设置页与侧栏都显示真实的那个键
            app.manage(active);

            // ── 托盘 ──
            let show = MenuItem::with_id(app, "show", "显示主面板", true, None::<&str>)?;
            let settings = MenuItem::with_id(app, "settings", "设置", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "退出 ToolBox", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &settings, &quit])?;

            let mut builder = TrayIconBuilder::new()
                .tooltip("ToolBox")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => show_main(app),
                    "settings" => {
                        show_main(app);
                        let _ = app.emit("tray:open-settings", ());
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                builder = builder.icon(icon.clone());
            }

            builder.build(app)?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![active_hotkey])
        // 只有主窗口的关闭拦下来改成隐藏；便签/甘特图浮窗要能真的关掉
        .on_window_event(|window, event| {
            if window.label() != MAIN_WINDOW {
                return;
            }

            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}

use std::path::Path;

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

/// 桌面右键菜单的两项。
/// 每次启动都重写一遍：exe 被移动到别的目录后，旧路径会失效，
/// 重写比维护「只在首次安装时注册」的迁移逻辑便宜得多。
#[cfg(windows)]
fn register_context_menu(exe: &Path) {
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;

    let entries = [
        ("ToolBoxNewNote", "新建便签", "--new-note"),
        ("ToolBoxGantt", "打开甘特图", "--gantt"),
    ];

    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let exe_path = exe.to_string_lossy().to_string();

    for (key, label, arg) in entries {
        let path = format!("Software\\Classes\\DesktopBackground\\Shell\\{key}");
        let Ok((entry, _)) = hkcu.create_subkey(&path) else {
            continue;
        };

        let _ = entry.set_value("", &label);
        let _ = entry.set_value("Icon", &exe_path);
        let _ = entry.set_value("Position", &"Top");

        if let Ok((command, _)) = hkcu.create_subkey(format!("{path}\\command")) {
            // 路径带空格时必须加引号，否则命令行会被从空格处截断
            let _ = command.set_value("", &format!("\"{exe_path}\" {arg}"));
        }
    }
}

#[cfg(not(windows))]
fn register_context_menu(_exe: &Path) {}

/// 从命令行参数推断要打开的入口。
/// 桌面右键菜单用它自己的参数启动程序，这里转成前端能识别的查询串。
fn cli_query() -> Option<&'static str> {
    let args: Vec<String> = std::env::args().skip(1).collect();

    if args.iter().any(|arg| arg == "--gantt") {
        return Some("open=gantt");
    }
    if args.iter().any(|arg| arg == "--new-note") {
        return Some("new-note=1");
    }

    None
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // 插件必须在 setup 之前挂到 Builder 上：
        // 在 setup 里用 app.handle().plugin() 现挂、紧接着 register，
        // 插件尚未初始化，注册会静默失败（Alt+R 就是这样一直没生效）。
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        show_main(app);
                        // 让前端切回唤出面板，而不是停在原来的工具页
                        let _ = app.emit("hotkey:summon", ());
                    }
                })
                .build(),
        )
        .setup(move |app| {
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

            // ── 桌面右键菜单 ──
            if let Ok(exe) = std::env::current_exe() {
                register_context_menu(&exe);
            }

            // ── 命令行参数：--new-note / --gantt ──
            // 用 navigate 把查询串带进前端，复用已有的 ?new-note=1 与 ?open=gantt 逻辑
            if let (Some(query), Some(window)) = (cli_query(), app.get_webview_window(MAIN_WINDOW)) {
                if let Ok(mut url) = window.url() {
                    url.set_query(Some(query));
                    let _ = window.navigate(url);
                }
            }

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

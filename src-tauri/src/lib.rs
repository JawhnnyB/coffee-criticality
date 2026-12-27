use std::fs;
use std::path::PathBuf;
use tauri::Manager;

const NAMES: &[&str] = &[
    "cc.save.v2",
    "cc.save.v2.1",
    "cc.save.v2.2",
    "cc.save.v2.3",
    "cc.save.v1",
    "cc.save.v2.corrupt",
];

fn save_path(app: &tauri::AppHandle, name: &str) -> Result<PathBuf, String> {
    if !NAMES.contains(&name) {
        return Err("bad save name".into());
    }
    let dir = app.path().app_data_dir().map_err(|err| err.to_string())?;
    fs::create_dir_all(&dir).map_err(|err| err.to_string())?;
    Ok(dir.join(name))
}

#[tauri::command]
fn read_save_file(app: tauri::AppHandle, name: String) -> Result<Option<String>, String> {
    let path = save_path(&app, &name)?;
    if !path.exists() {
        return Ok(None);
    }
    fs::read_to_string(path).map(Some).map_err(|err| err.to_string())
}

#[tauri::command]
fn write_save_file(app: tauri::AppHandle, name: String, body: String) -> Result<(), String> {
    let path = save_path(&app, &name)?;
    fs::write(path, body).map_err(|err| err.to_string())
}

#[tauri::command]
fn remove_save_file(app: tauri::AppHandle, name: String) -> Result<(), String> {
    let path = save_path(&app, &name)?;
    if path.exists() {
        fs::remove_file(path).map_err(|err| err.to_string())?;
    }
    Ok(())
}

/// The game's screens are drawn for a 1280 by 720 window, words and all. In a bigger window, or full screen on a bigger
/// monitor, everything grows with it, the way Ctrl and + does in a browser. Without this the room grew and the words
/// stayed the size they were, so on a 1920 by 1080 screen they came out two thirds of the size they should be.
fn fit_words(app: &tauri::AppHandle, label: &str) {
    let Some(window) = app.get_webview_window(label) else {
        return;
    };
    let (Ok(size), Ok(scale)) = (window.inner_size(), window.scale_factor()) else {
        return;
    };
    let size = size.to_logical::<f64>(scale);
    if size.width < 1.0 || size.height < 1.0 {
        return; // minimized
    }
    let fit = (size.width / 1280.0).min(size.height / 720.0);
    let _ = window.set_zoom(((fit * 20.0).floor() / 20.0).clamp(1.0, 3.0));
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .on_window_event(|window, event| {
            if matches!(
                event,
                tauri::WindowEvent::Resized(_) | tauri::WindowEvent::ScaleFactorChanged { .. }
            ) {
                fit_words(window.app_handle(), window.label());
            }
        })
        .on_page_load(|webview, payload| {
            if payload.event() == tauri::webview::PageLoadEvent::Finished {
                fit_words(webview.app_handle(), webview.label());
            }
        })
        .invoke_handler(tauri::generate_handler![
            read_save_file,
            write_save_file,
            remove_save_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running the desktop shell");
}

use tauri::{Manager, State};
use rusqlite::{Connection, Result};
use std::sync::Mutex;
use std::fs;
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};
use std::collections::HashMap;

// the state of our application
pub struct AppState {
    db: Mutex<Connection>,
}

fn create_employees_table(conn: &Connection) -> Result<()> {
    conn.execute(
        "CREATE TABLE IF NOT EXISTS employees (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            department TEXT NOT NULL,
            skills TEXT,
            status TEXT DEFAULT 'Active'
        )",
        [],
    )?;
    Ok(())
}

fn create_tasks_table(conn: &Connection) -> Result<()> {
    conn.execute(
        "CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT,
            priority TEXT,
            deadline TEXT,
            status TEXT DEFAULT 'todo'
        )",
        [],
    )?;
    Ok(())
}

fn create_announcements_table(conn: &Connection) -> Result<()> {
    conn.execute(
        "CREATE TABLE IF NOT EXISTS announcements (
            id INTEGER PRIMARY KEY,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at INTEGER NOT NULL
        )",
        [],
    )?;
    Ok(())
}

fn create_notes_table(conn: &Connection) -> Result<()> {
    conn.execute(
        "CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY,
            content TEXT NOT NULL,
            created_at INTEGER NOT NULL
        )",
        [],
    )?;
    Ok(())
}


#[derive(serde::Serialize, Clone)]
struct Employee {
    id: i32,
    name: String,
    role: String,
    department: String,
    skills: String,
    status: String,
}

#[derive(serde::Serialize, serde::Deserialize, Clone)]
struct Task {
    id: i32,
    title: String,
    description: Option<String>,
    priority: Option<String>,
    deadline: Option<String>,
    status: String,
}

#[derive(serde::Serialize, Clone)]
struct Document {
    name: String,
    file_type: String,
    size: u64,
    last_modified: u64,
}

#[derive(serde::Serialize, Clone)]
struct Announcement {
    id: i32,
    title: String,
    content: String,
    created_at: i64,
}

#[derive(serde::Serialize, Clone)]
struct Note {
    id: i32,
    content: String,
    created_at: i64,
}


#[tauri::command]
fn add_employee(
    name: String,
    role: String,
    department: String,
    skills: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let db = state.db.lock().unwrap();
    db.execute(
        "INSERT INTO employees (name, role, department, skills) VALUES (?1, ?2, ?3, ?4)",
        &[&name, &role, &department, &skills],
    )
    .map_err(|e| e.to_string())?;
    Ok("Employee added successfully".to_string())
}

#[tauri::command]
fn get_employees(state: State<'_, AppState>) -> Result<Vec<Employee>, String> {
    let db = state.db.lock().unwrap();
    let mut stmt = db.prepare("SELECT id, name, role, department, skills, status FROM employees").map_err(|e| e.to_string())?;
    let employee_iter = stmt.query_map([], |row| {
        Ok(Employee {
            id: row.get(0)?,
            name: row.get(1)?,
            role: row.get(2)?,
            department: row.get(3)?,
            skills: row.get(4)?,
            status: row.get(5)?,
        })
    }).map_err(|e| e.to_string())?;

    let mut employees = Vec::new();
    for employee in employee_iter {
        employees.push(employee.map_err(|e| e.to_string())?);
    }
    Ok(employees)
}

#[tauri::command]
fn delete_employee(id: i32, state: State<'_, AppState>) -> Result<String, String> {
    let db = state.db.lock().unwrap();
    db.execute("DELETE FROM employees WHERE id = ?1", &[&id])
        .map_err(|e| e.to_string())?;
    Ok("Employee deleted successfully".to_string())
}

#[tauri::command]
fn add_task(
    title: String,
    description: Option<String>,
    priority: Option<String>,
    deadline: Option<String>,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let db = state.db.lock().unwrap();
    db.execute(
        "INSERT INTO tasks (title, description, priority, deadline, status) VALUES (?1, ?2, ?3, ?4, 'todo')",
        &[&title, &description.unwrap_or_default(), &priority.unwrap_or_default(), &deadline.unwrap_or_default()],
    )
    .map_err(|e| e.to_string())?;
    Ok("Task added successfully".to_string())
}

#[tauri::command]
fn get_tasks(state: State<'_, AppState>) -> Result<Vec<Task>, String> {
    let db = state.db.lock().unwrap();
    let mut stmt = db.prepare("SELECT id, title, description, priority, deadline, status FROM tasks").map_err(|e| e.to_string())?;
    let task_iter = stmt.query_map([], |row| {
        Ok(Task {
            id: row.get(0)?,
            title: row.get(1)?,
            description: row.get(2)?,
            priority: row.get(3)?,
            deadline: row.get(4)?,
            status: row.get(5)?,
        })
    }).map_err(|e| e.to_string())?;

    let mut tasks = Vec::new();
    for task in task_iter {
        tasks.push(task.map_err(|e| e.to_string())?);
    }
    Ok(tasks)
}

#[tauri::command]
fn update_task_status(id: i32, status: String, state: State<'_, AppState>) -> Result<String, String> {
    let db = state.db.lock().unwrap();
    db.execute("UPDATE tasks SET status = ?1 WHERE id = ?2", &[&status, &id.to_string()])
        .map_err(|e| e.to_string())?;
    Ok("Task status updated successfully".to_string())
}

#[tauri::command]
fn list_documents(app: tauri::AppHandle) -> Result<Vec<Document>, String> {
    let data_dir = app.path().app_data_dir().unwrap();
    let documents_dir = data_dir.join("documents");
    let mut documents = Vec::new();

    for entry in fs::read_dir(documents_dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.is_file() {
            let metadata = fs::metadata(&path).map_err(|e| e.to_string())?;
            let file_name = path.file_name().unwrap().to_str().unwrap().to_string();
            let file_type = path.extension().unwrap_or_default().to_str().unwrap_or_default().to_string();
            
            documents.push(Document {
                name: file_name,
                file_type,
                size: metadata.len(),
                last_modified: metadata.modified().map_err(|e| e.to_string())?.duration_since(std::time::UNIX_EPOCH).unwrap().as_secs(),
            });
        }
    }

    Ok(documents)
}

#[tauri::command]
fn add_announcement(title: String, content: String, state: State<'_, AppState>) -> Result<String, String> {
    let db = state.db.lock().unwrap();
    let now = SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs() as i64;
    db.execute(
        "INSERT INTO announcements (title, content, created_at) VALUES (?1, ?2, ?3)",
        &[&title, &content, &now.to_string()],
    ).map_err(|e| e.to_string())?;
    Ok("Announcement added".to_string())
}

#[tauri::command]
fn get_announcements(state: State<'_, AppState>) -> Result<Vec<Announcement>, String> {
    let db = state.db.lock().unwrap();
    let mut stmt = db.prepare("SELECT id, title, content, created_at FROM announcements ORDER BY created_at DESC").map_err(|e| e.to_string())?;
    let iter = stmt.query_map([], |row| {
        Ok(Announcement {
            id: row.get(0)?,
            title: row.get(1)?,
            content: row.get(2)?,
            created_at: row.get(3)?,
        })
    }).map_err(|e| e.to_string())?;

    let mut result = Vec::new();
    for item in iter {
        result.push(item.map_err(|e| e.to_string())?);
    }
    Ok(result)
}

#[tauri::command]
fn add_note(content: String, state: State<'_, AppState>) -> Result<String, String> {
    let db = state.db.lock().unwrap();
    let now = SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs() as i64;
    db.execute(
        "INSERT INTO notes (content, created_at) VALUES (?1, ?2)",
        &[&content, &now.to_string()],
    ).map_err(|e| e.to_string())?;
    Ok("Note added".to_string())
}

#[tauri::command]
fn get_notes(state: State<'_, AppState>) -> Result<Vec<Note>, String> {
    let db = state.db.lock().unwrap();
    let mut stmt = db.prepare("SELECT id, content, created_at FROM notes ORDER BY created_at DESC").map_err(|e| e.to_string())?;
    let iter = stmt.query_map([], |row| {
        Ok(Note {
            id: row.get(0)?,
            content: row.get(1)?,
            created_at: row.get(2)?,
        })
    }).map_err(|e| e.to_string())?;

    let mut result = Vec::new();
    for item in iter {
        result.push(item.map_err(|e| e.to_string())?);
    }
    Ok(result)
}

#[tauri::command]
fn get_task_status_counts(state: State<'_, AppState>) -> Result<HashMap<String, i32>, String> {
    let db = state.db.lock().unwrap();
    let mut stmt = db.prepare("SELECT status, COUNT(*) FROM tasks GROUP BY status").map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], |row| {
        Ok((row.get(0)?, row.get(1)?))
    }).map_err(|e| e.to_string())?;

    let mut counts = HashMap::new();
    for row in rows {
        let (status, count): (String, i32) = row.map_err(|e| e.to_string())?;
        counts.insert(status, count);
    }
    Ok(counts)
}


#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let data_dir = app.path().app_data_dir().expect("failed to get app data dir");
            if !data_dir.exists() {
                std::fs::create_dir_all(&data_dir).expect("failed to create app data dir");
            }
            let documents_dir = data_dir.join("documents");
             if !documents_dir.exists() {
                std::fs::create_dir_all(&documents_dir).expect("failed to create documents dir");
            }

            let db_path = data_dir.join("office_management.db");
            let conn = Connection::open(&db_path).expect("failed to open database");
            create_employees_table(&conn).expect("failed to create employees table");
            create_tasks_table(&conn).expect("failed to create tasks table");
            create_announcements_table(&conn).expect("failed to create announcements table");
            create_notes_table(&conn).expect("failed to create notes table");
            app.manage(AppState {
                db: Mutex::new(conn),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            add_employee, 
            get_employees, 
            delete_employee,
            add_task,
            get_tasks,
            update_task_status,
            list_documents,
            add_announcement,
            get_announcements,
            add_note,
            get_notes,
            get_task_status_counts
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
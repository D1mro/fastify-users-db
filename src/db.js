import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Файл базы лежит в корне проекта и создаётся сам при первом запуске
const db = new DatabaseSync(path.join(__dirname, '..', 'users.db'))

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE
  )
`)

// При первом запуске добавим пару пользователей, чтобы список не был пустым
const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get()
if (count === 0) {
  const insert = db.prepare('INSERT INTO users (name, email) VALUES (?, ?)')
  insert.run('Иван Петров', 'ivan@example.com')
  insert.run('Мария Смирнова', 'maria@example.com')
}

export function getUsers() {
  return db.prepare('SELECT * FROM users ORDER BY id').all()
}

export function findUserByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email)
}

export function createUser(name, email) {
  return db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run(name, email)
}

export default db

export function getUserById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id)
}

export function updateUser(id, name, email) {
  return db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name, email, id)
}

export function deleteUser(id) {
  return db.prepare('DELETE FROM users WHERE id = ?').run(id)
}

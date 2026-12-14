import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Fastify from 'fastify'
import fastifyStatic from '@fastify/static'
import fastifyView from '@fastify/view'
import fastifyFormbody from '@fastify/formbody'
import pug from 'pug'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = Fastify({ logger: true })

app.register(fastifyStatic, {
  root: path.join(__dirname, '..', 'public'),
  prefix: '/public/',
})

app.register(fastifyView, {
  engine: { pug },
  root: path.join(__dirname, '..', 'views'),
})

app.register(fastifyFormbody)

// Пока храним пользователей в массиве, базу подключим позже
const users = [
  { id: 1, name: 'Иван Петров', email: 'ivan@example.com' },
  { id: 2, name: 'Мария Смирнова', email: 'maria@example.com' },
]
let nextId = 3

function validateUser(data) {
  const errors = []
  const name = (data.name || '').trim()
  const email = (data.email || '').trim()

  if (name.length < 2) {
    errors.push('Имя должно содержать хотя бы 2 символа')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Введите корректный email')
  }
  return { errors, name, email }
}

app.get('/', async (request, reply) => {
  return reply.redirect('/users')
})

app.get('/users', async (request, reply) => {
  return reply.view('users/index.pug', { users })
})

app.get('/users/create', async (request, reply) => {
  return reply.view('users/new.pug', { errors: [], user: {} })
})

app.post('/users', async (request, reply) => {
  const { errors, name, email } = validateUser(request.body)

  if (errors.length > 0) {
    return reply.code(400).view('users/new.pug', { errors, user: request.body })
  }

  users.push({ id: nextId, name, email })
  nextId += 1
  return reply.redirect('/users')
})

const port = Number(process.env.PORT) || 3000

app.listen({ port, host: '0.0.0.0' }, (err) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }
})

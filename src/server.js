import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Fastify from 'fastify'
import fastifyStatic from '@fastify/static'
import fastifyView from '@fastify/view'
import fastifyFormbody from '@fastify/formbody'
import pug from 'pug'
import {
  getUsers,
  getUserById,
  findUserByEmail,
  createUser,
  updateUser,
  deleteUser,
} from './db.js'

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

// Проверяем, что email не занят другим пользователем.
// При редактировании сам пользователь не считается.
function isEmailTaken(email, currentId) {
  const existing = findUserByEmail(email)
  return existing !== undefined && existing.id !== currentId
}

app.get('/', async (request, reply) => {
  return reply.redirect('/users')
})

app.get('/users', async (request, reply) => {
  const users = getUsers()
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

  if (isEmailTaken(email)) {
    return reply.code(400).view('users/new.pug', {
      errors: ['Пользователь с таким email уже есть'],
      user: request.body,
    })
  }

  createUser(name, email)
  return reply.redirect('/users')
})

app.get('/users/:id/edit', async (request, reply) => {
  const user = getUserById(Number(request.params.id))

  if (!user) {
    return reply.code(404).view('notFound.pug')
  }

  return reply.view('users/edit.pug', { errors: [], user })
})

app.post('/users/:id/edit', async (request, reply) => {
  const id = Number(request.params.id)
  const user = getUserById(id)

  if (!user) {
    return reply.code(404).view('notFound.pug')
  }

  const { errors, name, email } = validateUser(request.body)
  const formUser = { id, name: request.body.name, email: request.body.email }

  if (errors.length > 0) {
    return reply.code(400).view('users/edit.pug', { errors, user: formUser })
  }

  if (isEmailTaken(email, id)) {
    return reply.code(400).view('users/edit.pug', {
      errors: ['Пользователь с таким email уже есть'],
      user: formUser,
    })
  }

  updateUser(id, name, email)
  return reply.redirect('/users')
})

app.post('/users/:id/delete', async (request, reply) => {
  deleteUser(Number(request.params.id))
  return reply.redirect('/users')
})

const port = Number(process.env.PORT) || 3000

app.listen({ port, host: '0.0.0.0' }, (err) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }
})

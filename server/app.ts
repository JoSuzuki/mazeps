import 'react-router'
import { createRequestHandler } from '@react-router/express'
import express from 'express'
import type { ExtendedError, Server } from 'socket.io'
import { registerDuoRegnaHandlers } from './duo-regna/socket-handler'
import { registerSantoriniHandlers } from './santorini/socket-handler'
import type { PrismaClient } from '~/generated/prisma/client'
import { refreshCurrentUser } from '~/lib/current-user.server'
import prisma from '~/lib/prisma'
import { sessionStorage } from '~/services/session'
import type { CurrentUser } from '~/services/session'

declare module 'react-router' {
  interface AppLoadContext {
    prisma: PrismaClient
    currentUser?: CurrentUser
    cspNonce: string
    io: Server
  }
}

export const app = express()

export const socket = (io: Server) => {
  io.use(async (socket, next) => {
    try {
      const session = await sessionStorage.getSession(
        socket.handshake.headers.cookie,
      )
      const currentUser = session.get('user') as unknown as CurrentUser
      if (!currentUser) {
        return next(new Error('Não autorizado, por favor faça login'))
      }
      currentUser.id = Number(currentUser.id)
      currentUser.isSupporter = Boolean(currentUser.isSupporter)
      socket.data.currentUser = currentUser
      next()
    } catch (error) {
      next(error as unknown as ExtendedError)
    }
  })

  io.on('connection', (socket) => {
    console.log(
      `User connected: ${socket.data.currentUser.nickname}, ${socket.id}`,
    )

    registerSantoriniHandlers(io, socket)
    registerDuoRegnaHandlers(io, socket)
  })
}

app.use(
  createRequestHandler({
    build: () => import('virtual:react-router/server-build'),
    async getLoadContext(request, response) {
      const session = await sessionStorage.getSession(request.headers.cookie)
      const sessionUser = session.get('user') as unknown as
        | CurrentUser
        | undefined

      // Função, apelido etc. vêm do banco (com cache de 30s), então mudar a
      // função de alguém vale sem precisar sair e entrar de novo.
      const currentUser = sessionUser
        ? ((await refreshCurrentUser(prisma, sessionUser)) ?? undefined)
        : undefined

      return {
        prisma,
        currentUser,
        io: response.locals.io,
        cspNonce: response.locals.cspNonce,
      }
    },
  }),
)

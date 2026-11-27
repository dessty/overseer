import { createServer as createHttp, type Server } from 'node:http'
import { emptyGraph, type Graph, type ProjectConfig } from './types.js'

export type ServerOptions = {
  projects?: ProjectConfig[]
  graphFor?: (projectId: string) => Graph
  hooksInstalled?: boolean
}

export type Running = {
  port: number
  close: () => Promise<void>
}

export function createApp(options: ServerOptions = {}) {
  const projects = options.projects ?? []
  const graphFor =
    options.graphFor ??
    (() => emptyGraph(projects[0]))

  const server: Server = createHttp((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    res.setHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:5173')
    res.setHeader('Content-Type', 'application/json')
    if (req.method !== 'GET') {
      res.writeHead(405)
      res.end(JSON.stringify({ error: 'read only' }))
      return
    }
    if (url.pathname === '/health') {
      res.writeHead(200)
      res.end(
        JSON.stringify({
          ok: true,
          hooks: options.hooksInstalled ? 'on' : 'off',
        }),
      )
      return
    }
    if (url.pathname === '/projects') {
      const current = url.searchParams.get('current') ?? projects[0]?.id ?? null
      res.writeHead(200)
      res.end(JSON.stringify({ projects, current }))
      return
    }
    if (url.pathname === '/graph') {
      const id = url.searchParams.get('project') ?? projects[0]?.id ?? ''
      const project = projects.find((item) => item.id === id)
      const graph = project ? graphFor(project.id) : emptyGraph()
      res.writeHead(200)
      res.end(JSON.stringify(graph))
      return
    }
    res.writeHead(404)
    res.end(JSON.stringify({ error: 'not found' }))
  })

  return {
    listen(port = 0, host = '127.0.0.1'): Promise<Running> {
      if (host !== '127.0.0.1') {
        return Promise.reject(new Error('reader binds 127.0.0.1 only'))
      }
      return new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(port, host, () => {
          const address = server.address()
          const live = typeof address === 'object' && address ? address.port : port
          resolve({
            port: live,
            close: () =>
              new Promise((done, fail) => {
                server.close((error) => (error ? fail(error) : done()))
              }),
          })
        })
      })
    },
  }
}

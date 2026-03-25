/**
 * 로컬 개발용 API 서버
 * Vercel 서버리스 함수를 Node.js HTTP 서버로 에뮬레이션합니다.
 * 실행: node server.js (또는 npm run dev:api)
 */

import { createServer } from 'http'
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const __dirname = dirname(fileURLToPath(import.meta.url))
const PORT = 3001

function parseBody(req) {
  return new Promise((resolve) => {
    let body = ''
    req.on('data', chunk => body += chunk)
    req.on('end', () => {
      try { resolve(JSON.parse(body)) } catch { resolve({}) }
    })
  })
}

function mockResponse(res) {
  const headers = {}
  return {
    status(code) { this._status = code; return this },
    setHeader(k, v) { headers[k] = v; return this },
    json(data) {
      res.writeHead(this._status || 200, { 'Content-Type': 'application/json', ...headers })
      res.end(JSON.stringify(data))
    },
    _status: 200,
    query: {},
    body: {},
    method: 'GET',
  }
}

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`)
  const path = url.pathname

  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  const mockRes = mockResponse(res)
  mockRes.method = req.method

  if (path === '/api/financial') {
    const query = {}
    url.searchParams.forEach((v, k) => query[k] = v)
    mockRes.query = query
    const { default: handler } = await import('./api/financial.js')
    await handler({ method: req.method, query }, mockRes)
  } else if (path === '/api/analyze') {
    const body = await parseBody(req)
    mockRes.body = body
    const { default: handler } = await import('./api/analyze.js')
    await handler({ method: req.method, body, query: {} }, mockRes)
  } else {
    res.writeHead(404)
    res.end('Not Found')
  }
}

createServer(handleRequest).listen(PORT, () => {
  console.log(`로컬 API 서버 실행 중: http://localhost:${PORT}`)
  console.log('DART_API_KEY:', process.env.DART_API_KEY ? '설정됨 ✓' : '미설정 ✗')
  console.log('GEMINI_API_KEY:', process.env.GEMINI_API_KEY ? '설정됨 ✓' : '미설정 ✗')
})

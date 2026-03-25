/**
 * OpenDart API에서 기업 고유번호 목록(corp.xml ZIP)을 다운로드하고
 * public/corpCode.json 으로 변환·저장하는 1회성 설정 스크립트
 *
 * 실행: npm run fetch-corp
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import AdmZip from 'adm-zip'
import { parseStringPromise } from 'xml2js'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const PUBLIC_DIR = join(ROOT, 'public')
const OUT_PATH = join(PUBLIC_DIR, 'corpCode.json')

const API_KEY = process.env.DART_API_KEY
if (!API_KEY) {
  console.error('DART_API_KEY가 .env.local에 설정되지 않았습니다.')
  process.exit(1)
}

async function downloadBuffer(url) {
  const response = await fetch(url, { redirect: 'follow' })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`)
  }
  const arrayBuffer = await response.arrayBuffer()
  return Buffer.from(arrayBuffer)
}

async function main() {
  if (!existsSync(PUBLIC_DIR)) {
    mkdirSync(PUBLIC_DIR, { recursive: true })
  }

  const url = `https://opendart.fss.or.kr/api/corpCode.xml?crtfc_key=${API_KEY}`
  console.log('OpenDart에서 기업 코드 목록 다운로드 중...')

  let zipBuffer
  try {
    zipBuffer = await downloadBuffer(url)
  } catch (err) {
    console.error('다운로드 실패:', err.message)
    process.exit(1)
  }

  console.log('ZIP 압축 해제 중...')
  const zip = new AdmZip(zipBuffer)
  const entry = zip.getEntries().find(e => e.entryName.toUpperCase().includes('CORPCODE'))
  if (!entry) {
    console.error('CORPCODE.xml 파일을 ZIP 내에서 찾을 수 없습니다.')
    process.exit(1)
  }

  const xmlContent = zip.readAsText(entry, 'utf8')

  console.log('XML 파싱 중...')
  const parsed = await parseStringPromise(xmlContent, { explicitArray: false })
  const list = parsed?.result?.list

  if (!Array.isArray(list)) {
    console.error('예상치 못한 XML 구조입니다.')
    process.exit(1)
  }

  const corps = list.map(item => ({
    corp_code: item.corp_code,
    corp_name: item.corp_name,
    stock_code: item.stock_code || '',
    modify_date: item.modify_date,
  }))

  writeFileSync(OUT_PATH, JSON.stringify(corps), 'utf8')
  console.log(`완료: ${corps.length.toLocaleString()}개 기업 정보를 public/corpCode.json에 저장했습니다.`)
}

main()

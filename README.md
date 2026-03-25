# 재무 인사이트 — 기업 재무 데이터 시각화 분석 서비스

OpenDart 공시 데이터 기반으로 기업 재무 정보를 시각화하고, Gemini AI로 누구나 이해할 수 있게 분석해주는 웹 서비스입니다.

## 기능

- **기업 검색**: 115,000+ 기업을 회사명 또는 종목코드로 검색
- **재무 시각화**: 재무상태표, 손익계산서, 수익성 지표 차트 (Recharts)
- **AI 분석**: Gemini 2.0/2.5 Flash로 쉬운 언어 재무 해설

## 기술 스택

| 영역 | 기술 |
|------|------|
| 프론트엔드 | React + Vite |
| 차트 | Recharts |
| 스타일 | Tailwind CSS |
| API 프록시 | Vercel Serverless Functions |
| 배포 | Vercel |

## 로컬 개발 설정

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.local` 파일을 생성하고 API 키를 입력합니다:

```
DART_API_KEY=발급받은_OpenDart_API_키
GEMINI_API_KEY=발급받은_Gemini_API_키
```

### 3. 기업 코드 목록 다운로드 (최초 1회)

```bash
npm run fetch-corp
```

`public/corpCode.json` 파일이 생성됩니다 (약 115,000개 기업).

### 4. 개발 서버 실행

```bash
npm run dev
```

로컬 API 서버(포트 3001)와 Vite 개발 서버(포트 5173)가 함께 실행됩니다.
브라우저에서 **http://localhost:5173** 으로 접속하세요.

> API 요청은 Vite가 자동으로 localhost:3001로 프록시합니다.

## Vercel 배포

### 1. Vercel 대시보드에서 환경 변수 설정

프로젝트 설정 → Environment Variables에 다음 추가:

| 이름 | 값 |
|------|-----|
| `DART_API_KEY` | OpenDart API 인증키 |
| `GEMINI_API_KEY` | Google Gemini API 키 |

### 2. 배포

```bash
vercel deploy --prod
```

또는 GitHub 연동 후 push 시 자동 배포

## 프로젝트 구조

```
Finance/
├── api/                    # Vercel 서버리스 API 라우트
│   ├── financial.js        # OpenDart 재무 데이터 프록시
│   └── analyze.js          # Gemini AI 분석 프록시
├── public/
│   └── corpCode.json       # 기업 코드 목록 (fetch-corp 실행 후 생성)
├── scripts/
│   └── fetchCorpCode.js    # 기업 코드 다운로드 스크립트
└── src/
    ├── components/
    │   ├── SearchCompany.jsx       # 기업 검색
    │   ├── FinancialDashboard.jsx  # 대시보드 (연도/보고서 선택)
    │   ├── FinancialCharts.jsx     # Recharts 차트 모음
    │   └── AIAnalysis.jsx          # Gemini AI 분석
    └── utils/
        └── api.js                  # API 호출 헬퍼
```

## API 키 발급

- **OpenDart**: https://opendart.fss.or.kr → 인증키 신청/관리
- **Gemini**: https://aistudio.google.com → API 키 발급

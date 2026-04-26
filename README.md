# 동네세일 생중계

우리 동네 마트·슈퍼의 마감 세일 정보를 실시간으로 제보하고 공유하는 토스 미니앱입니다.

## 주요 기능

- **세일 피드** — 동네별 마감 세일 카드 목록 조회
- **제보하기** — 세일 정보 직접 등록 (상품명, 가격, 위치, 사진)
- **검증하기** — 다른 사용자의 제보에 "맞아요 / 아니에요" 투표
- **동네 선택** — 서울 주요 동 + 직접 입력 지원
- **배너 광고** — TossAds 배너 (3건 이상 피드 시 노출)

## 기술 스택

| 분류 | 기술 |
|------|------|
| 프레임워크 | React 19 + TypeScript + Vite |
| 스타일 | Tailwind CSS v4 + TDS Mobile |
| 상태 관리 | TanStack Query v5 |
| 백엔드 | Supabase (PostgreSQL) |
| 애니메이션 | GSAP + Lenis |
| 플랫폼 | AppsInToss (앱인토스) Web Framework |

## 시작하기

```bash
npm install
npm run dev
```

> 토스 개발 환경(`granite dev`)이 필요합니다.

## 빌드 & 배포

```bash
npm run build   # 타입 체크 + Vite 빌드
npm run deploy  # 앱인토스 배포
```

## 프로젝트 구조

```
src/
├── components/   # SaleCard, BannerAd, BottomNav 등
├── hooks/        # useSales, useVerify, useReport, useNeighborhood 등
└── pages/        # FeedPage, ReportPage, EditSalePage, SettingsPage
```

## 환경 변수

`.env` 파일에 Supabase 접속 정보를 설정합니다.

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

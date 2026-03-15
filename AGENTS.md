# 동네 마트 타임세일 알림판 — AGENTS.md

> 이 파일은 AI 에이전트가 이 프로젝트를 이해하고 작업하기 위한 핵심 가이드입니다.
> 변경사항이 생기면 이 파일을 먼저 업데이트하세요.

---

## 프로젝트 개요

**앱 이름**: 동네 마트 타임세일 알림판
**플랫폼**: 토스 미니앱 (앱인토스, Apps in Toss)
**목적**: 동네 주민들이 근처 마트의 마감 세일 정보를 실시간으로 공유하고, 재고 현황을 서로 검증하는 커뮤니티 앱

### 핵심 컨셉
- 세일 피드: 동네 마트의 타임세일/마감세일 목록 조회
- 제보하기: 주민이 직접 세일 정보 등록 (사진 + 수동 입력)
- 재고 검증: "아직 있어요(10P)" / "품절됐어요(50P)" 크라우드소싱 검증
- 포인트 시스템: 기여 보상 (제보 100P, 검증 10~50P)

---

## 기술 스택

### 프론트엔드
- **플랫폼**: 앱인토스 Web Framework (`@apps-in-toss/web-framework`)
- **번들러**: Vite
- **UI 프레임워크**: React (TDS 컴포넌트 활용)
- **디자인 시스템**: TDS (Toss Design System)
- **애니메이션**: GSAP
- **스크롤**: Lenis
- **아이콘**: Lucide Icons

### 백엔드
- **BaaS**: Supabase
  - 데이터베이스: PostgreSQL
  - 인증: Supabase Auth (또는 토스 로그인 연동)
  - 실시간: Supabase Realtime (세일 피드 실시간 업데이트)

### 빌드 및 배포
- 빌드 결과물: `.ait` 파일
- 배포: 토스 앱인토스 콘솔 업로드 → 토스 CDN

---

## 빌드 명령어

```bash
# 개발 서버
npm run dev        # Vite dev server (브라우저 테스트용)
ait dev            # Granite dev server (토스 앱 환경 테스트용)

# 배포 빌드
npm run build      # Vite production build
ait build          # Granite production build → .ait 파일 생성
```

---

## 앱인토스 SDK 규칙

> **⚠️ 중요**: SDK 2.x 사용 필수. 2026년 3월 23일 이후 SDK 1.x 동작 불가.

- 공식 개발자센터: https://developers-apps-in-toss.toss.im/
- 예제 코드: https://github.com/toss/apps-in-toss-examples
- 커뮤니티: https://techchat-apps-in-toss.toss.im/
- 항상 `@apps-in-toss/web-framework` 2.x 이상 버전 사용

### SDK Safety Pattern (필수 — 모든 SDK API 호출에 적용)

```typescript
// Step 1: Dynamic import (번들 최적화, static import 금지)
const { someAPI } = await import('@apps-in-toss/web-framework');

// Step 2: isSupported 체크 (웹 환경 graceful degradation)
if (someAPI.isSupported() !== true) {
  // mock 동작 제공 (웹/개발 환경에서도 앱이 동작해야 함)
  return;
}

// Step 3: cleanup 패턴 (메모리 누수 방지)
const cleanup = someAPI({ onEvent, onError });
return () => cleanup?.();
```

> ❌ **절대 금지**: `import { someAPI } from '@apps-in-toss/web-framework'` (static import)

### 환경 감지 패턴

```typescript
const env = getOperationalEnvironment(); // 'web' | 'toss' | 'sandbox'
// web     → 브라우저 개발 환경 → mock 데이터, console.log
// sandbox → 토스 테스트 환경  → 테스트 데이터
// toss    → 프로덕션          → 실제 SDK API
```

### granite.config.ts 필수 설정

```typescript
export default defineConfig({
  brand: {
    appName: 'mart-sale',
    displayName: '동네 마트 타임세일',
  },
  navigationBar: {
    withBackButton: true,   // 필수 — 없으면 심사 반려
    withHomeButton: true,   // 필수 — 없으면 심사 반려
  },
});
```

---

## 데이터 모델

### sales (세일 정보)
```
id           uuid  PK
mart_name    text        마트 이름
item_name    text        상품 이름
price        integer     세일 가격 (원)
end_date     text        마감 일시 설명 (예: "오늘 20:00")
is_urgent    boolean     오늘 마감 여부
status       enum        active | soldout
image_url    text?       제보 사진 URL
reported_by  uuid        FK → users
created_at   timestamptz
```

### verifications (검증)
```
id           uuid  PK
sale_id      uuid  FK → sales
user_id      uuid  FK → users
type         enum  available | soldout
points       integer  10 or 50
created_at   timestamptz
```

### users (포인트/프로필)
```
id           uuid  PK (Supabase Auth UID)
nickname     text
points       integer  default 0
neighborhood text     동네명 (예: 망월동)
```

---

## 핵심 화면

1. **피드 (홈)**: 세일 카드 목록, 긴급(오늘마감) 배지, 재고 검증 버튼
2. **제보 폼**: 사진 업로드 + 수동 입력, 날짜 선택, 제출 → 100P
3. **내 정보**: 포인트 현황, 제보 내역 (추후 구현)

---

## 개발 규칙

1. **컴포넌트**: TDS 컴포넌트 우선 사용, 없는 경우에만 커스텀 구현
2. **스타일**: Tailwind CSS v4 (TDS와 병행 가능)
3. **상태관리**: React useState/useContext → 복잡해지면 Zustand 도입
4. **API**: Supabase JS Client (`@supabase/supabase-js`)
5. **환경변수**: `.env` 파일에 Supabase URL/ANON KEY 관리 (절대 커밋 금지)
6. **에러처리**: 네트워크 오류 시 TDS 토스트/모달로 사용자에게 피드백
7. **모바일 우선**: max-w-md, 터치 인터랙션, 햅틱 피드백 고려
8. **SDK import**: 반드시 Dynamic Import + isSupported 패턴 사용
9. **alert/confirm 금지**: 반드시 TDS 모달 또는 shadcn-ui AlertDialog 사용

### TDS (Toss Design System) — 비게임 앱 필수

```typescript
import '@toss/tds-mobile/style.css'; // 전역 CSS 반드시 포함
import { Button, Text, ... } from '@toss/tds-mobile';
```

- 패키지: `@toss/tds-mobile`
- 가이드: https://tossmini-docs.toss.im/tds-mobile

### 네이밍 컨벤션

| 대상 | 패턴 | 예시 |
|------|------|------|
| Hook | `use{Feature}.ts` | `useSales.ts` |
| Component | `{Feature}.tsx` | `SaleCard.tsx` |
| Page | `{Feature}Page.tsx` | `FeedPage.tsx` |
| Supabase 함수 | `{action}{Entity}` | `fetchSales`, `insertVerification` |

### 경로 별칭 (Path Alias)

```typescript
import { Button } from '@/components/ui/button'; // → src/components/ui/button
```

### 표준 Hook 인터페이스

```typescript
interface UseFeatureReturn {
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: Error | null;
  isSupported: boolean;
  environment: 'web' | 'toss' | 'sandbox';
}
```

---

## 출시 전 준수 체크리스트 (심사 반려 방지)

> 코드 작성 전과 출시 전 모두 확인할 것

- [ ] `granite.config.ts`에 `withBackButton: true`, `withHomeButton: true` 설정
- [ ] `brand.displayName`과 `<title>`, `<meta og:title>` 앱 이름 통일
- [ ] `<meta name="viewport">`에 `user-scalable=no` 포함
- [ ] 자체 헤더/백버튼/햄버거 메뉴 구현하지 않음 (네이티브 사용)
- [ ] `alert()`/`confirm()` 미사용 — TDS 모달 대체
- [ ] 로그인은 인트로 화면 이후에 진행
- [ ] 외부 앱/브라우저로 이동 없이 미니앱 내 완결
- [ ] 앱 설치 유도 문구/배너/마켓 링크 없음
- [ ] SDK Dynamic Import + isSupported 패턴 준수
- [ ] 웹 환경(web)에서도 mock으로 정상 동작 확인

---

## 관련 스킬 카탈로그

스킬이 있는 기능은 **반드시 해당 스킬을 먼저 호출**한다.

| Skill | 용도 |
|-------|------|
| `/appintoss-login` | 토스 로그인 전체 구현 (OAuth2, JWT, Supabase 연동) |
| `/appintoss-tds-mobile` | TDS 디자인 시스템 가이드 (비게임 필수) |
| `/appintoss-nongame-launch-checklist` | 출시 전 11단계 최종 검수 |
| `/appintoss-smart-message` | 마케팅 푸시 메시지 소재 생성 |

---

## 프로젝트 구조 (예정)

```
마트세일/
├── AGENTS.md              ← 이 파일
├── docs/
│   └── plans/             ← 설계 문서
├── src/
│   ├── components/        ← UI 컴포넌트
│   ├── pages/             ← 화면 (Feed, Report, Profile)
│   ├── lib/
│   │   └── supabase.ts    ← Supabase 클라이언트
│   ├── hooks/             ← 커스텀 훅
│   ├── types/             ← TypeScript 타입
│   └── main.tsx
├── public/
├── index.html
├── vite.config.ts
├── package.json
└── .env                   ← Supabase 환경변수 (gitignore)
```

---

## 공식 문서 링크

| 문서 | URL |
|------|-----|
| SDK Overview (LLM) | https://developers-apps-in-toss.toss.im/llms.txt |
| SDK Full Docs (LLM) | https://developers-apps-in-toss.toss.im/llms-full.txt |
| 개발자 센터 | https://developers-apps-in-toss.toss.im |
| 로그인 (Login) | https://developers-apps-in-toss.toss.im/login/develop.html |
| 권한 (Permission) | https://developers-apps-in-toss.toss.im/bedrock/reference/framework/권한/permission.html |
| 카메라 (Camera) | https://developers-apps-in-toss.toss.im/bedrock/reference/framework/미디어/camera.html |
| 뒤로가기 (Back) | https://developers-apps-in-toss.toss.im/bedrock/reference/framework/이벤트제어/back-event.html |
| 네비게이션바 (NavBar) | https://developers-apps-in-toss.toss.im/bedrock/reference/framework/UI/NavigationBar.html |
| TDS Mobile (Web) | https://tossmini-docs.toss.im/tds-mobile |

---

## 참고: 프로토타입

`prototype.html` 파일이 있는 경우 — 이 앱의 원본 디자인/인터랙션 레퍼런스입니다.
새 구현 시 이 프로토타입의 UX 패턴(카드 디자인, 토스트 알림, 포인트 애니메이션 등)을 유지하세요.

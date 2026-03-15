# 동네 마트 타임세일 알림판 — Design Document

**Date**: 2026-03-15
**Status**: Approved

---

## 1. 프로젝트 개요

동네 주민들이 근처 마트의 마감 세일 정보를 실시간으로 공유하고, 재고 현황을 크라우드소싱으로 검증하는 토스 미니앱.

**핵심 가치**: 포인트 보상으로 참여를 유도하여 정보의 신뢰성과 최신성을 유지한다.

---

## 2. 결정 사항

| 항목 | 결정 | 이유 |
|------|------|------|
| 플랫폼 | 앱인토스 Web Framework | 토스 3,000만 유저 기반 |
| 백엔드 | Supabase | 실시간 가능, 빠른 개발 |
| 인증 | 토스 로그인 (`appLogin()`) | 별도 가입 불필요, UX 최적 |
| 사진 | 업로드만 (AI 없음) | MVP 범위 유지 |
| 동네 설정 | 최초 로그인 시 수동 입력 | GPS 없이 단순하게 |
| 아키텍처 | React Router + TanStack Query | 확장성, 뒤로가기 연동 |

---

## 3. 아키텍처

```
앱인토스 (토스 앱)
    │
    ▼
React + Vite + @apps-in-toss/web-framework (SDK 2.x)
    │
    ├── 라우팅: React Router DOM
    │   ├── /          → OnboardingPage
    │   ├── /feed      → FeedPage (기본 화면)
    │   ├── /report    → ReportPage
    │   └── /profile   → ProfilePage
    │
    ├── 데이터: TanStack Query + Supabase JS Client
    │
    └── 백엔드: Supabase
        ├── DB: PostgreSQL (sales, verifications, users)
        ├── Auth: 토스 로그인 → Supabase JWT
        └── Storage: 제보 사진 (bucket: sale-images)
```

---

## 4. 데이터 모델

### sales
```sql
id           uuid PRIMARY KEY DEFAULT gen_random_uuid()
mart_name    text NOT NULL
item_name    text NOT NULL
price        integer NOT NULL
end_date     text NOT NULL        -- "오늘 20:00", "내일 마감" 등
is_urgent    boolean DEFAULT false
status       text DEFAULT 'active' CHECK (status IN ('active', 'soldout'))
image_url    text
reported_by  uuid REFERENCES users(id)
neighborhood text NOT NULL
created_at   timestamptz DEFAULT now()
```

### verifications
```sql
id           uuid PRIMARY KEY DEFAULT gen_random_uuid()
sale_id      uuid REFERENCES sales(id) ON DELETE CASCADE
user_id      uuid REFERENCES users(id)
type         text CHECK (type IN ('available', 'soldout'))
points       integer NOT NULL  -- 10 or 50
created_at   timestamptz DEFAULT now()
UNIQUE (sale_id, user_id)      -- 1인 1회 검증
```

### users
```sql
id           uuid PRIMARY KEY  -- Supabase Auth UID
nickname     text
points       integer DEFAULT 0
neighborhood text
created_at   timestamptz DEFAULT now()
```

---

## 5. 화면 구조

### OnboardingPage
- 토스 로그인 완료 후, `users.neighborhood`가 없으면 진입
- 동네 이름 입력 → users 테이블 upsert → `/feed` 이동

### FeedPage (홈)
- `useSales(neighborhood)` 로 세일 목록 조회
- SaleCard 목록 (GSAP stagger 입장 애니메이션)
- 각 카드에 검증 버튼: "아직 있어요 (+10P)" / "품절됐어요 (+50P)"
- 낙관적 업데이트: 클릭 즉시 UI 반영, 백그라운드 서버 sync

### ReportPage (제보)
- 사진 업로드 (카메라 or 갤러리) → Supabase Storage
- 상품명, 가격, 마감일 입력
- 제출 → 100P 획득 → `/feed` 이동 + 쿼리 invalidate

### ProfilePage (내 정보)
- 포인트 현황 (GSAP 카운터 애니메이션)
- 내 제보 내역

---

## 6. 컴포넌트 구조

```
src/
├── pages/
│   ├── OnboardingPage.tsx
│   ├── FeedPage.tsx
│   ├── ReportPage.tsx
│   └── ProfilePage.tsx
├── components/
│   ├── SaleCard.tsx          카드 + 검증 버튼
│   ├── PointToast.tsx        포인트 획득 토스트 (GSAP)
│   ├── BottomNav.tsx         하단 네비게이션
│   └── SoldOutOverlay.tsx    품절 오버레이
├── hooks/
│   ├── useSales.ts           useQuery
│   ├── useVerify.ts          useMutation + optimistic update
│   ├── useReport.ts          useMutation + image upload
│   └── useUser.ts            useQuery
└── lib/
    ├── supabase.ts           클라이언트 초기화
    └── auth.ts               토스 로그인 → Supabase JWT
```

---

## 7. 핵심 패턴

### 낙관적 업데이트 (useVerify)
1. 버튼 클릭 → 즉시 캐시 업데이트 (품절 오버레이, 포인트 증가)
2. Supabase `verifications` insert
3. 성공: 서버 상태와 sync
4. 실패: 캐시 롤백 + 에러 토스트

### SDK Safety Pattern (모든 SDK 호출)
```typescript
const { appLogin } = await import('@apps-in-toss/web-framework');
if (appLogin.isSupported() !== true) {
  // web 환경: mock 유저 주입
  return mockUser;
}
const result = await appLogin();
```

### 환경 분기
| 환경 | 토스 로그인 | Supabase |
|------|------------|----------|
| `web` | mock 유저 | dev 프로젝트 |
| `sandbox` | 실제 | dev 프로젝트 |
| `toss` | 실제 | prod 프로젝트 |

---

## 8. 에러 처리

- 네트워크 오류 → TDS 토스트 ("잠시 후 다시 시도해주세요")
- 낙관적 업데이트 실패 → 롤백 + 토스트
- 이미지 업로드 실패 → 사진 없이 제보 허용 (선택 필드)
- 로그인 실패 → 재시도 버튼 에러 화면

---

## 9. 테스트 전략

- **단위 테스트**: Vitest + Testing Library, 훅 단위 (`useSales`, `useVerify`)
- **Supabase**: `vi.mock`으로 처리
- **E2E**: 앱인토스 sandbox 환경 수동 검증

---

## 10. 출시 전 체크리스트

- [ ] `granite.config.ts` withBackButton/withHomeButton 설정
- [ ] TDS 컴포넌트 전면 적용
- [ ] 웹 환경 mock 동작 확인
- [ ] `/appintoss-nongame-launch-checklist` 실행

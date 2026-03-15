# TDS Mobile 컴포넌트 마이그레이션 — Design Document

**Date**: 2026-03-15
**Status**: Completed (2026-03-15)

---

## 1. 범위

@toss/tds-mobile 핵심 3개 컴포넌트를 커스텀 구현에서 TDS로 직접 교체.

| TDS 컴포넌트 | 교체 대상 |
|-------------|----------|
| `CTAButton` | `<button>` (OnboardingPage, ReportPage) |
| `TextField` | `<input>` (OnboardingPage, ReportPage) |
| `PointToast` | `src/components/PointToast.tsx` (삭제) |

유지: SaleCard, BottomNav, ProfilePage — Tailwind 그대로.

---

## 2. 실제 TDS API

### CTAButton
```tsx
import { CTAButton } from '@toss/tds-mobile';
<CTAButton onClick={fn} disabled={bool}>버튼 텍스트</CTAButton>
```
- `disabledChildren?: ReactNode` — disabled 상태 텍스트 별도 지정 가능
- 나머지는 표준 `button` props

### TextField
```tsx
import { TextField } from '@toss/tds-mobile';
<TextField
  variant="box"           // 필수: 'box' | 'line' | 'big' | 'hero'
  label="동네 이름"
  placeholder="예: 망월동"
  value={value}
  onChange={e => setValue(e.target.value)}
/>
```

### PointToast
```tsx
import { PointToast } from '@toss/tds-mobile';
<PointToast
  open={boolean}          // 필수: 조건부 렌더 대신 open prop으로 제어
  text="포인트 획득!"     // 필수: msg → text
  onClose={() => setOpen(false)}  // 필수
  duration={3500}
/>
```

---

## 3. 변경 파일

### OnboardingPage.tsx
- `<input>` → `<TextField variant="box" label="동네 이름" />`
- `<button>` → `<CTAButton>`

### ReportPage.tsx
- 마트명/상품명/가격 `<input>` 3개 → `<TextField variant="box" />`
- 제출 `<button>` → `<CTAButton>`
- `import PointToast from '@/components/PointToast'` 제거
- TDS `PointToast` import 추가; `showToast` 상태를 `open` prop으로 연결

### FeedPage.tsx
- `import PointToast from '@/components/PointToast'` → TDS `PointToast`
- `{toastInfo && <PointToast msg=... amount=... />}` → `<PointToast open={!!toastInfo} text={...} onClose={...} />`

### useVerify.ts
- `ToastInfo.msg` → `ToastInfo.text` (TDS `text` prop과 일치)

### src/components/PointToast.tsx
- **삭제**

---

## 4. 주의사항

- `PointToast`는 `open` boolean + `onClose` 콜백 패턴 (조건부 렌더 X)
- `TextField`의 `variant`는 필수 prop — 누락 시 런타임 에러
- `@toss/tds-mobile`은 이미 설치됨 (`node_modules` 확인 완료)
- TDS 전용 CSS 파일 없음 (패키지에 `style.css` 없음 — 확인 완료)
- **React 19 호환 이슈**: `CTAButton`의 `children` prop이 React 19 타입에서 자동 포함되지 않음.
  `CTAButton as any`로 캐스팅 후 JSX children 전달 — 런타임 동작은 정상.

---

## 5. 검증 기준

- `npm run build` 성공
- `npm test` — 6개 테스트 모두 통과
- TDS import TypeScript 에러 없음

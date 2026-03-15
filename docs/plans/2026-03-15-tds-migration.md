# TDS Mobile 컴포넌트 마이그레이션 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** @toss/tds-mobile의 CTAButton, TextField, PointToast 3개를 커스텀 구현과 직접 교체.

**Architecture:** 파일별 직접 교체 — OnboardingPage/ReportPage의 input→TextField, button→CTAButton; 커스텀 PointToast 컴포넌트 삭제 후 TDS PointToast로 대체. useVerify의 ToastInfo 타입도 TDS props에 맞게 조정.

**Tech Stack:** @toss/tds-mobile (이미 설치됨), React 19, TypeScript 5, Vite 6, Vitest

---

### Task 1: useVerify — ToastInfo 타입 변경 (msg → text)

**Files:**
- Modify: `src/hooks/useVerify.ts`

**Step 1: `msg` → `text` 필드명 변경**

`src/hooks/useVerify.ts` 에서:

```typescript
interface ToastInfo {
  text: string;   // 변경: msg → text (TDS PointToast props와 일치)
  amount: number;
}
```

`onSuccess` 내부:
```typescript
onSuccess: ({ points }, { type }) => {
  setToastInfo({
    text: type === 'soldout' ? '품절 제보 감사합니다!' : '현장 확인 감사합니다!',
    amount: points,
  });
```

`onError` 내부:
```typescript
setToastInfo({ text: '오류가 발생했습니다', amount: 0 });
```

**Step 2: 빌드 확인**

```bash
npm run build
```
Expected: 빌드 성공 (TypeScript 에러 없음)

**Step 3: 테스트 확인**

```bash
npm test
```
Expected: 6개 테스트 모두 PASS

**Step 4: Commit**

```bash
git add src/hooks/useVerify.ts
git commit -m "refactor: rename ToastInfo.msg to text for TDS PointToast alignment"
```

---

### Task 2: 커스텀 PointToast 컴포넌트 삭제 + TDS PointToast 적용 (FeedPage)

**Files:**
- Delete: `src/components/PointToast.tsx`
- Modify: `src/pages/FeedPage.tsx`

**Step 1: FeedPage.tsx 수정**

`src/pages/FeedPage.tsx` 상단 import 교체:
```typescript
// 제거:
import PointToast from '@/components/PointToast';

// 추가:
import { PointToast } from '@toss/tds-mobile';
```

FeedPage JSX에서 PointToast 사용부 교체:
```tsx
// 제거:
{toastInfo && <PointToast msg={toastInfo.msg} amount={toastInfo.amount} />}

// 추가:
<PointToast
  open={!!toastInfo}
  text={toastInfo ? `${toastInfo.text}${toastInfo.amount > 0 ? ` +${toastInfo.amount}P` : ''}` : ''}
  onClose={() => {/* useVerify의 setTimeout이 처리 */}}
  duration={3500}
/>
```

**Step 2: 커스텀 PointToast 파일 삭제**

```bash
rm src/components/PointToast.tsx
```

**Step 3: 빌드 확인**

```bash
npm run build
```
Expected: PointToast import 에러 없음, 빌드 성공

**Step 4: 테스트 확인**

```bash
npm test
```
Expected: 6개 모두 PASS

**Step 5: Commit**

```bash
git add src/pages/FeedPage.tsx
git rm src/components/PointToast.tsx
git commit -m "feat: replace custom PointToast with TDS PointToast in FeedPage"
```

---

### Task 3: TDS PointToast 적용 (ReportPage)

**Files:**
- Modify: `src/pages/ReportPage.tsx`

**Step 1: ReportPage.tsx import 교체**

```typescript
// 제거:
import PointToast from '@/components/PointToast';

// 추가:
import { PointToast } from '@toss/tds-mobile';
```

**Step 2: ReportPage JSX에서 PointToast 사용부 교체**

```tsx
// 제거:
{showToast && <PointToast msg="새로운 세일 제보 완료!" amount={100} />}

// 추가:
<PointToast
  open={showToast}
  text="새로운 세일 제보 완료! +100P"
  onClose={() => setShowToast(false)}
  duration={2000}
/>
```

**Step 3: 빌드 + 테스트 확인**

```bash
npm run build && npm test
```
Expected: 빌드 성공, 6개 테스트 PASS

**Step 4: Commit**

```bash
git add src/pages/ReportPage.tsx
git commit -m "feat: replace custom PointToast with TDS PointToast in ReportPage"
```

---

### Task 4: TextField 적용 (OnboardingPage)

**Files:**
- Modify: `src/pages/OnboardingPage.tsx`

**Step 1: import 추가**

```typescript
import { TextField, CTAButton } from '@toss/tds-mobile';
```

MapPin import는 유지 (아이콘으로 여전히 사용).

**Step 2: `<input>` → `<TextField>` 교체**

```tsx
// 제거:
<input
  type="text"
  value={neighborhood}
  onChange={(e) => setNeighborhood(e.target.value)}
  placeholder="예: 망월동, 상도동"
  className="w-full p-4 bg-white border-2 border-gray-200 rounded-2xl text-xl font-bold text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none transition-all mb-4"
  onKeyDown={(e) => e.key === 'Enter' && handleStart()}
/>

// 추가:
<div className="mb-4">
  <TextField
    variant="box"
    label="동네 이름"
    placeholder="예: 망월동, 상도동"
    value={neighborhood}
    onChange={(e) => setNeighborhood(e.target.value)}
    onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && handleStart()}
  />
</div>
```

**Step 3: `<button>` → `<CTAButton>` 교체**

```tsx
// 제거:
<button
  onClick={handleStart}
  disabled={!neighborhood.trim() || loading}
  className="w-full py-5 bg-orange-600 text-white text-2xl font-black rounded-2xl disabled:opacity-40 disabled:bg-gray-300 transition-all"
>
  {loading ? '설정 중...' : '세일 소식 받기 시작'}
</button>

// 추가:
<CTAButton
  onClick={handleStart}
  disabled={!neighborhood.trim() || loading}
  disabledChildren="동네 이름을 입력해주세요"
>
  {loading ? '설정 중...' : '세일 소식 받기 시작'}
</CTAButton>
```

**Step 4: 빌드 + 테스트**

```bash
npm run build && npm test
```
Expected: 빌드 성공, 6개 PASS

**Step 5: Commit**

```bash
git add src/pages/OnboardingPage.tsx
git commit -m "feat: replace input/button with TDS TextField/CTAButton in OnboardingPage"
```

---

### Task 5: TextField + CTAButton 적용 (ReportPage)

**Files:**
- Modify: `src/pages/ReportPage.tsx`

**Step 1: import 추가**

```typescript
import { TextField, CTAButton, PointToast } from '@toss/tds-mobile';
// (PointToast는 Task 3에서 이미 추가됨 — 하나의 import 문으로 통합)
```

**Step 2: 마트명 input 교체**

```tsx
// 제거:
<input
  type="text"
  value={martName}
  onChange={e => setMartName(e.target.value)}
  placeholder="마트 이름 (예: 우리동네 홈마트)"
  className="w-full p-4 bg-white border-2 border-gray-200 rounded-2xl text-xl font-bold text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none transition-all"
/>

// 추가:
<TextField
  variant="box"
  label="마트 이름"
  placeholder="예: 우리동네 홈마트"
  value={martName}
  onChange={e => setMartName(e.target.value)}
/>
```

**Step 3: 상품명 input 교체**

```tsx
// 제거:
<input
  type="text"
  value={itemName}
  onChange={e => setItemName(e.target.value)}
  placeholder="상품 이름 (예: 특란 30구)"
  className="w-full p-4 bg-white border-2 border-gray-200 rounded-2xl text-xl font-bold text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none transition-all"
/>

// 추가:
<TextField
  variant="box"
  label="상품 이름"
  placeholder="예: 특란 30구"
  value={itemName}
  onChange={e => setItemName(e.target.value)}
/>
```

**Step 4: 가격 input 교체**

```tsx
// 제거:
<input
  type="number"
  value={price}
  onChange={e => setPrice(e.target.value)}
  placeholder="세일 가격 (예: 4500)"
  className="w-full p-4 bg-white border-2 border-gray-200 rounded-2xl text-xl font-bold text-orange-600 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none transition-all"
/>

// 추가:
<TextField
  variant="box"
  label="세일 가격"
  placeholder="예: 4500"
  type="number"
  suffix="원"
  value={price}
  onChange={e => setPrice(e.target.value)}
/>
```

**Step 5: 제출 버튼 교체**

```tsx
// 제거:
<button
  onClick={handleSubmit}
  disabled={!isValid || report.isPending}
  className="w-full mt-2 py-5 bg-orange-600 text-white text-2xl font-black rounded-2xl transition-all disabled:opacity-40 disabled:bg-gray-300 flex items-center justify-center gap-2"
>
  <CheckCircle2 className="w-7 h-7" />
  {report.isPending ? '등록 중...' : '이웃에게 알리고 100P 받기'}
</button>

// 추가:
<CTAButton
  onClick={handleSubmit}
  disabled={!isValid || report.isPending}
>
  {report.isPending ? '등록 중...' : '이웃에게 알리고 100P 받기'}
</CTAButton>
```

불필요해진 import 제거: `CheckCircle2` (lucide-react)

**Step 6: 빌드 + 테스트**

```bash
npm run build && npm test
```
Expected: 빌드 성공, 6개 PASS

**Step 7: Commit**

```bash
git add src/pages/ReportPage.tsx
git commit -m "feat: replace inputs/button with TDS TextField/CTAButton in ReportPage"
```

---

### Task 6: 최종 검증

**Step 1: 전체 빌드**

```bash
npm run build
```
Expected: ✓ built in X.Xs (에러 없음)

**Step 2: 전체 테스트**

```bash
npm test
```
Expected: 6/6 PASS

**Step 3: TypeScript 타입 체크**

```bash
npx tsc --noEmit
```
Expected: 에러 없음

**Step 4: PointToast.tsx 삭제 확인**

```bash
ls src/components/
```
Expected: `BottomNav.tsx`, `SaleCard.tsx` — PointToast.tsx 없음

**Step 5: Commit (필요 시)**

잔여 변경사항이 있으면:
```bash
git add -A
git commit -m "chore: finalize TDS migration cleanup"
```

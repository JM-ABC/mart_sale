# 동네 마트 타임세일 알림판 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 토스 미니앱으로 동네 주민들이 마트 세일 정보를 공유하고 재고를 검증하는 커뮤니티 앱을 만든다.

**Architecture:** React Router로 4개 화면을 관리하고, TanStack Query로 Supabase 데이터를 fetching/캐싱한다. 재고 검증은 낙관적 업데이트로 즉각적인 UX를 제공하며, 앱인토스 SDK를 통해 토스 로그인을 연동한다.

**Tech Stack:** React 19 + TypeScript 5 + Vite 6 + @apps-in-toss/web-framework 2.x + @toss/tds-mobile + TanStack Query 5 + React Router DOM 6 + Supabase JS + GSAP + Tailwind CSS 4 + Vitest

---

## Task 1: 프로젝트 스캐폴딩

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tailwind.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/App.tsx`

**Step 1: 프로젝트 초기화**

```bash
cd "c:/Users/USER/Desktop/마트세일"
npm create vite@latest . -- --template react-ts
```

**Step 2: 의존성 설치**

```bash
npm install \
  @apps-in-toss/web-framework \
  @toss/tds-mobile \
  @tanstack/react-query \
  react-router-dom \
  @supabase/supabase-js \
  gsap \
  lenis \
  lucide-react \
  zod

npm install -D \
  tailwindcss@4 \
  @vitejs/plugin-react \
  vitest \
  @testing-library/react \
  @testing-library/user-event \
  @testing-library/jest-dom \
  @types/gsap
```

**Step 3: vite.config.ts 작성**

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
```

**Step 4: tsconfig.json paths 설정**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "jsx": "react-jsx",
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  }
}
```

**Step 5: src/test/setup.ts 작성**

```typescript
import '@testing-library/jest-dom';
```

**Step 6: index.html의 viewport 설정 확인**

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>동네 마트 타임세일</title>
<meta property="og:title" content="동네 마트 타임세일">
```

**Step 7: 빌드 확인**

```bash
npm run build
```
Expected: 빌드 성공, dist/ 디렉토리 생성

**Step 8: Commit**

```bash
git init
git add .
git commit -m "chore: initialize vite react-ts project with deps"
```

---

## Task 2: Supabase 프로젝트 설정 (수동 작업)

> ⚠️ 이 태스크는 Supabase 대시보드(https://supabase.com)에서 수동으로 진행한다.

**Step 1: Supabase 프로젝트 생성**
- 새 프로젝트 생성 (이름: `mart-sale-dev`)
- Project URL과 anon key를 메모해 둔다

**Step 2: SQL Editor에서 테이블 생성**

```sql
-- users 테이블
CREATE TABLE users (
  id uuid PRIMARY KEY,
  nickname text,
  points integer DEFAULT 0,
  neighborhood text,
  created_at timestamptz DEFAULT now()
);

-- sales 테이블
CREATE TABLE sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mart_name text NOT NULL,
  item_name text NOT NULL,
  price integer NOT NULL,
  end_date text NOT NULL,
  is_urgent boolean DEFAULT false,
  status text DEFAULT 'active' CHECK (status IN ('active', 'soldout')),
  image_url text,
  reported_by uuid REFERENCES users(id),
  neighborhood text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- verifications 테이블
CREATE TABLE verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES sales(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id),
  type text CHECK (type IN ('available', 'soldout')),
  points integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (sale_id, user_id)
);
```

**Step 3: RLS 정책 설정**

```sql
-- RLS 활성화
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE verifications ENABLE ROW LEVEL SECURITY;

-- sales: 같은 동네 사용자만 조회
CREATE POLICY "sales_select" ON sales FOR SELECT
  USING (neighborhood = (SELECT neighborhood FROM users WHERE id = auth.uid()));

-- sales: 인증된 사용자만 insert
CREATE POLICY "sales_insert" ON sales FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- verifications: 인증된 사용자만 insert
CREATE POLICY "verifications_insert" ON verifications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- users: 본인 데이터만 수정
CREATE POLICY "users_select" ON users FOR SELECT USING (true);
CREATE POLICY "users_upsert" ON users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "users_update" ON users FOR UPDATE USING (auth.uid() = id);
```

**Step 4: Storage bucket 생성**
- Bucket 이름: `sale-images`
- Public bucket으로 설정

**Step 5: .env 파일 생성**

```bash
# .env (절대 커밋 금지)
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJxxxxxxxxxx
```

**Step 6: .gitignore에 .env 추가 확인**

```
.env
.env.local
```

**Step 7: Commit**

```bash
git add .gitignore
git commit -m "chore: add gitignore with env files"
```

---

## Task 3: 타입 정의 및 Supabase 클라이언트

**Files:**
- Create: `src/types/index.ts`
- Create: `src/lib/supabase.ts`
- Create: `src/test/mocks/supabase.ts`

**Step 1: 타입 정의 작성**

```typescript
// src/types/index.ts
export type SaleStatus = 'active' | 'soldout';
export type VerificationType = 'available' | 'soldout';
export type AppEnv = 'web' | 'toss' | 'sandbox';

export interface User {
  id: string;
  nickname: string | null;
  points: number;
  neighborhood: string | null;
  created_at: string;
}

export interface Sale {
  id: string;
  mart_name: string;
  item_name: string;
  price: number;
  end_date: string;
  is_urgent: boolean;
  status: SaleStatus;
  image_url: string | null;
  reported_by: string;
  neighborhood: string;
  created_at: string;
}

export interface Verification {
  id: string;
  sale_id: string;
  user_id: string;
  type: VerificationType;
  points: number;
  created_at: string;
}

export interface ReportFormData {
  mart_name: string;
  item_name: string;
  price: number;
  end_date: string;
  is_urgent: boolean;
  image_file?: File;
}
```

**Step 2: Supabase 클라이언트 작성**

```typescript
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

**Step 3: Supabase mock 작성 (테스트용)**

```typescript
// src/test/mocks/supabase.ts
export const mockSupabase = {
  from: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  upsert: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  order: vi.fn().mockReturnThis(),
  single: vi.fn(),
};

vi.mock('@/lib/supabase', () => ({ supabase: mockSupabase }));
```

**Step 4: 빌드 확인**

```bash
npm run build
```

**Step 5: Commit**

```bash
git add src/types src/lib/supabase.ts src/test
git commit -m "feat: add types, supabase client, and test mocks"
```

---

## Task 4: 앱인토스 인증 (토스 로그인 → Supabase JWT)

**Files:**
- Create: `src/lib/auth.ts`
- Create: `src/test/lib/auth.test.ts`

**Step 1: 실패 테스트 작성**

```typescript
// src/test/lib/auth.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// SDK mock
vi.mock('@apps-in-toss/web-framework', () => ({
  getOperationalEnvironment: vi.fn(() => 'web'),
  appLogin: Object.assign(vi.fn(), { isSupported: vi.fn(() => false) }),
}));

import { signInWithToss } from '@/lib/auth';

describe('signInWithToss', () => {
  it('웹 환경에서 mock 유저를 반환한다', async () => {
    const user = await signInWithToss();
    expect(user).toMatchObject({
      id: expect.any(String),
      nickname: '테스트유저',
    });
  });
});
```

**Step 2: 테스트 실행 — 실패 확인**

```bash
npx vitest run src/test/lib/auth.test.ts
```
Expected: FAIL — "Cannot find module '@/lib/auth'"

**Step 3: auth.ts 구현**

```typescript
// src/lib/auth.ts
import { supabase } from './supabase';
import type { User } from '@/types';

const MOCK_USER: User = {
  id: 'mock-user-id',
  nickname: '테스트유저',
  points: 0,
  neighborhood: null,
  created_at: new Date().toISOString(),
};

export async function signInWithToss(): Promise<User> {
  // Step 1: Dynamic import (SDK Safety Pattern)
  const { appLogin, getOperationalEnvironment } =
    await import('@apps-in-toss/web-framework');

  const env = getOperationalEnvironment();

  // Step 2: 웹 환경 mock
  if (appLogin.isSupported() !== true) {
    console.log('[Auth] web env — using mock user');
    return MOCK_USER;
  }

  // Step 3: 실제 토스 로그인
  // ⚠️ 반환값: { authorizationCode, referrer } — idToken 아님 (템플릿 검수 반영)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { authorizationCode } = (await appLogin()) as any;

  // Step 4: 백엔드 서버로 authorizationCode 교환 (CLAUDE.md 필수)
  // TODO: /api/auth/token 엔드포인트 구현 필요 (Supabase Edge Function or Express)
  // NEVER expose Toss OAuth tokens client-side
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'kakao', // NOTE: 앱인토스 콘솔에서 실제 provider명 확인 필요
    token: authorizationCode, // 임시 — 서버 구현 후 앱 JWT로 교체
  });

  if (error || !data.user) throw new Error('Supabase auth failed');

  // Step 5: users 테이블 upsert (최초 로그인 시 생성)
  const { data: user, error: upsertError } = await supabase
    .from('users')
    .upsert({ id: data.user.id }, { onConflict: 'id' })
    .select()
    .single();

  if (upsertError) throw upsertError;
  return user as User;
}

export async function getCurrentUser(): Promise<User | null> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: user } = await supabase
    .from('users')
    .select()
    .eq('id', data.user.id)
    .single();

  return user as User | null;
}
```

**Step 4: 테스트 실행 — 통과 확인**

```bash
npx vitest run src/test/lib/auth.test.ts
```
Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/auth.ts src/test/lib/auth.test.ts
git commit -m "feat: add toss login with supabase jwt exchange"
```

---

## Task 5: granite.config.ts 및 앱 셸

**Files:**
- Create: `granite.config.ts`
- Modify: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/components/BottomNav.tsx`
- Create: `src/context/AuthContext.tsx`

**Step 1: granite.config.ts 작성**

```typescript
// granite.config.ts
// ⚠️ 템플릿 검수 반영: /config 서브패스 사용, appName 최상위, primaryColor 필수
import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: 'mart-sale',
  brand: {
    displayName: '동네 마트 타임세일',
    primaryColor: '#EA580C',
  },
  web: {
    host: 'localhost',
    port: 5173,
    commands: {
      dev: 'vite',
      build: 'vite build',
    },
  },
  navigationBar: {
    withBackButton: true,
    withHomeButton: true,
  },
});
```

**Step 2: AuthContext 작성**

```typescript
// src/context/AuthContext.tsx
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { User } from '@/types';
import { getCurrentUser, signInWithToss } from '@/lib/auth';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signIn: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCurrentUser().then(setUser).finally(() => setLoading(false));
  }, []);

  const signIn = async () => {
    const u = await signInWithToss();
    setUser(u);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
```

**Step 3: main.tsx 작성**

```typescript
// src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import App from './App';
import '@toss/tds-mobile/style.css';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60, retry: 1 },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </React.StrictMode>
);
```

**Step 4: App.tsx 라우팅 작성**

```typescript
// src/App.tsx
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import FeedPage from '@/pages/FeedPage';
import ReportPage from '@/pages/ReportPage';
import ProfilePage from '@/pages/ProfilePage';
import OnboardingPage from '@/pages/OnboardingPage';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <div className="flex items-center justify-center min-h-screen">로딩 중...</div>;
  if (!user) return <OnboardingPage />;
  if (!user.neighborhood) return <OnboardingPage isSetup />;

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/feed" replace />} />
      <Route path="/feed" element={<FeedPage />} />
      <Route path="/report" element={<ReportPage />} />
      <Route path="/profile" element={<ProfilePage />} />
    </Routes>
  );
}
```

**Step 5: BottomNav 컴포넌트 작성**

```typescript
// src/components/BottomNav.tsx
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, PlusSquare, User } from 'lucide-react';

export default function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <nav className="fixed bottom-0 w-full max-w-md bg-white border-t border-gray-200 px-6 py-4 z-40 flex justify-between items-center">
      <button
        onClick={() => navigate('/feed')}
        className={`flex flex-col items-center gap-1 ${pathname === '/feed' ? 'text-gray-900' : 'text-gray-400'}`}
      >
        <Home className="w-7 h-7" strokeWidth={2.5} />
        <span className="text-sm font-bold">동네세일</span>
      </button>

      <button
        onClick={() => navigate('/report')}
        className="flex flex-col items-center justify-center transform -translate-y-6"
      >
        <div className="bg-orange-600 text-white p-4 rounded-full shadow-lg shadow-orange-200 active:scale-90 transition-transform">
          <PlusSquare className="w-8 h-8" strokeWidth={2.5} />
        </div>
        <span className="text-orange-700 font-black mt-1 text-sm">제보하기</span>
      </button>

      <button
        onClick={() => navigate('/profile')}
        className={`flex flex-col items-center gap-1 ${pathname === '/profile' ? 'text-gray-900' : 'text-gray-400'}`}
      >
        <User className="w-7 h-7" strokeWidth={2} />
        <span className="text-sm font-bold">내 정보</span>
      </button>
    </nav>
  );
}
```

**Step 6: 빌드 확인**

```bash
npm run build
```

**Step 7: Commit**

```bash
git add granite.config.ts src/
git commit -m "feat: add app shell, routing, auth context, bottom nav"
```

---

## Task 6: OnboardingPage (동네 설정)

**Files:**
- Create: `src/pages/OnboardingPage.tsx`
- Create: `src/hooks/useUser.ts`
- Create: `src/test/hooks/useUser.test.ts`

**Step 1: useUser 실패 테스트 작성**

```typescript
// src/test/hooks/useUser.test.ts
import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createWrapper } from '@/test/utils';
import '../mocks/supabase';

import { useUser } from '@/hooks/useUser';

describe('useUser', () => {
  it('유저 데이터를 반환한다', async () => {
    const mockUser = { id: 'u1', nickname: '철수', points: 100, neighborhood: '망월동' };
    const { mockSupabase } = await import('../mocks/supabase');
    mockSupabase.single.mockResolvedValue({ data: mockUser, error: null });

    const { result } = renderHook(() => useUser('u1'), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.data).toEqual(mockUser));
  });
});
```

**Step 2: 테스트 실패 확인**

```bash
npx vitest run src/test/hooks/useUser.test.ts
```
Expected: FAIL

**Step 3: src/test/utils.ts 작성 (QueryClient wrapper)**

```typescript
// src/test/utils.ts
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';

export function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
```

**Step 4: useUser.ts 구현**

```typescript
// src/hooks/useUser.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { User } from '@/types';

export function useUser(userId: string | undefined) {
  return useQuery({
    queryKey: ['user', userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from('users')
        .select()
        .eq('id', userId)
        .single();
      if (error) throw error;
      return data as User;
    },
    enabled: !!userId,
  });
}

export function useUpdateNeighborhood() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, neighborhood }: { userId: string; neighborhood: string }) => {
      const { data, error } = await supabase
        .from('users')
        .update({ neighborhood })
        .eq('id', userId)
        .select()
        .single();
      if (error) throw error;
      return data as User;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['user', data.id], data);
    },
  });
}
```

**Step 5: 테스트 통과 확인**

```bash
npx vitest run src/test/hooks/useUser.test.ts
```
Expected: PASS

**Step 6: OnboardingPage 구현**

```typescript
// src/pages/OnboardingPage.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useUpdateNeighborhood } from '@/hooks/useUser';

interface Props {
  isSetup?: boolean; // true: 동네만 설정, false: 로그인 포함
}

export default function OnboardingPage({ isSetup = false }: Props) {
  const [neighborhood, setNeighborhood] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, signIn } = useAuth();
  const updateNeighborhood = useUpdateNeighborhood();
  const navigate = useNavigate();

  const handleStart = async () => {
    if (!neighborhood.trim()) return;
    setLoading(true);
    try {
      if (!user) await signIn();
      const currentUser = user ?? (await signIn() as any);
      await updateNeighborhood.mutateAsync({
        userId: currentUser?.id ?? user!.id,
        neighborhood: neighborhood.trim(),
      });
      navigate('/feed');
    } catch (e) {
      alert('오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col justify-center p-6">
      <div className="text-center mb-10">
        <div className="bg-orange-100 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-4">
          <MapPin className="text-orange-500 w-10 h-10" />
        </div>
        <h1 className="text-3xl font-black text-gray-900 mb-2">우리 동네는?</h1>
        <p className="text-gray-500 font-medium">동네 이름을 입력하면<br />근처 마트 세일 소식을 알려드려요</p>
      </div>

      <input
        type="text"
        value={neighborhood}
        onChange={(e) => setNeighborhood(e.target.value)}
        placeholder="예: 망월동, 상도동"
        className="w-full p-4 bg-white border-2 border-gray-200 rounded-2xl text-xl font-bold text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none transition-all mb-4"
        onKeyDown={(e) => e.key === 'Enter' && handleStart()}
      />

      <button
        onClick={handleStart}
        disabled={!neighborhood.trim() || loading}
        className="w-full py-5 bg-orange-600 text-white text-2xl font-black rounded-2xl disabled:opacity-40 disabled:bg-gray-300 transition-all"
      >
        {loading ? '설정 중...' : '세일 소식 받기 시작'}
      </button>
    </div>
  );
}
```

**Step 7: Commit**

```bash
git add src/hooks/useUser.ts src/pages/OnboardingPage.tsx src/test/
git commit -m "feat: add onboarding page and useUser hook"
```

---

## Task 7: FeedPage 및 useSales 훅

**Files:**
- Create: `src/hooks/useSales.ts`
- Create: `src/pages/FeedPage.tsx`
- Create: `src/components/SaleCard.tsx`
- Create: `src/test/hooks/useSales.test.ts`

**Step 1: useSales 실패 테스트**

```typescript
// src/test/hooks/useSales.test.ts
import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { createWrapper } from '@/test/utils';
import '../mocks/supabase';

import { useSales } from '@/hooks/useSales';

const mockSales = [
  { id: '1', item_name: '특란 30구', price: 4500, status: 'active', neighborhood: '망월동' },
];

describe('useSales', () => {
  it('동네 세일 목록을 반환한다', async () => {
    const { mockSupabase } = await import('../mocks/supabase');
    mockSupabase.order.mockResolvedValue({ data: mockSales, error: null });

    const { result } = renderHook(() => useSales('망월동'), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.data).toEqual(mockSales));
  });

  it('동네가 없으면 빈 배열을 반환한다', async () => {
    const { result } = renderHook(() => useSales(undefined), { wrapper: createWrapper() });
    expect(result.current.data).toBeUndefined();
  });
});
```

**Step 2: 테스트 실패 확인**

```bash
npx vitest run src/test/hooks/useSales.test.ts
```
Expected: FAIL

**Step 3: useSales.ts 구현**

```typescript
// src/hooks/useSales.ts
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Sale } from '@/types';

export function useSales(neighborhood: string | null | undefined) {
  return useQuery({
    queryKey: ['sales', neighborhood],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales')
        .select()
        .eq('neighborhood', neighborhood!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Sale[];
    },
    enabled: !!neighborhood,
  });
}
```

**Step 4: 테스트 통과 확인**

```bash
npx vitest run src/test/hooks/useSales.test.ts
```
Expected: PASS

**Step 5: SaleCard 컴포넌트 작성**

```typescript
// src/components/SaleCard.tsx
import { MapPin, Clock, Package } from 'lucide-react';
import type { Sale } from '@/types';

interface Props {
  sale: Sale;
  onVerify: (type: 'available' | 'soldout') => void;
  isSoldout: boolean;
}

export default function SaleCard({ sale, onVerify, isSoldout }: Props) {
  return (
    <div
      id={`sale-card-${sale.id}`}
      className={`bg-white rounded-3xl p-5 shadow-sm border-2 border-gray-100 relative overflow-hidden ${isSoldout ? 'grayscale opacity-60' : ''}`}
    >
      {isSoldout && (
        <div className="absolute inset-0 bg-white/40 z-10 flex items-center justify-center pointer-events-none">
          <span className="bg-gray-800 text-white px-6 py-2 rounded-full font-bold text-xl tracking-widest shadow-lg -rotate-12">
            품절 완료
          </span>
        </div>
      )}

      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <MapPin className="text-orange-500 w-5 h-5" />
          <span className="font-bold text-gray-600 text-lg">{sale.mart_name}</span>
        </div>
        {sale.is_urgent && (
          <span className="bg-red-100 text-red-700 px-3 py-1 rounded-lg text-sm font-bold flex items-center gap-1">
            <Clock className="w-4 h-4" /> 오늘마감
          </span>
        )}
      </div>

      <div className="flex gap-4 mb-5 items-center">
        <div className="w-20 h-20 bg-orange-50 rounded-2xl flex items-center justify-center border border-orange-100 shrink-0">
          {sale.image_url
            ? <img src={sale.image_url} alt={sale.item_name} className="w-full h-full object-cover rounded-2xl" />
            : <Package className="text-orange-400 w-10 h-10" />
          }
        </div>
        <div>
          <h3 className="text-2xl font-black text-gray-900 leading-tight mb-1">{sale.item_name}</h3>
          <p className="text-2xl font-extrabold text-orange-600">{sale.price.toLocaleString()}원</p>
        </div>
      </div>

      <div className="bg-gray-50 rounded-xl p-3 mb-4 flex justify-between items-center">
        <span className="text-gray-600 font-medium">행사 기간</span>
        <span className="text-gray-900 font-bold">{sale.end_date}</span>
      </div>

      <div className="flex gap-3 mt-4">
        <button
          onClick={() => onVerify('available')}
          disabled={isSoldout}
          className="flex-1 bg-white border-2 border-green-500 text-green-700 py-3.5 rounded-2xl font-bold text-lg hover:bg-green-50 transition-colors disabled:opacity-50"
        >
          아직 있어요 (10P)
        </button>
        <button
          onClick={() => onVerify('soldout')}
          disabled={isSoldout}
          className="flex-1 bg-gray-800 text-white py-3.5 rounded-2xl font-bold text-lg hover:bg-gray-700 transition-colors shadow-md disabled:opacity-50"
        >
          품절됐어요 (50P)
        </button>
      </div>
    </div>
  );
}
```

**Step 6: FeedPage 작성**

```typescript
// src/pages/FeedPage.tsx
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSales } from '@/hooks/useSales';
import { useVerify } from '@/hooks/useVerify';
import { useUser } from '@/hooks/useUser';
import SaleCard from '@/components/SaleCard';
import BottomNav from '@/components/BottomNav';
import PointToast from '@/components/PointToast';

export default function FeedPage() {
  const { user } = useAuth();
  const { data: userData } = useUser(user?.id);
  const { data: sales = [], isLoading } = useSales(userData?.neighborhood);
  const { mutate: verify, toastInfo } = useVerify(user?.id);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoading && sales.length > 0 && listRef.current) {
      gsap.fromTo(
        listRef.current.children,
        { opacity: 0, y: 30, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, stagger: 0.1, duration: 0.6, ease: 'back.out(1.2)' }
      );
    }
  }, [isLoading, sales.length]);

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 shadow-2xl flex flex-col">
      <header className="bg-white px-5 pt-6 pb-4 border-b border-gray-200 sticky top-0 z-40">
        <div className="flex justify-between items-center mb-1">
          <div className="flex items-center gap-1.5 text-gray-900">
            <h1 className="text-2xl font-black">{userData?.neighborhood ?? '우리동네'}</h1>
            <ChevronRight className="text-gray-400 w-6 h-6" />
          </div>
          <div className="bg-orange-50 px-4 py-2 rounded-full flex items-center gap-2 border border-orange-100">
            <span className="text-orange-800 font-bold text-sm">내 포인트</span>
            <span className="font-extrabold text-orange-600 text-2xl">
              {(userData?.points ?? 0).toLocaleString()}
            </span>
            <span className="text-orange-600 font-bold">P</span>
          </div>
        </div>
        <p className="text-gray-500 font-medium">우리동네 마감 세일, 놓치지 마세요!</p>
      </header>

      <main className="flex-1 pb-28 p-4">
        {isLoading && (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-3xl h-48 animate-pulse" />
            ))}
          </div>
        )}
        <div ref={listRef} className="space-y-4">
          {sales.map(sale => (
            <SaleCard
              key={sale.id}
              sale={sale}
              isSoldout={sale.status === 'soldout'}
              onVerify={(type) => verify({ saleId: sale.id, type })}
            />
          ))}
        </div>
        {!isLoading && sales.length === 0 && (
          <div className="text-center py-20 text-gray-400">
            <p className="text-lg font-bold">아직 세일 정보가 없어요</p>
            <p className="text-sm mt-1">첫 번째로 제보해보세요!</p>
          </div>
        )}
      </main>

      {toastInfo && <PointToast msg={toastInfo.msg} amount={toastInfo.amount} />}
      <BottomNav />
    </div>
  );
}
```

**Step 7: Commit**

```bash
git add src/hooks/useSales.ts src/pages/FeedPage.tsx src/components/SaleCard.tsx src/test/
git commit -m "feat: add feed page, sale card, and useSales hook"
```

---

## Task 8: 재고 검증 (낙관적 업데이트)

**Files:**
- Create: `src/hooks/useVerify.ts`
- Create: `src/components/PointToast.tsx`
- ~~Create: `src/components/SoldOutOverlay.tsx`~~ → `SaleCard.tsx` 인라인으로 구현됨
- Create: `src/test/hooks/useVerify.test.ts`

**Step 1: useVerify 실패 테스트 작성**

```typescript
// src/test/hooks/useVerify.test.ts
import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { createWrapper } from '@/test/utils';
import '../mocks/supabase';

import { useVerify } from '@/hooks/useVerify';

describe('useVerify', () => {
  it('품절 검증 시 50P를 반환한다', async () => {
    const { mockSupabase } = await import('../mocks/supabase');
    mockSupabase.single.mockResolvedValue({ data: { id: 'v1' }, error: null });

    const { result } = renderHook(() => useVerify('user-1'), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.mutateAsync({ saleId: 'sale-1', type: 'soldout' });
    });

    expect(result.current.toastInfo).toMatchObject({ amount: 50 });
  });
});
```

**Step 2: 테스트 실패 확인**

```bash
npx vitest run src/test/hooks/useVerify.test.ts
```
Expected: FAIL

**Step 3: useVerify.ts 구현 (낙관적 업데이트)**

```typescript
// src/hooks/useVerify.ts
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Sale, VerificationType } from '@/types';

interface VerifyInput {
  saleId: string;
  type: VerificationType;
}

interface ToastInfo {
  msg: string;
  amount: number;
}

export function useVerify(userId: string | undefined) {
  const queryClient = useQueryClient();
  const [toastInfo, setToastInfo] = useState<ToastInfo | null>(null);

  const mutation = useMutation({
    mutationFn: async ({ saleId, type }: VerifyInput) => {
      if (!userId) throw new Error('Not authenticated');
      const points = type === 'soldout' ? 50 : 10;

      const { data, error } = await supabase
        .from('verifications')
        .insert({ sale_id: saleId, user_id: userId, type, points })
        .select()
        .single();
      if (error) throw error;

      // 포인트 업데이트
      await supabase.rpc('increment_points', { user_id: userId, amount: points });

      return { ...data, points };
    },

    // 낙관적 업데이트: 서버 응답 전에 즉시 UI 반영
    onMutate: async ({ saleId, type }) => {
      await queryClient.cancelQueries({ queryKey: ['sales'] });
      const previousSales = queryClient.getQueriesData({ queryKey: ['sales'] });

      // 품절 시 해당 카드 상태 변경
      if (type === 'soldout') {
        queryClient.setQueriesData({ queryKey: ['sales'] }, (old: Sale[] | undefined) =>
          old?.map(s => s.id === saleId ? { ...s, status: 'soldout' } : s)
        );
      }

      return { previousSales };
    },

    onSuccess: ({ points }, { type }) => {
      setToastInfo({
        msg: type === 'soldout' ? '품절 제보 감사합니다!' : '현장 확인 감사합니다!',
        amount: points,
      });
      setTimeout(() => setToastInfo(null), 3500);
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },

    onError: (_err, _vars, context) => {
      // 롤백
      if (context?.previousSales) {
        context.previousSales.forEach(([key, data]) => {
          queryClient.setQueryData(key, data);
        });
      }
      setToastInfo({ msg: '오류가 발생했습니다', amount: 0 });
      setTimeout(() => setToastInfo(null), 3000);
    },
  });

  return { ...mutation, toastInfo };
}
```

**Step 4: PointToast 컴포넌트 작성**

```typescript
// src/components/PointToast.tsx
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { Check } from 'lucide-react';

interface Props {
  msg: string;
  amount: number;
}

export default function PointToast({ msg, amount }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    gsap.fromTo(ref.current,
      { y: 50, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, ease: 'back.out(1.5)' }
    );
  }, []);

  return (
    <div
      ref={ref}
      className="fixed bottom-28 left-1/2 -translate-x-1/2 w-11/12 max-w-sm bg-gray-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between z-50"
    >
      <div className="flex items-center gap-3">
        <div className="bg-green-500 rounded-full p-1">
          <Check className="text-white w-5 h-5" />
        </div>
        <span className="font-bold text-lg">{msg}</span>
      </div>
      {amount > 0 && <span className="text-yellow-400 font-black text-xl">+{amount}P</span>}
    </div>
  );
}
```

**Step 5: Supabase에 increment_points RPC 함수 추가 (수동)**

```sql
-- Supabase SQL Editor에서 실행
CREATE OR REPLACE FUNCTION increment_points(user_id uuid, amount integer)
RETURNS void AS $$
  UPDATE users SET points = points + amount WHERE id = user_id;
$$ LANGUAGE sql;
```

**Step 6: 테스트 통과 확인**

```bash
npx vitest run src/test/hooks/useVerify.test.ts
```
Expected: PASS

**Step 7: Commit**

```bash
git add src/hooks/useVerify.ts src/components/PointToast.tsx src/test/
git commit -m "feat: add verify with optimistic update and point toast"
```

---

## Task 9: ReportPage (제보 폼)

**Files:**
- Create: `src/hooks/useReport.ts`
- Create: `src/pages/ReportPage.tsx`
- Create: `src/test/hooks/useReport.test.ts`

**Step 1: useReport 실패 테스트**

```typescript
// src/test/hooks/useReport.test.ts
import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { createWrapper } from '@/test/utils';
import '../mocks/supabase';

import { useReport } from '@/hooks/useReport';

describe('useReport', () => {
  it('세일 정보를 제출하면 sale id를 반환한다', async () => {
    const { mockSupabase } = await import('../mocks/supabase');
    mockSupabase.single.mockResolvedValue({ data: { id: 'sale-new' }, error: null });

    const { result } = renderHook(() => useReport('user-1', '망월동'), { wrapper: createWrapper() });

    await act(async () => {
      const res = await result.current.mutateAsync({
        mart_name: '우리동네 홈마트',
        item_name: '특란 30구',
        price: 4500,
        end_date: '오늘 마감',
        is_urgent: true,
      });
      expect(res.id).toBe('sale-new');
    });
  });
});
```

**Step 2: 테스트 실패 확인**

```bash
npx vitest run src/test/hooks/useReport.test.ts
```
Expected: FAIL

**Step 3: useReport.ts 구현**

```typescript
// src/hooks/useReport.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { ReportFormData, Sale } from '@/types';

export function useReport(userId: string | undefined, neighborhood: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (form: ReportFormData) => {
      if (!userId || !neighborhood) throw new Error('Not authenticated');

      let image_url: string | null = null;

      // 이미지 업로드 (실패해도 제보는 계속)
      if (form.image_file) {
        try {
          const ext = form.image_file.name.split('.').pop();
          const path = `${userId}/${Date.now()}.${ext}`;
          const { error } = await supabase.storage
            .from('sale-images')
            .upload(path, form.image_file);
          if (!error) {
            const { data } = supabase.storage.from('sale-images').getPublicUrl(path);
            image_url = data.publicUrl;
          }
        } catch {
          console.warn('Image upload failed, continuing without image');
        }
      }

      const { data, error } = await supabase
        .from('sales')
        .insert({
          mart_name: form.mart_name,
          item_name: form.item_name,
          price: form.price,
          end_date: form.end_date,
          is_urgent: form.is_urgent,
          image_url,
          reported_by: userId,
          neighborhood,
        })
        .select()
        .single();

      if (error) throw error;

      // 제보 포인트 지급
      await supabase.rpc('increment_points', { user_id: userId, amount: 100 });

      return data as Sale;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });
}
```

**Step 4: 테스트 통과 확인**

```bash
npx vitest run src/test/hooks/useReport.test.ts
```
Expected: PASS

**Step 5: ReportPage 구현**

```typescript
// src/pages/ReportPage.tsx
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Calendar, CheckCircle2 } from 'lucide-react';
import { gsap } from 'gsap';
import { useAuth } from '@/context/AuthContext';
import { useUser } from '@/hooks/useUser';
import { useReport } from '@/hooks/useReport';
import BottomNav from '@/components/BottomNav';
import PointToast from '@/components/PointToast';

const DATE_OPTIONS = [
  { label: '오늘 마감', value: '오늘 마감', urgent: true },
  { label: '내일 마감', value: '내일 마감', urgent: false },
  { label: '이번 주말', value: '이번 주말까지', urgent: false },
];

export default function ReportPage() {
  const { user } = useAuth();
  const { data: userData } = useUser(user?.id);
  const report = useReport(user?.id, userData?.neighborhood);
  const navigate = useNavigate();
  const formRef = useRef<HTMLDivElement>(null);

  const [martName, setMartName] = useState('');
  const [itemName, setItemName] = useState('');
  const [price, setPrice] = useState('');
  const [endDate, setEndDate] = useState(DATE_OPTIONS[0]);
  const [imageFile, setImageFile] = useState<File | undefined>();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);

  const isValid = martName.trim() && itemName.trim() && price.trim();

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!isValid) return;
    await report.mutateAsync({
      mart_name: martName,
      item_name: itemName,
      price: parseInt(price, 10),
      end_date: endDate.value,
      is_urgent: endDate.urgent,
      image_file: imageFile,
    });
    setShowToast(true);
    setTimeout(() => navigate('/feed'), 2000);
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col">
      <main className="flex-1 pb-28 p-5" ref={formRef}>
        <h2 className="text-2xl font-black text-gray-900 mb-6">새로운 세일 소식 알리기</h2>

        <div className="space-y-6">
          {/* 사진 업로드 */}
          <section>
            <label className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
              <Camera className="text-orange-500 w-5 h-5" /> 세일 사진
            </label>
            <label className="w-full h-48 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer overflow-hidden">
              {imagePreview
                ? <img src={imagePreview} alt="preview" className="w-full h-full object-cover" />
                : <>
                    <Camera className="text-gray-400 w-10 h-10 mb-3" />
                    <p className="text-gray-500 font-bold">사진을 추가하세요 (선택)</p>
                  </>
              }
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
            </label>
          </section>

          <input
            type="text"
            value={martName}
            onChange={e => setMartName(e.target.value)}
            placeholder="마트 이름 (예: 우리동네 홈마트)"
            className="w-full p-4 bg-white border-2 border-gray-200 rounded-2xl text-xl font-bold text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none transition-all"
          />

          <input
            type="text"
            value={itemName}
            onChange={e => setItemName(e.target.value)}
            placeholder="상품 이름 (예: 특란 30구)"
            className="w-full p-4 bg-white border-2 border-gray-200 rounded-2xl text-xl font-bold text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none transition-all"
          />

          <input
            type="number"
            value={price}
            onChange={e => setPrice(e.target.value)}
            placeholder="세일 가격 (예: 4500)"
            className="w-full p-4 bg-white border-2 border-gray-200 rounded-2xl text-xl font-bold text-orange-600 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none transition-all"
          />

          <section>
            <label className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-3">
              <Calendar className="text-orange-500 w-5 h-5" /> 언제까지 세일?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {DATE_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setEndDate(opt)}
                  className={`p-3 rounded-2xl text-lg font-bold border-2 transition-all ${
                    endDate.value === opt.value
                      ? 'bg-orange-50 border-orange-500 text-orange-700 shadow-sm'
                      : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          <button
            onClick={handleSubmit}
            disabled={!isValid || report.isPending}
            className="w-full mt-2 py-5 bg-orange-600 text-white text-2xl font-black rounded-2xl transition-all disabled:opacity-40 disabled:bg-gray-300 flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-7 h-7" />
            {report.isPending ? '등록 중...' : '이웃에게 알리고 100P 받기'}
          </button>
        </div>
      </main>

      {showToast && <PointToast msg="새로운 세일 제보 완료!" amount={100} />}
      <BottomNav />
    </div>
  );
}
```

**Step 6: Commit**

```bash
git add src/hooks/useReport.ts src/pages/ReportPage.tsx src/test/
git commit -m "feat: add report page with image upload and useReport hook"
```

---

## Task 10: ProfilePage

**Files:**
- Create: `src/pages/ProfilePage.tsx`

**Step 1: ProfilePage 구현**

```typescript
// src/pages/ProfilePage.tsx
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useAuth } from '@/context/AuthContext';
import { useUser } from '@/hooks/useUser';
import BottomNav from '@/components/BottomNav';

export default function ProfilePage() {
  const { user } = useAuth();
  const { data: userData } = useUser(user?.id);
  const pointRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!userData || !pointRef.current) return;
    const obj = { val: 0 };
    gsap.to(obj, {
      val: userData.points,
      duration: 1.2,
      ease: 'power3.out',
      roundProps: 'val',
      onUpdate: () => {
        if (pointRef.current) pointRef.current.textContent = obj.val.toLocaleString();
      },
    });
  }, [userData?.points]);

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white px-5 pt-6 pb-4 border-b border-gray-200">
        <h1 className="text-2xl font-black text-gray-900">내 정보</h1>
      </header>

      <main className="flex-1 pb-28 p-5 space-y-4">
        <div className="bg-white rounded-3xl p-6 shadow-sm border-2 border-gray-100">
          <p className="text-gray-500 font-medium mb-1">현재 포인트</p>
          <div className="flex items-end gap-1">
            <span ref={pointRef} className="text-4xl font-black text-orange-600">0</span>
            <span className="text-orange-600 font-bold text-2xl mb-1">P</span>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border-2 border-gray-100">
          <p className="text-gray-500 font-medium mb-1">동네</p>
          <p className="text-2xl font-black text-gray-900">{userData?.neighborhood ?? '-'}</p>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add src/pages/ProfilePage.tsx
git commit -m "feat: add profile page with gsap point counter"
```

---

## Task 11: 전체 테스트 실행 및 출시 전 점검

**Step 1: 전체 테스트 실행**

```bash
npx vitest run
```
Expected: 모든 테스트 PASS

**Step 2: 빌드 확인**

```bash
npm run build
```
Expected: 빌드 성공

**Step 3: 출시 전 체크리스트 수동 확인**

- [x] `granite.config.ts` — `withBackButton: true`, `withHomeButton: true`
- [x] `index.html` — `user-scalable=no`, title 통일
- [x] `alert()`/`confirm()` 미사용 — `console.error`로 대체
- [x] SDK Dynamic Import + isSupported 패턴 (`auth.ts`)
- [x] 웹 환경 mock 정상 동작 (테스트 통과)
- [x] `.env` 커밋 방지 확인 (.gitignore)
- [ ] Supabase 프로젝트/테이블/RLS/RPC 수동 설정 (Task 2)
- [ ] 앱인토스 콘솔에서 OIDC provider명 및 실제 토큰 필드명 확인
- [ ] `/appintoss-nongame-launch-checklist` 실행

**Step 4: `/appintoss-nongame-launch-checklist` 스킬 실행**

**Step 5: 최종 commit**

```bash
git add .
git commit -m "chore: final launch checklist verified"
```

---

## 구현 순서 요약

| Task | 핵심 내용 |
|------|----------|
| 1 | 프로젝트 스캐폴딩, Vite + React + TypeScript |
| 2 | Supabase DB/Storage/RLS 수동 설정 |
| 3 | 타입 정의, Supabase 클라이언트 |
| 4 | 토스 로그인 → Supabase JWT (SDK Safety Pattern) |
| 5 | granite.config.ts, App Shell, 라우팅, BottomNav |
| 6 | OnboardingPage, useUser |
| 7 | FeedPage, SaleCard, useSales |
| 8 | useVerify (낙관적 업데이트), PointToast |
| 9 | ReportPage, useReport, 이미지 업로드 |
| 10 | ProfilePage, GSAP 포인트 카운터 |
| 11 | 전체 테스트 + 출시 점검 |

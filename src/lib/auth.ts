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
  console.log('[Auth] env:', env);

  // Step 2: 웹 환경 mock (SDK Safety Pattern)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if ((appLogin as any).isSupported?.() !== true) {
    console.log('[Auth] web env — using mock user');
    return MOCK_USER;
  }

  // Step 3: 실제 토스 로그인
  // NOTE: appLogin 반환값의 실제 토큰 필드명은 앱인토스 콘솔에서 확인 필요
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { idToken } = (await appLogin()) as any;

  // Step 4: Supabase JWT 교환
  // NOTE: provider 이름은 앱인토스 콘솔에서 확인 필요
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'kakao',
    token: idToken,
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

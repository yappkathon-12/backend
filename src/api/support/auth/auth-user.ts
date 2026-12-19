/** Supabase 세션(익명 포함)의 사용자. id = auth.users.id = profiles.id */
export interface AuthUser {
  id: string;
  isAnonymous: boolean;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
  }
}

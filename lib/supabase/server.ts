import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseAnonKey, supabaseUrl } from "./env";

// 요청을 보낸 사용자 권한으로 DB를 읽는다.
export async function createUserClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // 세션 갱신은 proxy.ts가 맡는다.
      },
    },
  });
}

import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { ensureTables, queryOne } from "@/lib/db";
import type { User } from "next-auth";
import { normalizeMemberRole } from "@/lib/member-roles";

/** =============== Credentials.authorize（Neon users 表） =============== */
// 必須回傳 { id, email, name, ... }
async function authorize(credentials: Record<string, string> | undefined): Promise<User | null> {
  if (!credentials?.email || !credentials?.password) return null;

  await ensureTables();
  const row = await queryOne<{
    id: string;
    email: string;
    name: string;
    is_approved: boolean;
    role: string | null;
    is_admin: boolean | null;
    auth_version: number | null;
    must_change_password: boolean | null;
    password_hash: string;
  }>(
    `SELECT id, email, name, is_approved, role, is_admin, auth_version, must_change_password, password_hash
       FROM users WHERE lower(email) = $1 LIMIT 1`,
    [credentials.email.trim().toLowerCase()]
  );
  const user = row
    ? {
        _id: row.id,
        email: row.email,
        name: row.name,
        isApproved: row.is_approved,
        role: row.role ?? undefined,
        isAdmin: row.is_admin === true,
        authVersion: row.auth_version ?? undefined,
        mustChangePassword: row.must_change_password ?? undefined,
        password: row.password_hash,
      }
    : null;

  if (!user) return null;                       // 查無帳號 → 交給 NextAuth 顯示「帳密錯誤」
  const ok = await compare(credentials.password, user.password);
  if (!ok) return null;                         // 密碼錯誤
  if (user.isApproved !== true) throw new Error("AccountNotApproved"); // 自訂錯誤代碼

  // 確保回傳含 id / email / name
  return {
    id: user._id,
    email: user.email,
    name: user.name,
    // 自訂欄位（若前端/回呼要用）
    isApproved: user.isApproved,
    role: normalizeMemberRole(user.role),
    isAdmin: user.isAdmin === true,
    authVersion: user.authVersion ?? 1,
    mustChangePassword: user.mustChangePassword === true,
  } as unknown as User;
}

/** ================== NextAuth Options ================== */
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "電子郵件", type: "email" },
        password: { label: "密碼", type: "password" },
      },
      authorize,
    }),
  ],

  secret: process.env.NEXTAUTH_SECRET,

  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  jwt: { maxAge: 30 * 24 * 60 * 60 },

  debug: process.env.NODE_ENV === "development",

  pages: {
    signIn: "/auth/login",
    error: "/auth/login", // 讓錯誤（含 AccountNotApproved）回到登入頁
  },

  callbacks: {
    // authorize 已處理 isApproved，因此這裡只要 user 存在即可
    async signIn({ user }) {
      return !!user;
    },

    async redirect({ url, baseUrl }) {
      // 站內路徑或完整同網域 URL 都允許
      if (url.startsWith(baseUrl)) return url;
      if (url.startsWith("/")) return new URL(url, baseUrl).toString();
      return baseUrl;
    },

    async jwt({ token, user }) {
      if (user) {
        // 將 user 重要欄位放進 JWT
        token.id = (user as any).id;
        token.email = (user as any).email;
        token.name = (user as any).name;
        token.isApproved = (user as any).isApproved === true;
        token.role = normalizeMemberRole((user as any).role);
        token.isAdmin = (user as any).isAdmin === true;
        token.authVersion = (user as any).authVersion ?? 1;
        token.mustChangePassword = (user as any).mustChangePassword === true;
      }
      return token;
    },

    async session({ session, token }) {
      // 將 JWT 內容帶到 session.user
      session.user = {
        ...session.user,
        id: token.id as string,
        email: token.email as string,
        name: token.name as string,
        isApproved: token.isApproved === true,
        role: normalizeMemberRole(token.role),
        isAdmin: token.isAdmin === true,
        authVersion: token.authVersion ?? 1,
        mustChangePassword: token.mustChangePassword === true,
      } as any;
      return session;
    },
  },
};

// 兼容性：同時提供 default export，方便別處以 default 匯入
export default authOptions;

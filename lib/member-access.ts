import type { GetServerSidePropsContext, NextApiRequest, NextApiResponse } from 'next'
import { getSession } from 'next-auth/react'
import { getServerSession } from 'next-auth/next'
import { createClient } from '@sanity/client'
import { authOptions } from '@/lib/auth-options'
import { ensureTables, queryOne } from '@/lib/db'
import {
  DEFAULT_MEMBER_PAGE_LEVELS,
  hasMinimumRole,
  normalizeMemberRole,
  type MemberPageKey,
  type MemberRole,
} from '@/lib/member-roles'

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.SANITY_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2024-06-01',
  useCdn: false,
  token: process.env.SANITY_API_TOKEN || process.env.SANITY_WRITE_TOKEN,
})

type CurrentMember = {
  _id: string
  isApproved: boolean
  isAdmin: boolean
  role?: string
  authVersion?: number
  mustChangePassword?: boolean
}

export type MemberAccessState = {
  role: MemberRole
  isAdmin: boolean
  pageAccess: Record<MemberPageKey, boolean>
  minimumLevels: Record<MemberPageKey, MemberRole>
  mustChangePassword: boolean
}

async function getAccessState(userId: string, sessionAuthVersion: number): Promise<MemberAccessState | null> {
  await ensureTables()
  const [userRow, settings] = await Promise.all([
    queryOne<{
      id: string
      is_approved: boolean
      role: string | null
      auth_version: number | null
      is_admin: boolean | null
      must_change_password: boolean | null
    }>(
      `SELECT id, is_approved, role, auth_version, must_change_password, is_admin FROM users WHERE id = $1`,
      [userId]
    ),
    client.fetch<Partial<Record<MemberPageKey, string>> | null>(
      `*[_type == "memberAccessSettings" && _id == "memberAccessSettings"][0]{resources, sundayService, groupReport, worshipSongs}`
    ),
  ])

  const user: CurrentMember | null = userRow
    ? {
          _id: userRow.id,
          isApproved: userRow.is_approved,
          isAdmin: userRow.is_admin === true,
          role: userRow.role ?? undefined,
        authVersion: userRow.auth_version ?? undefined,
        mustChangePassword: userRow.must_change_password ?? undefined,
      }
    : null
  if (!user || user.isApproved !== true || (user.authVersion || 1) !== sessionAuthVersion) return null

  const role = normalizeMemberRole(user.role)
  const minimumLevels = {
    resources: normalizeMemberRole(settings?.resources || DEFAULT_MEMBER_PAGE_LEVELS.resources),
    sundayService: normalizeMemberRole(settings?.sundayService || DEFAULT_MEMBER_PAGE_LEVELS.sundayService),
    groupReport: normalizeMemberRole(settings?.groupReport || DEFAULT_MEMBER_PAGE_LEVELS.groupReport),
    worshipSongs: normalizeMemberRole(settings?.worshipSongs || DEFAULT_MEMBER_PAGE_LEVELS.worshipSongs),
  }

  return {
    role,
    isAdmin: user.isAdmin,
    mustChangePassword: user.mustChangePassword === true,
    minimumLevels,
    pageAccess: {
      resources: hasMinimumRole(role, minimumLevels.resources),
      sundayService: hasMinimumRole(role, minimumLevels.sundayService),
      groupReport: hasMinimumRole(role, minimumLevels.groupReport),
      worshipSongs: hasMinimumRole(role, minimumLevels.worshipSongs),
    },
  }
}

export async function authorizeMemberPage(ctx: GetServerSidePropsContext, page: MemberPageKey) {
  const session = await getSession(ctx)

  if (!session?.user?.id) {
    return {
      allowed: false as const,
      redirect: `/auth/login?callbackUrl=${encodeURIComponent(ctx.resolvedUrl)}`,
    }
  }

  const access = await getAccessState(session.user.id, session.user.authVersion || 1)
  if (!access) {
    return { allowed: false as const, redirect: '/auth/login?error=SessionExpired' }
  }

  if (access.mustChangePassword) {
    return { allowed: false as const, redirect: '/member/change-password' }
  }

  if (!access.pageAccess[page]) {
    return { allowed: false as const, redirect: '/member/forbidden' }
  }

  return { allowed: true as const, access }
}

export async function authorizeMemberDashboard(ctx: GetServerSidePropsContext) {
  const session = await getSession(ctx)

  if (!session?.user?.id) {
    return {
      allowed: false as const,
      redirect: `/auth/login?callbackUrl=${encodeURIComponent(ctx.resolvedUrl)}`,
    }
  }

  const access = await getAccessState(session.user.id, session.user.authVersion || 1)
  if (!access) return { allowed: false as const, redirect: '/auth/login?error=SessionExpired' }
  if (access.mustChangePassword) return { allowed: false as const, redirect: '/member/change-password' }

  return { allowed: true as const, access, uid: session.user.id, name: session.user.name || session.user.email || '會友' }
}

export async function getMemberApiAccess(
  req: NextApiRequest,
  res: NextApiResponse,
  page?: MemberPageKey
) {
  const session = await getServerSession(req, res, authOptions)
  if (!session?.user?.id) return { status: 401 as const, access: null }

  const access = await getAccessState(session.user.id, session.user.authVersion || 1)
  if (!access) return { status: 403 as const, access: null }
  if (access.mustChangePassword) return { status: 403 as const, access }
  if (page && !access.pageAccess[page]) return { status: 403 as const, access }

  return { status: 200 as const, access, session }
}

export async function getMemberLandingPath(ctx: GetServerSidePropsContext) {
  const session = await getSession(ctx)
  if (!session?.user?.id) return null

  const access = await getAccessState(session.user.id, session.user.authVersion || 1)
  if (!access) return null
  if (access.mustChangePassword) return '/member/change-password'
  if (access.pageAccess.resources) return '/member/resources'
  if (access.pageAccess.sundayService) return '/member/sunday-service'
  if (access.pageAccess.groupReport) return '/member/group-report'
  return '/member'
}

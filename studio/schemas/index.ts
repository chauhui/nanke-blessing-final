// studio/schemas/index.ts
import event from './event'
import registration from './registration'
import memberReport from './memberReport'
import groupReport from './groupReport'
import group from './group'
import member from './member'
import userRegistration from './userRegistration'
import donation from './donation'
import heroSlide from './heroSlide'
import testimony from './testimony'
import pageViewLog from './pageViewLog'
import memberResource from './memberResource'
import memberAccessSettings from './memberAccessSettings'
import passwordResetRequest from './passwordResetRequest'

// ✅ 新增：引入主日信息的 schema
import sundayService from './sundayService'
import worshipSong from './worshipSong'
import mediaVideo from './mediaVideo'
import worshipMinistry from './worshipMinistry'
import worshipSetlist from './worshipSetlist'

export const schemaTypes = [
  event,
  registration,
  memberReport,
  groupReport,
  group,
  member,
  userRegistration,
  donation,
  heroSlide,
  testimony,
  pageViewLog,
  memberResource,
  memberAccessSettings,
  passwordResetRequest,

  // ✅ 新增：加入到列表
  sundayService,
  worshipSong,
  mediaVideo,
  worshipMinistry,
  worshipSetlist,
]

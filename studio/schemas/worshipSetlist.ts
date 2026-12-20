import {defineField, defineType} from 'sanity'

export default defineType({
  name: 'worshipSetlist',
  title: '敬拜歌單（依帳號）',
  type: 'document',
  fields: [
    defineField({
      name: 'userId',
      title: '會員帳號 ID',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'songIds',
      title: '歌曲文件 ID（依順序）',
      type: 'array',
      of: [{type: 'string'}],
    }),
    defineField({
      name: 'favoriteIds',
      title: '收藏歌曲文件 ID',
      type: 'array',
      of: [{type: 'string'}],
    }),
    defineField({
      name: 'songMeta',
      title: '個人調性／速度（依帳號）',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {name: 'songId', title: '歌曲文件 ID', type: 'string'},
            {name: 'musicalKey', title: '調性', type: 'string'},
            {name: 'tempoBpm', title: '速度 BPM', type: 'number'},
          ],
        },
      ],
    }),
    defineField({
      name: 'updatedAt',
      title: '最後更新',
      type: 'datetime',
      readOnly: true,
    }),
  ],
  preview: {
    select: {userId: 'userId', songIds: 'songIds'},
    prepare({userId, songIds}) {
      return {
        title: `歌單 · ${userId || '未知帳號'}`,
        subtitle: `${Array.isArray(songIds) ? songIds.length : 0} 首`,
      }
    },
  },
})

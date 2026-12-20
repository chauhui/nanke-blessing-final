import {defineField, defineType} from 'sanity'

const themes = [
  '尊崇敬拜',
  '神的愛、恩典與感謝',
  '十字架、救贖與福音',
  '信心、倚靠與平安',
  '禱告、渴慕與親近神',
  '聖靈、更新與醫治',
  '奉獻委身與生命成長',
  '教會合一與彼此相愛',
  '復興、宣教與使命',
  '待人工分類',
]

const flowTags = ['開場歡呼', '尊崇敬拜', '回應奉獻', '差遣祝福']

const occasionTags = [
  '聖誕',
  '復活節',
  '聖餐',
  '洗禮',
  '婚禮',
  '安息禮拜',
  '母親節／家庭',
  '兒少',
  '青年',
  '小組',
  '宣教主日',
  '跨年／感恩',
]

export default defineType({
  name: 'worshipSong',
  title: '敬拜詩歌',
  type: 'document',
  fields: [
    defineField({name: 'title', title: '歌名', type: 'string', validation: (Rule) => Rule.required()}),
    defineField({name: 'ministry', title: '事工／團體', type: 'reference', to: [{type: 'worshipMinistry'}], validation: (Rule) => Rule.required()}),
    defineField({name: 'album', title: '專輯', type: 'string'}),
    defineField({
      name: 'theme',
      title: '主題分類',
      type: 'string',
      options: {list: themes.map((value) => ({title: value, value}))},
    }),
    defineField({name: 'tags', title: '標籤', type: 'array', of: [{type: 'string'}]}),
    defineField({
      name: 'occasionTags',
      title: '使用情境標籤',
      type: 'array',
      of: [{type: 'string'}],
      options: {list: occasionTags.map((value) => ({title: value, value}))},
    }),
    defineField({
      name: 'verificationLevel',
      title: '查核等級',
      type: 'string',
      options: {
        list: [
          {title: 'A 歌詞確認', value: 'A'},
          {title: 'B 歌名明確', value: 'B'},
          {title: 'C 待複核', value: 'C'},
        ],
      },
    }),
    defineField({
      name: 'flowTags',
      title: '敬拜流程標籤',
      type: 'array',
      of: [{type: 'string'}],
      options: {list: flowTags.map((value) => ({title: value, value}))},
    }),
    defineField({
      name: 'musicalKey',
      title: '調性',
      type: 'string',
      options: {list: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'].map((value) => ({title: `${value} 調`, value}))},
    }),
    defineField({name: 'tempoBpm', title: '速度 BPM', type: 'number'}),
    defineField({name: 'summary', title: '摘要／備註', type: 'text', rows: 3}),
    defineField({name: 'classificationBasis', title: '分類依據', type: 'text', rows: 3}),
    defineField({
      name: 'verificationStatus',
      title: '查核狀態',
      type: 'string',
      options: {list: ['待人工分類', '歌名分類', '歌詞查核']},
      initialValue: '待人工分類',
    }),
    defineField({name: 'youtubeUrl', title: '官方 YouTube 連結', type: 'url'}),
    defineField({name: 'youtubeOfficialId', title: 'YouTube 影片 ID', type: 'string'}),
    defineField({name: 'youtubeOfficialChannel', title: '官方頻道連結', type: 'url'}),
    defineField({name: 'youtubeOfficialTitle', title: '官方影片標題', type: 'string'}),
    defineField({name: 'youtubeThumbnail', title: 'YouTube 縮圖網址', type: 'url'}),
    defineField({name: 'youtubeViews', title: '觀看次數', type: 'number'}),
    defineField({name: 'youtubeViewsChecked', title: '觀看次數查詢日期', type: 'date'}),
    defineField({name: 'sourceId', title: '原始資料 ID', type: 'number', validation: (Rule) => Rule.required()}),
    defineField({name: 'sourceCatalogUrl', title: '原始目錄連結', type: 'url'}),
  ],
  preview: {
    select: {title: 'title', ministry: 'ministry', album: 'album', status: 'verificationStatus'},
    prepare({title, ministry, album, status}: {title?: string; ministry?: string; album?: string; status?: string}) {
      return {title, subtitle: [ministry, album, status].filter(Boolean).join('｜')}
    },
  },
  orderings: [
    {title: '事工、歌名', name: 'ministryTitle', by: [{field: 'ministry', direction: 'asc'}, {field: 'title', direction: 'asc'}]},
  ],
})

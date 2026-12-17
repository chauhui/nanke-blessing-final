import {defineField, defineType} from 'sanity'

const themes = [
  '尊崇與讚美',
  '信心與盼望',
  '神的愛與恩典',
  '禱告與渴慕',
  '聖靈與更新',
  '救贖與福音',
  '復興與使命',
  '節期與特殊聚會',
  '生命與成長',
  '待人工分類',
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

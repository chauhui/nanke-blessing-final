import {defineField, defineType} from 'sanity'

export default defineType({
  name: 'mediaVideo',
  title: '影音平台影片',
  type: 'document',
  fields: [
    defineField({name: 'pageKey', title: '所屬頁面', type: 'string', options: {list: [{title: '教會簡介', value: 'churchIntro'}, {title: '幸福小組花絮', value: 'happyGroup'}]}, validation: (Rule) => Rule.required()}),
    defineField({name: 'title', title: '影片標題', type: 'string', validation: (Rule) => Rule.required()}),
    defineField({name: 'youtubeUrl', title: 'YouTube 影片連結', type: 'url', validation: (Rule) => Rule.required()}),
    defineField({name: 'season', title: '季別／副標', type: 'string'}),
    defineField({name: 'videoLabel', title: '影片標籤', type: 'string'}),
    defineField({name: 'description', title: '影片說明', type: 'text', rows: 5}),
    defineField({name: 'bullets', title: '重點項目', type: 'array', of: [{type: 'string'}]}),
    defineField({name: 'order', title: '排序', type: 'number', initialValue: 10}),
    defineField({name: 'isPublished', title: '發佈', type: 'boolean', initialValue: true}),
  ],
  preview: {
    select: {title: 'title', pageKey: 'pageKey', order: 'order', isPublished: 'isPublished'},
    prepare({title, pageKey, order, isPublished}: {title?: string; pageKey?: string; order?: number; isPublished?: boolean}) {
      return {title, subtitle: `${pageKey === 'churchIntro' ? '教會簡介' : '幸福小組花絮'} · ${isPublished === false ? '未發佈' : '已發佈'} · ${order ?? ''}`}
    },
  },
  orderings: [{title: '頁面與排序', name: 'pageOrder', by: [{field: 'pageKey', direction: 'asc'}, {field: 'order', direction: 'asc'}]}],
})

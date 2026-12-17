import {defineField, defineType} from 'sanity'

export default defineType({
  name: 'worshipMinistry',
  title: '敬拜事工',
  type: 'document',
  fields: [
    defineField({name: 'title', title: '事工名稱', type: 'string', validation: (Rule) => Rule.required()}),
    defineField({name: 'description', title: '事工說明', type: 'text', rows: 3}),
    defineField({name: 'order', title: '排序', type: 'number', initialValue: 10}),
    defineField({name: 'isActive', title: '啟用', type: 'boolean', initialValue: true}),
  ],
  preview: {select: {title: 'title', isActive: 'isActive', order: 'order'}, prepare: ({title, isActive, order}: {title?: string; isActive?: boolean; order?: number}) => ({title, subtitle: `${isActive === false ? '停用' : '啟用'} · ${order ?? ''}`})},
  orderings: [{title: '排序', name: 'orderAsc', by: [{field: 'order', direction: 'asc'}, {field: 'title', direction: 'asc'}]}],
})

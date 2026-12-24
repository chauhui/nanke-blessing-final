import Books from '@/components/Books'
import NavBar from '@/components/NavBar'
import Head from 'next/head'
import {authorizeMemberDashboard} from '@/lib/member-access'
import type {GetServerSideProps} from 'next'
export default function MemberBooks(){return <><Head><title>財務管理 V3.0｜南科福氣教會</title></Head><NavBar/><Books/></>}
export const getServerSideProps:GetServerSideProps=async ctx=>{
 const a=await authorizeMemberDashboard(ctx)
 if(!a.allowed)return {redirect:{destination:a.redirect,permanent:false}}
 return {props:{}}
}

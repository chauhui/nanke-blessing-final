const {loadEnvConfig}=require('@next/env');loadEnvConfig(process.cwd());
const {createClient}=require('@sanity/client');
const client=createClient({projectId:process.env.NEXT_PUBLIC_SANITY_PROJECT_ID||'von9yh08',dataset:process.env.NEXT_PUBLIC_SANITY_DATASET||'production',apiVersion:'2024-01-01',useCdn:false,token:process.env.SANITY_WRITE_TOKEN});
if(!process.env.SANITY_WRITE_TOKEN)throw new Error('缺少 SANITY_WRITE_TOKEN');
const videos=[
  {_id:'mediaVideo-church-intro',_type:'mediaVideo',pageKey:'churchIntro',title:'南科福氣教會 簡介影片',youtubeUrl:'https://www.youtube.com/watch?v=Lzjs1mX6qmI',videoLabel:'Watch Our Story',order:1,isPublished:true},
  {_id:'mediaVideo-happy-group-01',_type:'mediaVideo',pageKey:'happyGroup',title:'遇見幸福的起點',youtubeUrl:'https://www.youtube.com/watch?v=MsldP9y4Xkg',season:'Season 01',videoLabel:'Teaser Video',description:'這是一段關於尋找與被尋找的旅程。在忙碌的城市節奏中，我們為你預備了一個溫暖的角落。沒有批判，只有接納；沒有壓力，只有真誠的分享。',bullets:['輕鬆的晚餐時光','真實的生命故事','溫暖的陪伴關係'],order:1,isPublished:true},
  {_id:'mediaVideo-happy-group-02',_type:'mediaVideo',pageKey:'happyGroup',title:'生命翻轉的見證',youtubeUrl:'https://www.youtube.com/watch?v=nLjTCSNDnGA',season:'Season 02',videoLabel:'Testimony',description:'每一個來到這裡的人，都帶著自己的故事。透過彼此的激勵與神的愛，我們看見無數個生命從破碎到完整，從憂愁到喜樂。這不是奇蹟，這是每天發生的真實。',order:2,isPublished:true},
];
async function run(){
  const old=await client.fetch('*[_type == "mediaVideo"]._id');
  if(old.length){const tx=client.transaction();old.forEach((id)=>tx.delete(id));await tx.commit();}
  await client.transaction().createOrReplace(videos[0]).createOrReplace(videos[1]).createOrReplace(videos[2]).commit();
  console.log(`已匯入 ${videos.length} 筆影音資料`);
}
run().catch((error)=>{console.error(error.message);process.exitCode=1});

const fs=require('fs');
const {loadEnvConfig}=require('@next/env');
loadEnvConfig(process.cwd());
const {createClient}=require('@sanity/client');

const source='D:/下載/南科福氣教會_敬拜詩歌系統_歌詞實證最新.html';
const html=fs.readFileSync(source,'utf8');
const match=html.match(/<script id="songs-data" type="application\/json">([\s\S]*?)<\/script>/);
if(!match)throw new Error('找不到 songs-data');
const songs=JSON.parse(match[1]);
const client=createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID||'von9yh08',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET||'production',
  apiVersion:'2024-01-01',
  useCdn:false,
  token:process.env.SANITY_WRITE_TOKEN,
});
if(!process.env.SANITY_WRITE_TOKEN)throw new Error('缺少 SANITY_WRITE_TOKEN');

const ministryNames=[...new Set(songs.map((song)=>song.group))].sort();
const ministryIds=new Map(ministryNames.map((name,index)=>[name,`worshipMinistry-${index+1}`]));
const ministries=ministryNames.map((title,index)=>({_id:`worshipMinistry-${index+1}`,_type:'worshipMinistry',title,order:(index+1)*10,isActive:true}));
const cleanAlbum=(album)=>typeof album==='string'&&/(youtube|官方)/i.test(album)?undefined:album||undefined;
const albumFor=(song)=>{
  if(song.group==='KUA敬拜樂團'){
    const source=song.youtubeOfficialTitle||'';
    if(/KUA\s*ORIGINALS/i.test(source)||/Official (?:Live|Lyrics)|官方(?:歌詞|現場)/i.test(source))return 'KUA ORIGINALS';
    return 'KUA MUSIC';
  }
  return cleanAlbum(song.album);
};
const translatedTitles={'Lift High Your Name':'高舉祢的名','Happy Day':'喜樂日','Dance Dance Dance':'跳舞跳舞跳舞','All About You':'全是關於祢','Everything’s Alright':'一切都好','You Are My World':'祢是我的世界','I’m on Fire':'我火熱','Jesus Reigns':'耶穌掌權','One In Christ':'在基督裡合一','The Holy Name of Jesus':'耶穌的聖名','Green Light':'綠燈','Future':'未來','Never Seen':'未曾見過','SPEAK':'說話','His Eye Is on the Sparrow':'祂看顧麻雀','I Will Live For You':'我將為祢而活','MARANATHA':'主必快來','Here Again':'祢再次在這裡','God Is Great':'神是偉大的'};
const documents=songs.map((song,index)=>({
  _id:`worshipSong-${song.id}-${index+1}`,
  _type:'worshipSong',
  title:translatedTitles[song.name]||song.name,
  ministry:{_type:'reference',_ref:ministryIds.get(song.group)},
  album:albumFor(song),
  theme:song.theme||undefined,
  tags:typeof song.tags==='string'?song.tags.split(/[、,，]/).map((tag)=>tag.trim()).filter(Boolean):[],
  summary:song.summary||undefined,
  classificationBasis:song.classificationBasis||undefined,
  verificationStatus:song.verificationStatus||'待查核',
  youtubeUrl:song.youtubeOfficialUrl||song.catalog||undefined,
  youtubeOfficialId:song.youtubeOfficialId||undefined,
  youtubeOfficialChannel:song.youtubeOfficialChannel||song.evidence||undefined,
  youtubeOfficialTitle:song.youtubeOfficialTitle||undefined,
  youtubeThumbnail:song.youtubeThumbnail||undefined,
  youtubeViews:Number.isFinite(song.youtubeViews)?song.youtubeViews:undefined,
  youtubeViewsChecked:song.youtubeViewsChecked||undefined,
  sourceId:song.id,
  sourceCatalogUrl:song.catalog||undefined,
}));

async function run(){
  const ministryTransaction=client.transaction();
  ministries.forEach((ministry)=>ministryTransaction.createOrReplace(ministry));
  await ministryTransaction.commit();
  const existingIds=await client.fetch('*[_type == "worshipSong"]._id');
  for(let i=0;i<existingIds.length;i+=100){
    const transaction=client.transaction();
    existingIds.slice(i,i+100).forEach((id)=>transaction.delete(id));
    await transaction.commit();
  }
  if(existingIds.length)console.log(`已清理舊匯入資料：${existingIds.length} 筆`);
  for(let i=0;i<documents.length;i+=100){
    const batch=documents.slice(i,i+100);
    const transaction=client.transaction();
    batch.forEach((document)=>transaction.createOrReplace(document));
    await transaction.commit();
    console.log(`已匯入 ${Math.min(i+batch.length,documents.length)}/${documents.length}`);
  }
  const count=await client.fetch('count(*[_type == "worshipSong"])');
  console.log(`Sanity worshipSong 總數：${count}`);
}
run().catch((error)=>{console.error(error.message);process.exitCode=1});

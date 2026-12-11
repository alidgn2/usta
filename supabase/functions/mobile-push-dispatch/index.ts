// Server-side only. This function is intended for a trusted scheduler and is not
// callable with a user or publishable key. Do not log device tokens or JWTs.
import { createClient } from 'npm:@supabase/supabase-js@2';

const url=Deno.env.get('SUPABASE_URL');
const serviceKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const dispatchSecret=Deno.env.get('MOBILE_PUSH_DISPATCH_SECRET');
const labels:Record<string,Record<'message'|'offer',string>>={
  tr:{message:'Yeni bir mesajınız var.',offer:'Tekliflerinizde güncelleme var.'},
  en:{message:'You have a new message.',offer:'There is an update to your offers.'},
  cnr:{message:'Imate novu poruku.',offer:'Imate novosti o ponudama.'},
  ru:{message:'У вас новое сообщение.',offer:'Есть обновления предложений.'},
};
type Job={id:number;recipient_id:string;kind:'message'|'offer';request_id:string;offer_id:string;claim_token:string};
type Device={token:string;language:string};

Deno.serve(async(req)=>{
  if(req.method!=='POST')return new Response('Method not allowed',{status:405});
  if(!url||!serviceKey||!dispatchSecret)return new Response('Unavailable',{status:503});
  if(req.headers.get('authorization')!==`Bearer ${serviceKey}` || req.headers.get('x-dispatch-secret')!==dispatchSecret)
    return new Response('Unauthorized',{status:401});
  const db=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const claimed=await db.rpc('priskoci_claim_push',{p_limit:25});
  if(claimed.error)return new Response('Queue unavailable',{status:503});
  let processed=0;
  for(const job of (claimed.data??[]) as Job[]){
    let success=false;
    try{
      const devices=await db.from('mobile_push_devices').select('token,language').eq('user_id',job.recipient_id);
      if(devices.error)throw devices.error;
      const rows=(devices.data??[]) as Device[];
      if(rows.length){
        const payload=rows.map(device=>({to:device.token,title:'PRISKOČI',body:(labels[device.language]??labels.cnr)[job.kind],sound:'default',channelId:'default',data:{kind:job.kind,requestId:job.request_id,offerId:job.offer_id}}));
        for(let offset=0;offset<payload.length;offset+=100){
          const batch=payload.slice(offset,offset+100);
          const response=await fetch('https://exp.host/--/api/v2/push/send',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(batch)});
          if(!response.ok)throw new Error('Push service unavailable');
          const json=await response.json();const tickets=json.data;
          if(!Array.isArray(tickets)||tickets.length!==batch.length)throw new Error('Invalid push response');
          for(let i=0;i<tickets.length;i++){
            if(tickets[i].status==='ok')continue;
            if(tickets[i].details?.error==='DeviceNotRegistered'){
              const removed=await db.from('mobile_push_devices').delete().eq('token',rows[offset+i].token).eq('user_id',job.recipient_id);
              if(removed.error)throw removed.error;
            }else throw new Error('Push ticket failed');
          }
        }
      }
      success=true;
    }catch{/* A leased job is retried with backoff. */}
    const finished=await db.rpc('priskoci_finish_push',{p_id:job.id,p_claim:job.claim_token,p_success:success});
    if(!finished.error && success)processed++;
  }
  return Response.json({processed});
});

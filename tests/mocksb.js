window.supabase={createClient(){
  const K='mockdb',ld=()=>JSON.parse(localStorage.getItem(K)||'[]'),sv=r=>localStorage.setItem(K,JSON.stringify(r));
  const bc=new BroadcastChannel('mock');const cbs=[];bc.onmessage=e=>cbs.forEach(f=>f(e.data));
  const fire=p=>{bc.postMessage(p);cbs.forEach(f=>f(p))};
  const sess=()=>JSON.parse(sessionStorage.getItem('sess')||'null');
  const isAdm=()=>!!(sess()&&sess().user.email);
  const can=(col,id)=>isAdm()||(col==='requests'&&id===sess().user.id);
  return {
    auth:{getSession:async()=>({data:{session:sess()}}),
      signInAnonymously:async()=>{const s={user:{id:'anon-'+Math.random().toString(36).slice(2,10)}};sessionStorage.setItem('sess',JSON.stringify(s));return{data:{session:s}}},
      signInWithOtp:async()=>({error:null}),signOut:async()=>sessionStorage.removeItem('sess')},
    rpc:async()=>({data:isAdm()}),
    channel(){const c={on(_a,_b,f){cbs.push(f);return c},subscribe(){return c}};return c},
    from(){return{
      select(){return{eq(_c,col){return Promise.resolve({data:ld().filter(r=>r.col===col&&(col!=='sessions'||isAdm())).map(r=>({id:r.id,data:r.data}))})}}},
      async upsert(row){if(!can(row.col,row.id))return{error:{message:'rls'}};const r=ld().filter(x=>!(x.col===row.col&&x.id===row.id));r.push(row);sv(r);fire({new:{col:row.col}});return{error:null}},
      delete(){const f={};const q={eq(k,v){f[k]=v;if(f.col&&f.id!==undefined){if(!can(f.col,f.id))return Promise.resolve({error:{message:'rls'}});sv(ld().filter(x=>!(x.col===f.col&&x.id===f.id)));fire({old:{col:f.col}});return Promise.resolve({error:null})}return q}};return q}
    }}
  }}};

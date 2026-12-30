(()=>{const say=t=>document.getElementById('who').textContent=t,$=id=>document.getElementById(id);
if(!window.SYNC||!SYNC.url||!window.supabase)return;
const db=supabase.createClient(SYNC.url,SYNC.key);let user,busy=false;
const keys=()=>Object.keys(localStorage).filter(k=>k.startsWith('vision-board')).sort();
const snap=()=>JSON.stringify(Object.fromEntries(keys().map(k=>[k,localStorage.getItem(k)])));
const meta=()=>JSON.parse(localStorage.getItem('zz-sync')||'{}');
const mark=at=>localStorage.setItem('zz-sync',JSON.stringify({user:user.id,at,snap:snap()}));
async function push(){const r=await db.from('planners').upsert({user_id:user.id,data:JSON.parse(snap()),updated_at:new Date().toISOString()}).select('updated_at').single();if(r.error)throw r.error;mark(r.data.updated_at)}
function apply(row){keys().forEach(k=>localStorage.removeItem(k));for(const [k,v] of Object.entries(row.data))localStorage.setItem(k,v);mark(row.updated_at);location.reload()}
async function sync(pull){if(!user||busy)return;busy=true;
 try{const m=meta(),first=m.user!==user.id;
  if(!first&&snap()!==m.snap)await push();
  else if(first||pull){const r=await db.from('planners').select('data,updated_at').eq('user_id',user.id).maybeSingle();if(r.error)throw r.error;
   if(!r.data)await push();else if(first||r.data.updated_at!==m.at){if(first)localStorage.setItem('zz-before-login',snap());return apply(r.data)}}
  say('Logged in as '+user.email+'. Synced.')}
 catch(e){say('Not synced yet. Changes are saved on this device.')}
 busy=false}
$('auth').hidden=false;say('Log in to sync. If your account already has a planner, it replaces what is on this device.');
db.auth.onAuthStateChange((ev,session)=>{user=session&&session.user;$('auth').hidden=!!user;$('out').hidden=!user;if(user)setTimeout(()=>sync(true))});
$('auth').onsubmit=async e=>{e.preventDefault();const c={email:$('em').value,password:$('pw').value},up=e.submitter&&e.submitter.value==='up';
 const r=up?await db.auth.signUp({...c,options:{emailRedirectTo:location.href}}):await db.auth.signInWithPassword(c);
 say(r.error?r.error.message:up&&!r.data.session?'Check your email to confirm, then log in.':'Logging in…')};
$('out').onclick=async()=>{try{await push()}catch(e){say('Connect to the internet before logging out, so nothing is lost.');return}
 await db.auth.signOut();keys().forEach(k=>localStorage.removeItem(k));localStorage.removeItem('zz-sync');location.reload()};
setInterval(()=>sync(false),5000);
document.addEventListener('visibilitychange',()=>sync(!document.hidden));
})();

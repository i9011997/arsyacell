const $=id=>document.getElementById(id);let db, sb, currentUser, profile, records=[];
const DB_NAME='catatan-servis-local', STORE='records';
function toast(s){$('toast').textContent=s;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',2600)}
function show(id){['setup','login','app'].forEach(x=>$(x).classList.toggle('hidden',x!==id))}
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function tx(mode='readonly'){return db.transaction(STORE,mode).objectStore(STORE)}
function putLocal(x){return new Promise((res,rej)=>{const r=tx('readwrite').put(x);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function allLocal(){return new Promise((res,rej)=>{const r=tx().getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function cfg(){return JSON.parse(localStorage.getItem('supabaseConfig')||'null')}
function updateConnection(){ $('connection').textContent=navigator.onLine?'Online':'Offline — data disimpan di perangkat';}
window.addEventListener('online',()=>{updateConnection();sync()});window.addEventListener('offline',updateConnection);
function getForm(){const shops=[...document.querySelectorAll('[name=shop]:checked')].map(x=>x.value);if(shops.includes('lainnya')&&$('otherShop').value.trim())shops.push($('otherShop').value.trim());return {date:$('date').value,unit:$('unit').value.trim(),shops:shops.filter(x=>x!=='lainnya'),shopPayment:$('shopPayment').value,technicians:[...document.querySelectorAll('[name=tech]:checked')].map(x=>x.value),deposit:$('deposit').value,accessories:$('accessories').value,serviceFee:$('serviceFee').value,cleanFee:Number($('cleanFee').value||0),payment:$('payment').value,work:$('work').value}}
function reset(){ $('recordForm').reset();$('recordId').value='';$('date').value=new Date().toISOString().slice(0,10);$('formTitle').textContent='Catatan servis baru'}
$('recordForm').addEventListener('submit',async e=>{e.preventDefault();if(!can('create')&&!$('recordId').value)return toast('Akun tidak memiliki izin menambah catatan');if($('recordId').value&&!can('edit'))return toast('Akun tidak memiliki izin mengedit');const old=records.find(r=>r.id===$('recordId').value);const item={...getForm(),id:old?.id||crypto.randomUUID(),created_at:old?.created_at||new Date().toISOString(),updated_at:new Date().toISOString(),created_by:old?.created_by||currentUser?.id||'offline',updated_by:currentUser?.id||'offline',deleted:false,synced:false};await putLocal(item);await loadRecords();reset();toast('Catatan tersimpan di perangkat');sync()});
$('resetForm').onclick=reset;
function can(p){return !!profile?.permissions?.[p]||profile?.role==='owner'}
function render(){const m=$('monthFilter').value;const list=records.filter(r=>!r.deleted&&(!m||r.date?.startsWith(m))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));$('totals').innerHTML=`<p><b>Total bersih: ${list.reduce((s,r)=>s+Number(r.cleanFee||0),0).toLocaleString('id-ID')}</b></p>`;$('recordList').innerHTML=list.map(r=>`<article class="record"><h3>${esc(r.unit)} <span class="pill">${esc(r.date)}</span></h3><p>Toko: ${esc((r.shops||[]).join(', '))} · Teknisi: ${esc((r.technicians||[]).join(', '))}</p><p>Pekerjaan: ${esc(r.work||'-')} · Jasa Bersih: ${Number(r.cleanFee||0).toLocaleString('id-ID')}</p><p>Pembayaran: ${esc(r.payment||'-')} · Status: ${r.synced?'Tersinkron':'Menunggu sinkron'}</p><button onclick="editRecord('${r.id}')">Edit</button><button class="secondary" onclick="shareRecord('${r.id}')">WhatsApp</button><button class="secondary" onclick="deleteRecord('${r.id}')">Hapus</button></article>`).join('')||'<p>Belum ada catatan untuk periode ini.</p>'}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
window.editRecord=async id=>{if(!can('edit'))return toast('Tidak memiliki izin edit');const r=records.find(x=>x.id===id);if(!r)return; $('recordId').value=r.id;for(const [k,id2] of Object.entries({date:'date',unit:'unit',shopPayment:'shopPayment',deposit:'deposit',accessories:'accessories',serviceFee:'serviceFee',cleanFee:'cleanFee',payment:'payment',work:'work'}))$(id2).value=r[k]??'';document.querySelectorAll('[name=shop]').forEach(x=>x.checked=(r.shops||[]).includes(x.value));document.querySelectorAll('[name=tech]').forEach(x=>x.checked=(r.technicians||[]).includes(x.value));$('formTitle').textContent='Edit catatan servis';tab('entry')};
window.deleteRecord=async id=>{if(!can('delete'))return toast('Tidak memiliki izin hapus');const r=records.find(x=>x.id===id);if(!r)return;if(!confirm('Hapus catatan ini?'))return;r.deleted=true;r.updated_at=new Date().toISOString();r.synced=false;await putLocal(r);await loadRecords();sync()};
window.shareRecord=id=>{const r=records.find(x=>x.id===id);if(!r)return;const d=r.date?.split('-').reverse().join('-');const msg=`SPARE PART\nTanggal : ${d}\nUnit/Type : ${r.unit}\nToko : ${(r.shops||[]).join(', ')}\nPembayaran toko : ${r.shopPayment}\nTeknisi : ${(r.technicians||[]).join(', ')}\nTanda jadi : ${r.deposit}\nFree aksesoris : ${r.accessories}\nJasa/Tarif : ${r.serviceFee}\nJasa Bersih : ${r.cleanFee}\nTunai/Transfer : ${r.payment}\nPekerjaan : ${r.work}`;window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank')};
$('monthFilter').onchange=render;
async function loadRecords(){records=await allLocal();render()}
function tab(id){['entry','records','admin'].forEach(x=>$(x).classList.toggle('hidden',x!==id));document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('secondary',b.dataset.tab!==id))}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{tab(b.dataset.tab);if(b.dataset.tab==='admin')loadAccounts()});
async function sync(){if(!sb||!currentUser||!navigator.onLine)return;try{$('syncStatus').textContent='Menyinkronkan…';const local=await allLocal();const pending=local.filter(x=>!x.synced);for(const r of pending){const {synced,...dbRecord}=r;const payload={...dbRecord,user_id:currentUser.id};const {error}=await sb.from('service_records').upsert(payload);if(error)throw error;r.synced=true;await putLocal(r)}const {data,error}=await sb.from('service_records').select('*').order('date',{ascending:false});if(error)throw error;for(const remote of data||[]){const localRow=local.find(x=>x.id===remote.id);if(!localRow||new Date(remote.updated_at)>new Date(localRow.updated_at))await putLocal({...remote,synced:true})}await loadRecords();$('syncStatus').textContent='Tersinkron · '+new Date().toLocaleTimeString('id-ID');}catch(e){$('syncStatus').textContent='Sinkron tertunda';console.error(e)}}
async function startApp(){const {data:{user}}=await sb.auth.getUser();if(!user){currentUser=null;show('login');return}currentUser=user;const {data:p,error}=await sb.from('profiles').select('*').eq('id',user.id).single();if(error||!p){toast('Profil belum dibuat. Hubungi admin utama.');show('login');return}profile=p;$('who').textContent=user.email;$('role').textContent='Peran: '+p.role;$('adminTab').classList.toggle('hidden',!['owner','admin'].includes(p.role));$('userInfo').textContent='Akun: '+user.email+' · Peran: '+p.role;show('app');await loadRecords();await sync()}
$('saveConfig').onclick=()=>{const c={url:$('supabaseUrl').value.trim(),key:$('supabaseKey').value.trim()};if(!c.url||!c.key)return toast('URL dan anon key wajib diisi');localStorage.setItem('supabaseConfig',JSON.stringify(c));location.reload()};
$('loginBtn').onclick=async()=>{const {error}=await sb.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error)return toast(error.message);await startApp()};
$('logout').onclick=async()=>{await sb.auth.signOut();currentUser=null;show('login')};

async function accountAction(action,payload={}){
 const {data:{session}}=await sb.auth.getSession();
 if(!session?.access_token)throw new Error('Sesi login tidak ditemukan');
 const {data,error}=await sb.functions.invoke('manage-users',{body:{action,...payload}});
 if(error)throw error;if(data?.error)throw new Error(data.error);return data;
}
async function loadAccounts(){
 if(!['owner','admin'].includes(profile?.role))return;
 $('accountPolicy').textContent=profile.role==='owner'
 ?'Admin utama dapat membuat admin dan teknisi, menghapus admin/teknisi, serta mereset password. Akun admin utama dilindungi.'
 :'Admin biasa hanya dapat membuat, menghapus, dan mereset password akun teknisi.';
 $('newRole').disabled=profile.role!=='owner';if(profile.role!=='owner')$('newRole').value='technician';
 try{
  const result=await accountAction('list');
  $('accountList').innerHTML=(result.users||[]).map(u=>{
   const manageable=profile.role==='owner'?u.role!=='owner':u.role==='technician';
   const self=u.id===currentUser.id;
   return `<article class="record"><h3>${esc(u.display_name||u.email||u.id)} <span class="pill">${esc(u.role)}</span></h3><p>${esc(u.email||'')}</p>${manageable&&!self?`<button onclick="resetAccountPassword('${u.id}','${esc(u.email||'')}')">Reset password</button><button class="secondary" onclick="removeAccount('${u.id}','${esc(u.role)}','${esc(u.email||'')}')">Hapus akun</button>`:''}</article>`;
  }).join('')||'<p>Belum ada akun.</p>';
 }catch(e){$('accountList').textContent='Gagal memuat akun: '+e.message}
}
window.resetAccountPassword=async(id,email)=>{
 const password=prompt('Password baru untuk '+email+' (minimal 8 karakter):');if(password===null)return;
 if(password.length<8)return toast('Password minimal 8 karakter');
 if(!confirm('Reset password akun '+email+'?'))return;
 try{await accountAction('reset_password',{user_id:id,password});toast('Password berhasil direset')}catch(e){toast('Gagal reset password: '+e.message)}
};
window.removeAccount=async(id,role,email)=>{
 if(!confirm(`Hapus akun ${role} ${email}? Tindakan ini tidak dapat dibatalkan.`))return;
 try{await accountAction('delete',{user_id:id});toast('Akun berhasil dihapus');await loadAccounts()}catch(e){toast('Gagal menghapus akun: '+e.message)}
};
$('accountForm').addEventListener('submit',async e=>{
 e.preventDefault();const role=profile?.role==='owner'?$('newRole').value:'technician';
 const permissions={create:$('permCreate').checked,edit:$('permEdit').checked,delete:$('permDelete').checked};
 try{await accountAction('create',{email:$('newEmail').value.trim(),password:$('newPassword').value,display_name:$('newName').value.trim(),role,permissions});
 $('accountForm').reset();$('permCreate').checked=true;$('newRole').value='technician';toast('Akun berhasil dibuat');await loadAccounts()
 }catch(e){toast('Gagal membuat akun: '+e.message)}
});

(async()=>{db=await openDB();$('date').value=new Date().toISOString().slice(0,10);$('monthFilter').value=new Date().toISOString().slice(0,7);updateConnection();const c=cfg();if(!c){show('setup');return}sb=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true}});$('logout').classList.remove('hidden');await startApp();sb.auth.onAuthStateChange(()=>setTimeout(startApp,0));if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js')})();

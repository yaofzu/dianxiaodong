/* 电小懂 · 无依赖可交互原型。编辑内容持久化于当前浏览器。 */
(() => {
'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = value => JSON.parse(JSON.stringify(value));
const KEY = 'dianxiaodong-prototype-v1';
const guideContent=window.GUIDE_CONTENT||{};
function guideFor(key){
  return key&&Object.hasOwn(guideContent,key)?guideContent[key]:null;
}
function enrichDevices(devices){
  return devices.map(device=>{
    const template=window.SEED_CONTENT.devices.find(d=>d.type===device.type);
    const enriched={...device};
    for(const kind of ['issues','tutorials']){
      const seeds=template?.[kind]||[];
      enriched[kind]=device[kind].map(item=>{
        const seed=seeds.find(s=>s.id===item.id||s.id===item.guideKey)
          || (item.id.startsWith(device.id+'-')?seeds.find(s=>s.title===item.title):null);
        const key=item.guideKey||seed?.id;
        const guide=guideFor(key);
        if(!guide)return item;
        const unchanged=seed&&JSON.stringify(seed.steps)===JSON.stringify(item.steps);
        return {
          ...item,
          guideKey:key,
          title:guide.title&&item.title===seed?.title?guide.title:item.title,
          steps:unchanged?guide.steps.map(step=>step[1]):item.steps
        };
      });
    }
    return enriched;
  });
}
function applianceTag(device){
  return device?{name:device.name,model:device.model,type:device.type}:null;
}
function enrichSeedPosts(posts){
  const deviceByPost=['fridge-1','ac-1','laundry-1',null,'fridge-1',null,'laundry-1','ac-1'];
  return posts.map(post=>{
    if(Object.hasOwn(post,'appliance'))return post;
    const matched=/^post-([1-8])$/.exec(post.id);
    if(!matched)return post;
    const device=window.SEED_CONTENT.devices.find(d=>d.id===deviceByPost[Number(matched[1])-1]);
    return {...post,appliance:applianceTag(device)};
  });
}
const defaultData = () => ({version:2,config:{name:'电小懂',ai:'小懂 AI',primary:'#1769dc',greeting:'照顾好家里的每一份日常'},profile:{name:'林小满',id:'102867',bio:'把日子过成喜欢的样子',phone:'',address:'示例城市 · 向阳小区（虚构）'},...clone(window.SEED_CONTENT),devices:enrichDevices(clone(window.SEED_CONTENT.devices)),posts:enrichSeedPosts(clone(window.SEED_CONTENT.posts)),masterThreads:[],favorites:[],likes:[],following:[],orders:[],history:[],chat:[],settings:{notifications:true,reminders:true}});
let db; try { const stored=localStorage.getItem(KEY);db=stored?validatedData(JSON.parse(stored)):defaultData(); } catch { db=defaultData(); }
const state={page:'home',index:0,mode:'issues',communityTab:'发现',sameModelDevice:null,category:'全部',masterSort:'综合推荐',masterQuery:'',selectedMaster:null,mapLive:false,mapTick:0,position:null,booking:{address:db.profile.address,phone:db.profile.phone,device:db.devices[0].id,reason:'',slot:'今天 14:00–16:00'},cameraMode:'电器识别',cameraImage:null,cameraType:'fridge',cameraMessage:'',recognizing:false,editorTab:'基本设置'};
let modalStack=[],mapTimer=null,cameraStream=null,toastTimer=null,chatBusy=false,modalEpoch=0,cameraRequestEpoch=0,datasetEpoch=0,storageUnavailable=false;
const iconPaths={home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',community:'M21 11a8 8 0 0 1-8 8H8l-5 3v-7a8 8 0 1 1 18-4ZM7 10h10M7 14h6',camera:'M4 6h4l2-3h4l2 3h4a1 1 0 0 1 1 1v12H3V7a1 1 0 0 1 1-1Zm12 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',tool:'m14 7 3-3a6 6 0 0 0-7 7L3 18a2 2 0 0 0 3 3l7-7a6 6 0 0 0 7-7l-3 3Z',user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-3a8 8 0 0 1 16 0v3',search:'m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',plus:'M12 5v14M5 12h14',chevron:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',close:'m6 6 12 12M6 18 18 6',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 21h4',pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',shield:'m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6Zm-4 9 3 3 5-5',alert:'m12 3 10 18H2Zm0 6v5m0 3v.1',book:'M12 5c-4-3-9-2-9-2v16s5-1 9 2c4-3 9-2 9-2V3s-5-1-9 2Zm0 0v16',snow:'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4M21 14l-4 1 1 4',sound:'M11 4 6 8H3v8h3l5 4Zm4 4c3 3 3 5 0 8m3-11c5 5 5 9 0 14',door:'M4 21h16M7 21V3h10v18M13 12h1',drop:'M12 2S4 11 4 15a8 8 0 0 0 16 0c0-4-8-13-8-13ZM7 15a5 5 0 0 0 5 5',spark:'m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Zm8-1v4m-2-2h4',heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',bookmark:'M6 3h12v19l-6-4-6 4Z',send:'m22 2-7 20-4-9-9-4Zm0 0L11 13',image:'M3 3h18v18H3Zm0 13 6-6 12 11M16 7h.1',check:'m5 12 4 4L19 6',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',calendar:'M3 5h18v16H3Zm4-3v6m10-6v6M3 10h18M7 14h3m4 0h3m-10 3h3',phone:'M7 3 3 5c-1 8 8 17 16 16l2-4-5-3-3 3-6-6 3-3Z',location:'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM12 2v3m0 14v3M2 12h3m14 0h3',order:'M6 3h12v18l-3-2-3 2-3-2-3 2ZM9 7h6m-6 4h6m-6 4h4',wallet:'M3 6h17v15H3Zm0 0V3h15v3m-1 7h4v4h-4Z',settings:'M9 2h6l1 4 4 1 3 5-3 5-4 1-1 4H9l-1-4-4-1-3-5 3-5 4-1Zm7 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',edit:'m16 3 5 5-13 13H3v-5ZM13 6l5 5',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 8c0-4 7-4 6 1 0 2-3 2-3 5m0 3v.1',leaf:'M21 3C7 2 2 8 5 16s17 6 16-13ZM3 22 17 8',refresh:'M20 7V2m0 5h-5M4 17v5m0-5h5M20 7a9 9 0 0 0-15-2m-1 12a9 9 0 0 0 15 2',list:'M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1',award:'M17 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM8 12 6 22l6-3 6 3-2-10',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',play:'M9 5v14l11-7ZM22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z'};
const I=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${iconPaths[name]||iconPaths.spark}"/></svg>`;
const art=(type)=>window.AppArt.device(type);
const avatar=(name,color)=>window.AppArt.avatar(name,color);
const btn=(action,text,cls='',data='')=>`<button type="button" class="${cls}" data-action="${action}" ${data}>${text}</button>`;
const current=()=>db.devices[state.index]||db.devices[0];
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));storageUnavailable=false;return true;}catch{storageUnavailable=true;toast('浏览器未能保存，请导出数据备份后清理图片或检查存储权限');return false;}}
function toast(message){if(storageUnavailable&&!/存储|未保存|导出/.test(message))message+='（尚未保存，请导出备份）';$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),storageUnavailable?5500:2800);}
function applyTheme(){
  document.documentElement.style.setProperty('--primary',db.config.primary);
  document.title=db.config.name + " · 家电生活助手";
}
function nav(){const entries=[['home','home','电器'],['community','community','交流'],['camera','camera','拍照识别'],['service','tool','上门'],['profile','user','我的']];$('#nav').innerHTML=entries.map(([id,ic,label])=>btn(id==='camera'?'camera':'nav',`${id==='camera'?`<span class="camera-circle">${I(ic)}</span>`:I(ic)}<span>${label}</span>`,`${id===state.page?'active ':''}${id==='camera'?'camera-nav':''}`,`data-page="${id}" aria-label="${label}" ${id===state.page?'aria-current="page"':''}`)).join('');}
function render(keepScroll=false){const y=$('#screen').scrollTop;applyTheme();nav();$('#screen').innerHTML=({home:homePage,community:communityPage,service:servicePage,profile:profilePage})[state.page]();$('#float-layer').innerHTML=state.page==='home'?btn('ai',`${assistantAvatar()}<span>${esc(db.config.ai)}</span>`,'ai-fab',`aria-label="${esc(db.config.ai)}"`):state.page==='community'?btn('publish',I('plus'),'publish-fab','aria-label="发布帖子"'):'';$('#screen').scrollTop=keepScroll?y:0;syncMapTimer();}
function navigate(page){closeAll();state.page=page;render();}
function assistantAvatar(){
  return '<span class="ai-face"><img src="media/xiaodong-avatar.jpg" alt=""></span>';
}
function homePage(){const d=current();return `<div class="page home-page"><header class="page-header"><h1 class="page-title">${esc(db.config.name)}</h1>${btn('messages',`${I('bell')}<span class="unread"></span>`,'icon-btn','aria-label="消息通知"')}</header><form class="search-box" data-form="global-search">${I('search')}<input name="query" aria-label="搜索电器" placeholder="搜索电器、型号或你遇到的问题"><button class="search-key">搜索</button></form><div class="section-heading"><h2>我的电器 <span class="count-badge">${db.devices.length}</span></h2>${btn('camera',`${I('plus')} 添加电器`,'text-btn')}</div><div class="device-card" id="device-carousel" aria-label="我的电器轮播，可左右滑动"><div class="device-info"><span class="device-room">${I('pin')}${esc(d.room)}</span><h2 class="device-name">${esc(d.name.replace('双门','').replace('滚筒','').replace('变频',''))}</h2><div class="device-model">${esc(d.model)}</div><div class="device-health">${I('shield')} ${esc(d.health)}</div></div><div class="device-art">${d.image?`<img src="${esc(d.image)}" alt="${esc(d.name)}" style="width:100%;height:100%;object-fit:contain">`:art(d.type)}</div>${btn('device-detail','电器档案','device-details')}</div><div class="carousel-control">${btn('previous-device',I('left'),'carousel-arrow','aria-label="上一台电器"')}${db.devices.map((v,i)=>btn('select-device','',`dot ${i===state.index?'active':''}`,`data-index="${i}" aria-label="切换到${esc(v.name)}"`)).join('')}${btn('next-device',I('chevron'),'carousel-arrow','aria-label="下一台电器"')}</div><div class="mode-tabs" role="tablist">${btn('mode',`${I('tool')}<span><strong>故障排查</strong></span>`,`mode-tab ${state.mode==='issues'?'active':''}`,'data-mode="issues" role="tab" aria-selected="'+(state.mode==='issues')+'"')}${btn('mode',`${I('book')}<span><strong>使用教程</strong></span>`,`mode-tab ${state.mode==='tutorials'?'active':''}`,'data-mode="tutorials" role="tab" aria-selected="'+(state.mode==='tutorials')+'"')}</div><div class="search-box small-search">${I('search')}<input id="issue-search" aria-label="搜索当前电器问题和教程" placeholder="${state.mode==='issues'?'描述问题，或搜索故障码':'搜索使用、清洁或保养教程'}"></div><div id="device-content">${deviceContent('')}</div></div>`;}
function guideGroup(item,kind){
  return item.group||guideFor(item.guideKey)?.group||item.tag||(kind==='issues'?'其他故障':'其他教程');
}
function deviceContent(query){
  const device=current();
  const kind=state.mode;
  const term=query.trim().toLowerCase();
  const groups=new Map();
  for(const [index,item] of device[kind].entries()){
    const group=guideGroup(item,kind);
    if(![item.title,item.subtitle,group,...item.steps].join(' ').toLowerCase().includes(term))continue;
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push({item,index});
  }
  if(!groups.size)return empty('没有找到相关内容','试试“制冷”“清洁”等关键词。','ai','问小懂 AI');
  const icons=kind==='issues'?['snow','sound','door','drop']:['book','leaf','spark'];
  const action=kind==='issues'?'issue':'tutorial';
  return [...groups.entries()].map(([group,items])=>`
    <section class="guide-group">
      <h3>${esc(group)}</h3>
      ${items.map(({item,index})=>btn(action,`<span class="guide-list-icon">${I(icons[index%icons.length])}</span><strong>${esc(item.title)}</strong>${I('chevron')}`,'guide-list-row',`data-id="${esc(item.id)}"`)).join('')}
    </section>`).join('');
}
function empty(title,sub,action,label){return `<div class="empty-state">${I('search')}<h3>${esc(title)}</h3><p>${esc(sub)}</p>${action?btn(action,esc(label)):''}</div>`;}
function selectedSameModel(){
  return db.devices.find(device=>device.id===state.sameModelDevice)||current();
}
function sameModel(a,b){
  const normal=value=>String(value||'').trim().toUpperCase();
  return Boolean(a?.model&&b?.model&&normal(a.model)===normal(b.model));
}
function applianceBadge(appliance,extraClass='post-appliance'){
  return appliance?`<span class="${extraClass}">${I('home')}<span>${esc(appliance.name)} · ${esc(appliance.model)}</span></span>`:'';
}
function communityPage(){
  const same=state.communityTab==='同款';
  const device=selectedSameModel();
  const filters=['全部','经验','求助','教程'];
  return `<div class="page community-page">
    <header class="community-top">
      <div class="community-tabs" role="tablist" aria-label="交流范围">${['关注','发现','同款'].map(tab=>btn('community-tab',tab,state.communityTab===tab?'active':'',`data-value="${tab}" role="tab" aria-selected="${state.communityTab===tab}"`)).join('')}</div>
      ${btn('community-search',I('search'),'icon-btn','aria-label="搜索社区"')}
    </header>
    ${same?`<label class="same-model-field"><span>我的同款</span><select id="same-model-device" aria-label="选择同款电器">${db.devices.map(d=>`<option value="${esc(d.id)}" ${d.id===device.id?'selected':''}>${esc(d.name)} · ${esc(d.model)}</option>`).join('')}</select></label>`:''}
    <div class="filter-row">${filters.map(tab=>btn('category',tab,`chip ${state.category===tab?'active':''}`,`data-value="${tab}"`)).join('')}</div>
    <div id="post-grid" class="masonry">${postGrid()}</div>
  </div>`;
}
function postGrid(query=''){
  const same=state.communityTab==='同款';
  const following=state.communityTab==='关注';
  const device=selectedSameModel();
  const items=db.posts.filter(p=>
    (state.category==='全部'||p.category===state.category)&&
    (!following||db.following.includes(p.author))&&
    (!same||sameModel(p.appliance,device))&&
    [p.title,p.body,p.author,p.appliance?.name,p.appliance?.model].join(' ').includes(query)
  );
  if(items.length)return items.map(postCard).join('');
  if(same)return empty('暂无符合条件的同款帖子','你可以切换型号或发布一条同款帖子。','publish','发布同款帖子');
  if(following)return empty('暂无关注内容','在帖子详情里关注作者。');
  return empty('没有找到相关帖子','换个关键词或分类试试。');
}
function postCard(p,i){return btn('post',`<div class="post-cover">${p.image?`<img src="${esc(p.image)}" alt="帖子配图">`:window.AppArt.cover(p.cover,i)}<span class="post-cover-tag">${esc(p.category)}</span></div><h3>${esc(p.title)}</h3>${applianceBadge(p.appliance)}<div class="post-footer"><span class="post-avatar">${avatar(p.avatar||p.author)}</span><span>${esc(p.author)}</span><span class="like-num">${I('heart')}${p.likes+(db.likes.includes(p.id)?1:0)}</span></div>`,'post-card',`data-id="${esc(p.id)}"`);}
function mapMarkup(){return `<div class="map-card"><svg viewBox="0 0 355 197" aria-label="附近师傅位置演示地图"><rect width="355" height="197" fill="#e8eee3"/><path d="M260-20q-22 54 23 90t-4 145" fill="none" stroke="#c9ded7" stroke-width="26"/><g fill="#dde7d4" stroke="#d4dfca" stroke-width="1"><rect x="7" y="10" width="61" height="38" rx="10"/><rect x="92" y="7" width="78" height="44" rx="9"/><rect x="190" y="8" width="39" height="42" rx="6"/><rect x="14" y="78" width="55" height="45" rx="9"/><rect x="94" y="79" width="47" height="43" rx="8"/><rect x="12" y="152" width="86" height="37" rx="7"/><rect x="177" y="80" width="55" height="48" rx="7"/><rect x="315" y="19" width="45" height="39" rx="7"/><rect x="312" y="87" width="38" height="39" rx="7"/><rect x="161" y="154" width="75" height="32" rx="7"/></g><g fill="none" stroke="#fff" stroke-width="12"><path d="M-10 62 365 68M-10 138l376 1M81-5l1 210M156-5l1 127-27 78M244-5l5 97 52 100M306-5l-1 79 54 40"/></g><g fill="#a8b69e" font-family="sans-serif" font-size="7"><text x="183" y="66">绿荫路</text><text x="17" y="141">向阳路</text><text x="85" y="111" transform="rotate(-90 85 111)">晨光路</text><text x="182" y="101">邻里公园</text><text x="18" y="33">向阳小区</text><text x="272" y="34" fill="#9fbab1">演示河道</text></g><path d="m169 120-14-25 38-32 60 1" fill="none" stroke="#82af91" stroke-width="2" stroke-dasharray="4 3"/></svg><div class="map-label">附近 <span>${db.masters.length} 位</span> 师傅可预约<small id="map-status">${state.position?'已定位 '+state.position.lat.toFixed(3)+', '+state.position.lng.toFixed(3)+' · 地图仍为示意':'示意地图 · 非真实位置'}</small></div>${btn('locate',I('location'),'map-locate','aria-label="获取我的位置"')}<div id="map-markers">${mapMarkers()}</div><div class="user-pin" id="user-map-pin"></div>${btn('map-live',state.mapLive?'停止轨迹演示':'播放位置演示','map-live')}<div class="map-selection" id="map-selection" ${state.selectedMaster?'':'hidden'}>${mapSelection()}</div></div>`;}
function mapMarkers(){return db.masters.map((m,i)=>{const positions=[[27,43],[73,38],[32,80]],p=positions[i%3],phase=state.mapTick*.5+i;return btn('map-master',avatar(m.name),`master-marker ${state.selectedMaster===m.id?'selected':''}`,`data-id="${esc(m.id)}" aria-label="查看${esc(m.name)}的位置" style="left:${p[0]+(state.mapLive?Math.sin(phase)*5:0)}%;top:${p[1]+(state.mapLive?Math.cos(phase)*5:0)}%"`);}).join('');}
function mapSelection(){const m=db.masters.find(m=>m.id===state.selectedMaster);return m?`${esc(m.name)} · 距你 ${m.distance.toFixed(1)} km · ${m.rating} 分`:'';}
function servicePage(){return `<div class="page"><header class="page-header"><div><h1 class="page-title">上门维修</h1></div>${btn('address',`${I('pin')} 示例城`,'service-location')}</header><div class="search-box" style="margin-bottom:16px">${I('search')}<input id="master-search" value="${esc(state.masterQuery)}" aria-label="搜索师傅" placeholder="搜索师傅、维修电器或服务"></div>${mapMarkup()}<form class="repair-form" data-form="booking">${bookingFields()}</form><div class="section-heading"><h2>附近好师傅</h2></div><div class="filter-row" style="padding:0;margin-bottom:13px">${['综合推荐','距离最近','评分优先'].map(t=>btn('master-sort',t,`chip ${state.masterSort===t?'active':''}`,`data-value="${t}"`)).join('')}</div><div id="master-list">${masterList()}</div></div>`;}
function bookingFields(master){const b=state.booking,prefix=master?'booking-direct':'booking-quick';return `<div class="form-title"><h3>${master?`预约${esc(master.name)}`:'预约上门'}</h3><span>${master?'自主预约':'一键匹配'}</span></div><div class="form-row"><label for="${prefix}-address">上门地址</label><input id="${prefix}-address" name="address" maxlength="100" value="${esc(b.address)}" placeholder="填写小区、楼栋和门牌号" required>${I('pin')}</div><div class="form-row"><label for="${prefix}-phone">联系电话</label><input id="${prefix}-phone" name="phone" type="tel" inputmode="tel" maxlength="11" pattern="1[3-9][0-9]{9}" value="${esc(b.phone)}" placeholder="请输入 11 位手机号码" required></div><div class="form-row"><label for="${prefix}-device">维修电器</label><select id="${prefix}-device" name="device">${db.devices.map(d=>`<option value="${esc(d.id)}" ${b.device===d.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select>${I('chevron')}</div><div class="form-row"><label for="${prefix}-reason">问题描述</label><input id="${prefix}-reason" name="reason" maxlength="200" value="${esc(b.reason)}" placeholder="例如：冰箱不制冷、有异响" required></div><div class="form-row"><label for="${prefix}-slot">预约时间</label><select id="${prefix}-slot" name="slot">${(master?master.slots:[...new Set(db.masters.flatMap(m=>m.slots))]).map(s=>`<option ${b.slot===s?'selected':''}>${esc(s)}</option>`).join('')}</select>${I('calendar')}</div><input hidden name="master" value="${master?esc(master.id):''}"><div class="price-inline"><span>上门检测参考价</span><b>${master?`¥${master.price} 起`:'¥50–70'}</b></div><button class="primary-btn" type="submit">${I(master?'calendar':'phone')}${master?'确认预约信息':'一键呼叫 · 匹配师傅'}</button><p class="form-note">演示预约 · 不产生真实订单或费用</p>`;}
function masterList(){let list=db.masters.filter(m=>(m.name+m.title+m.tags.join('')).includes(state.masterQuery));if(state.masterSort==='距离最近')list.sort((a,b)=>a.distance-b.distance);if(state.masterSort==='评分优先')list.sort((a,b)=>b.rating-a.rating);return list.length?list.map(masterCard).join(''):empty('没有找到对应的师傅','试试搜索“冰箱”“空调”或师傅姓名。');}
function masterCard(m){return btn('master',`<div class="master-card-top"><div class="master-avatar">${avatar(m.name)}</div><div><div class="master-name">${esc(m.name)} <span class="verified">认证示例</span></div><div class="master-rating"><strong>★ ${m.rating.toFixed(1)}</strong> · 已服务 ${m.jobs} 单</div></div><span class="master-distance">${m.distance.toFixed(1)} km</span></div><div class="master-tags">${m.tags.filter(t=>!t.includes('示例')).map(t=>`<span>${esc(t)}</span>`).join('')}<span>${esc(m.experience)}</span></div><div class="master-card-bottom"><span><b><small>¥</small>${m.price}</b> 起 / 上门检测</span><span class="availability">${esc(m.slots[0])} 可约</span></div>`,'master-card',`data-id="${esc(m.id)}"`);}
function profilePage(){return `<div class="page"><header class="page-header" style="margin-bottom:0"><h1 class="page-title">我的</h1>${btn('settings',I('settings'),'icon-btn','aria-label="设置"')}</header><div class="profile-head"><div class="profile-avatar">${avatar(db.profile.name,'#dce9cf')}</div><div><h2>${esc(db.profile.name)}</h2><p>懂懂号 ${esc(db.profile.id.match(/\d+/)?.[0]||'102867')}</p></div>${btn('edit-profile',I('chevron'),'icon-btn','aria-label="编辑个人资料"')}</div><div class="profile-stats">${btn('collection',`<b>${db.favorites.length}</b>我的收藏`,'profile-stat')}${btn('my-posts',`<b>${db.posts.filter(p=>p.own).length}</b>我的帖子`,'profile-stat')}${btn('device-list',`<b>${db.devices.length}</b>我的电器`,'profile-stat')}</div><div class="white-panel"><div class="section-heading"><h2 style="font-size:15px">我的维修订单</h2>${btn('orders',`全部订单 ${I('chevron')}`,'text-btn')}</div><div class="order-icons">${[['待上门','calendar'],['服务中','tool'],['待评价','star'],['售后','shield']].map(([t,i],index)=>btn('orders',`${I(i)}<span>${t}</span>${index===0&&db.orders.some(o=>o.status==='待上门')?`<b class="number-dot">${db.orders.filter(o=>o.status==='待上门').length}</b>`:''}`,'',`data-filter="${t}"`)).join('')}</div></div><div class="white-panel">${menu('device-list','home','我的电器',`${db.devices.length} 台家电`)}${menu('collection','bookmark','我的收藏','教程与经验')}${menu('my-posts','edit','我的帖子','分享生活小妙招')}${menu('messages','bell','消息中心','2 条服务消息')}</div><div class="white-panel">${menu('address','pin','地址管理','便捷预约上门')}${menu('help','help','帮助与反馈')}${menu('editor','edit','原型内容编辑','支持随时修改')}</div></div>`;}
function menu(action,ic,title,trailing=''){return btn(action,`${I(ic)}${title}<span class="trailing">${esc(trailing)}${I('chevron')}</span>`,'menu-row');}
function snapshotModal(){const m=modalStack.at(-1),body=$('.sheet-body');if(!m||!body)return;const copy=body.cloneNode(true),live=$$('input,textarea,select',body),saved=$$('input,textarea,select',copy);live.forEach((el,i)=>{const target=saved[i];if(el.tagName==='TEXTAREA')target.textContent=el.value;else if(el.tagName==='SELECT')[...target.options].forEach((o,j)=>o.toggleAttribute('selected',el.options[j].selected));else if(el.type==='checkbox'||el.type==='radio')target.toggleAttribute('checked',el.checked);else if(el.type!=='file')target.setAttribute('value',el.value);});m.html=copy.innerHTML;}
function showModal(title,html,options={}){snapshotModal();modalStack.push({title,html,...options});paintModal();}
function paintModal(){modalEpoch++;const m=modalStack.at(-1);for(const selector of ['#screen','#nav','#float-layer']){const el=$(selector);if(el)el.inert=!!m;}if(!m){$('#modal-root').innerHTML='';return;}$('#modal-root').innerHTML=`<div class="modal-overlay"><section class="sheet ${m.full?'full':''} ${m.className||''}" role="dialog" aria-modal="true" aria-label="${esc(m.title)}"><div class="sheet-handle"></div><header class="sheet-header"><h2>${esc(m.title)}</h2>${btn('modal-back',I('close'),'icon-btn','aria-label="关闭当前页面"')}</header><div class="sheet-body">${m.html}</div></section></div>`;if(m.mount)m.mount();const focusTarget=$('.sheet-header .icon-btn');focusTarget?.focus({preventScroll:true});}
function stopCamera(){cameraRequestEpoch++;cameraStream?.getTracks().forEach(t=>t.stop());cameraStream=null;}
function backModal(){stopCamera();state.recognizing=false;modalStack.pop();paintModal();if(!modalStack.length)$('[aria-current="page"]')?.focus({preventScroll:true});}
function closeAll(){stopCamera();modalStack=[];paintModal();}
function addHistory(type,id){db.history=db.history.filter(h=>h.id!==id);db.history.unshift({type,id,time:Date.now()});db.history=db.history.slice(0,30);save();}
function findContent(kind,id){for(const d of db.devices){const item=d[kind].find(v=>v.id===id);if(item)return {d,item};}return null;}
function favoriteButton(id){return btn('favorite',`${I('bookmark')}${db.favorites.includes(id)?'已收藏':'收藏'}`,`secondary-btn ${db.favorites.includes(id)?'active':''}`,`data-id="${esc(id)}"`);}
function guideVisual(item,index){
  const {guides,photos}=window.GUIDE_MEDIA;
  const key=guides[item.guideKey]?.photos?.[index+1];
  const photo=photos[key];
  if(!photo)return '';
  return `<figure class="guide-photo">
    <img class="guide-visual" src="media/photos/${esc(key)}.webp" loading="lazy" alt="${esc(photo.title)}">
    <figcaption>${esc(photo.title)}
      <span><a href="${esc(photo.url)}" target="_blank" rel="noopener noreferrer">${esc(photo.credit||'图片来源')}</a>
      ${photo.license?` · <a href="${esc(photo.license)}" target="_blank" rel="noopener noreferrer">CC BY 3.0</a>`:''}</span>
    </figcaption>
  </figure>`;
}
function guideVideo(item){
  const {guides,videos,photos}=window.GUIDE_MEDIA;
  const media=guides[item.guideKey];
  const video=videos[media?.video];
  if(!video)return '';
  const related=videos[media.relatedVideo]||media.related;
  const preview=Object.values(media.photos)[0];
  const player=video.file
    ? `<video class="guide-video" controls playsinline preload="none" poster="media/footage/${esc(video.file)}.webp" aria-label="${esc(video.title)}">
        <source src="media/footage/${esc(video.file)}.mp4" type="video/mp4">
        当前浏览器无法播放，请打开原视频。
      </video>`
    : `<div class="guide-player">
        ${btn('play-guide-video',`<img src="media/photos/${esc(preview)}.webp" alt="" aria-hidden="true">
        <span class="guide-play-label">${I('play')}播放视频</span>`,'guide-video guide-video-button',`data-video="${esc(media.video)}" aria-label="播放：${esc(video.title)}" aria-description="封面为实拍部位参考：${esc(photos[preview].title)}"`)}
      </div>`;
  return `<section class="guide-video-section" aria-labelledby="guide-video-title">
    <h4 id="guide-video-title">实拍视频</h4>
    ${player}
    <div class="guide-video-caption"><strong>${esc(video.title)}</strong><p>${esc(video.note)}</p></div>
    <div class="guide-media-links">
      <a href="${esc(video.url)}" target="_blank" rel="noopener noreferrer">原视频 · ${esc(video.owner)}</a>
      ${related?`<a href="${esc(related.url)}" target="_blank" rel="noopener noreferrer">${esc(related.title)} ↗</a>`:''}
    </div>
  </section>`;
}
function playGuideVideo(button){
  const video=window.GUIDE_MEDIA.videos[button.dataset.video];
  if(!video?.bvid)return;
  const player=button.closest('.guide-player');
  if(!player)return;
  const src=new URL('https://player.bilibili.com/player.html');
  src.search=new URLSearchParams({bvid:video.bvid,cid:video.cid,page:'1',autoplay:'1',danmaku:'0'});
  player.innerHTML=`<iframe class="guide-video" src="${esc(src.href)}" title="${esc(video.title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
  player.querySelector('iframe').focus();
}
function showGuide(kind,id){
  const found=findContent(kind,id);
  if(!found)return;
  const {d,item}=found;
  const issue=kind==='issues';
  const guide=guideFor(item.guideKey);
  addHistory(issue?'issue':'tutorial',id);
  const steps=item.steps.map((text,index)=>{
    const label=guide?.steps[index]?.[0];
    return `<article class="guide-step">
      <div class="guide-step-top"><span class="step-number">${index+1}</span>
        <div>${label?`<h5>${esc(label)}</h5>`:''}<p>${esc(text)}</p></div>
        ${issue?`<input type="checkbox" class="step-check" aria-label="第${index+1}步已检查">`:''}
      </div>${guideVisual(item,index)}
    </article>`;
  }).join('');
  showModal(issue?'故障排查':'使用教程',`<div class="guide-detail">
    <div class="guide-context">${esc(d.name)} · ${esc(d.model)}</div>
    <h3 class="detail-heading">${esc(item.title)}</h3>
    ${issue?`<div class="safe-note guide-warning">${I('shield')}<span>${esc(item.safety)}</span></div>`:''}
    ${guideVideo(item)}
    <section class="guide-steps"><h4>图文步骤</h4>${steps}</section>
    <div class="button-row">${issue?btn('resolved','已解决','secondary-btn'):favoriteButton(id)}${btn('ai',`${I('community')} 问小懂 AI`,'primary-btn',`data-guide-id="${esc(id)}"`)}</div>
    ${issue?`<div class="button-row">${btn('issue-help','去社区求助','secondary-btn',`data-reason="${esc(item.title)}" data-device="${esc(d.id)}"`)}${btn('issue-service','预约师傅','secondary-btn',`data-device="${esc(d.id)}" data-reason="${esc(item.title)}"`)}</div>`:''}
  </div>`,{full:true});
}
function showIssue(id){showGuide('issues',id);}
function showTutorial(id){showGuide('tutorials',id);}
function deviceDetail(id=current().id){const d=db.devices.find(v=>v.id===id);if(!d)return;showModal('电器档案',`<div class="detail-hero">${d.image?`<img src="${esc(d.image)}" alt="电器图片" style="height:100%;max-width:100%;object-fit:contain">`:art(d.type)}</div><h3 class="detail-heading">${esc(d.name)}</h3><p class="detail-sub">${esc(d.brand)} · ${esc(d.model)}</p><div class="price-table"><div>所在空间<strong>${esc(d.room)}</strong></div><div>购入时间<strong>${esc(d.purchased)}</strong></div><div>保修信息<strong>${esc(d.warranty)}</strong></div><div>养护状态<strong>${esc(d.health)}</strong></div></div>${d.observedProblem?`<div class="white-panel"><h4 class="subheading">识别时记录的问题</h4><p class="detail-sub">${esc(d.observedProblem)}</p><p class="helper-text">此为记录的现象，不代表故障诊断。</p></div>`:''}<div class="button-row">${btn('edit-device','编辑档案','secondary-btn',`data-id="${esc(d.id)}"`)}${btn('open-device','查看故障和教程','primary-btn',`data-id="${esc(d.id)}"`)}</div>`);}
function showPost(id,replace=false){const p=db.posts.find(v=>v.id===id);if(!p)return;addHistory('post',id);const html=`<div class="author-row"><span class="post-avatar">${avatar(p.avatar||p.author)}</span><strong>${esc(p.author)}</strong>${p.own?btn('edit-post','编辑帖子','',`data-id="${esc(p.id)}"`):btn('follow',db.following.includes(p.author)?'已关注':'+ 关注','',`data-author="${esc(p.author)}"`)}</div><div class="post-detail-cover">${p.image?`<img src="${esc(p.image)}" alt="帖子配图">`:window.AppArt.cover(p.cover,db.posts.indexOf(p))}</div><span class="detail-label">${esc(p.category)}</span>${applianceBadge(p.appliance,'post-appliance detail-appliance')}<h3 class="detail-heading">${esc(p.title)}</h3><div class="post-body">${esc(p.body)}</div><div class="social-actions">${btn('like',`${I('heart')}${p.likes+(db.likes.includes(id)?1:0)}`,db.likes.includes(id)?'active':'',`data-id="${esc(id)}"`)}${btn('favorite',`${I('bookmark')}${db.favorites.includes(id)?'已收藏':'收藏'}`,db.favorites.includes(id)?'active':'',`data-id="${esc(id)}"`)}${btn('focus-comment',`${I('community')}评论`)}</div><h4 class="comments-title">评论 · ${p.comments.length}</h4><div id="comments">${p.comments.map(c=>`<div class="comment"><b>${esc(c.author)}</b>${esc(c.text)}</div>`).join('')||'<p class="helper-text">来留下第一条评论吧。</p>'}</div><form class="comment-form" data-form="comment"><input name="text" id="comment-input" aria-label="评论内容" placeholder="分享你的看法…" maxlength="300" required><input hidden name="id" value="${esc(id)}"><button type="submit">发送</button></form>`;if(replace){modalStack.at(-1).html=html;paintModal();}else showModal('交流 · 生活经验',html);}
function publishPost(prefill='',id,deviceId=''){
  const post=id?db.posts.find(p=>p.id===id):null;
  state.publishImage=post?.image||null;
  const device=db.devices.find(d=>d.id===deviceId)
    || (post?.appliance?db.devices.find(d=>sameModel(d,post.appliance)):null)
    || (!post&&state.communityTab==='同款'?selectedSameModel():null);
  const retained=post?.appliance&&!device?`<option value="__keep" selected>${esc(post.appliance.name)} · ${esc(post.appliance.model)}</option>`:'';
  const covers=[['kitchen','厨房'],['fridge','冰箱'],['laundry','洗衣机'],['ac','空调'],['tip','养护清单'],['repair','维修记录']];
  showModal(post?'编辑帖子':'发布帖子',`<form data-form="publish">
    <input hidden name="id" value="${esc(post?.id)}">
    <label class="edit-field">帖子类型<select name="category">${['经验','求助','教程'].map(c=>`<option ${c===(post?.category||(prefill?'求助':'经验'))?'selected':''}>${c}</option>`).join('')}</select></label>
    <label class="edit-field">关联电器<select name="applianceId"><option value="">不关联</option>${retained}${db.devices.map(d=>`<option value="${esc(d.id)}" ${device?.id===d.id?'selected':''}>${esc(d.name)} · ${esc(d.model)}</option>`).join('')}</select></label>
    <label class="edit-field">标题<input name="title" maxlength="40" value="${esc(post?.title||prefill)}" placeholder="输入标题" required></label>
    <label class="edit-field">正文<textarea name="body" maxlength="3000" placeholder="描述你的经验或问题" required>${esc(post?.body||'')}</textarea></label>
    <label class="upload-box">${I('image')}添加照片<input type="file" id="post-photo" accept="image/*" hidden></label>
    <div id="publish-preview">${post?.image?`<img class="upload-preview" src="${esc(post.image)}" alt="帖子配图">`:''}</div>
    <label class="edit-field">默认封面<select name="cover">${covers.map(([value,title])=>`<option value="${value}" ${(post?.cover||device?.type)===value?'selected':''}>${title}</option>`).join('')}</select></label>
    <div class="form-error" id="publish-error"></div>
    <button class="primary-btn" type="submit">${post?'保存修改':'发布'}</button>
    <p class="helper-text">演示帖子保存在当前浏览器。</p>
  </form>`);
}
function submitPost(values){
  if(!values.title.trim()||!values.body.trim()){
    $('#publish-error').textContent='请填写标题和正文';
    return;
  }
  const existing=values.id?db.posts.find(p=>p.id===values.id):null;
  const device=db.devices.find(d=>d.id===values.applianceId);
  const appliance=values.applianceId==='__keep'?existing?.appliance||null:applianceTag(device);
  const changes={title:values.title.trim(),body:values.body.trim(),category:values.category,cover:values.cover,image:state.publishImage,appliance};
  if(existing)Object.assign(existing,changes);
  else db.posts.unshift({
    id:'post-'+Date.now(),author:db.profile.name,avatar:db.profile.name.slice(0,2),
    likes:0,comments:[],own:true,summary:values.body.slice(0,70),...changes
  });
  save();
  state.category='全部';
  state.communityTab=device&&state.communityTab==='同款'?'同款':'发现';
  if(state.communityTab==='同款')state.sameModelDevice=device.id;
  navigate('community');
  toast(existing?'帖子已更新':'帖子已发布');
}
function masterThread(id){return db.masterThreads.find(t=>t.masterId===id);}
function masterMessages(master,role){
  const messages=masterThread(master.id)?.messages||[];
  const conversation=[{role:'master',text:`你好，我是${master.name}。你可以先说下电器型号和遇到的问题。`},...messages];
  return conversation.map(message=>`<div class="service-message ${message.role===role?'outgoing':''}">
    ${message.role!==role?`<span class="service-message-avatar">${avatar(message.role==='master'?master.name:db.profile.name)}</span>`:''}
    <p>${esc(message.text)}</p>
  </div>`).join('');
}
function renderMasterMessages(master,role){
  const area=$('#master-chat-messages');
  if(!area)return;
  area.innerHTML=masterMessages(master,role);
  area.scrollTop=area.scrollHeight;
}
function openMasterChat(id,role='user',replace=false){
  const master=db.masters.find(m=>m.id===id);
  if(!master){toast('该师傅资料已更新，请重新选择师傅');return;}
  const viewer=role==='master'?'师傅视角':'用户视角';
  const title=`${master.name} · 在线咨询`;
  const html=`<div class="service-chat">
    <header class="service-chat-header"><div class="master-avatar">${avatar(master.name)}</div><div><strong>${esc(master.name)}</strong><span>演示会话 · ${viewer}</span></div>
      ${btn('switch-master-role',role==='master'?'切回用户':'切到师傅','chat-role-btn',`data-id="${esc(id)}" data-role="${role==='master'?'user':'master'}"`)}
    </header>
    <div id="master-chat-messages" class="service-chat-messages" role="log" aria-live="polite"></div>
    <form class="chat-input" data-form="master-chat"><input hidden name="masterId" value="${esc(id)}"><input hidden name="role" value="${role}"><input name="text" aria-label="咨询消息" placeholder="输入消息" maxlength="500" required><button type="submit" aria-label="发送消息">${I('send')}</button></form>
  </div>`;
  const options={kind:'master-chat',masterId:id,role,full:true,mount:()=>renderMasterMessages(master,role)};
  if(replace){modalStack[modalStack.length-1]={title,html,...options};paintModal();}
  else showModal(title,html,options);
}
function masterReply(master,text){
  if(/焦味|冒烟|火花|漏电/.test(text))return '先停用电器。在安全的前提下断电，先别触碰有水或发热的地方。建议尽快请专业人员现场检查。';
  if(/价格|费用|多少钱|报价/.test(text))return `上门检测参考价是 ${master.price} 元起。检测后会先说明维修项目和配件费用，你确认后再维修。`;
  if(/预约|什么时候|有空|几点|时间/.test(text))return `目前可约：${master.slots.slice(0,2).join('，')}。可以在师傅详情选择时段。`;
  if(/不冷|不制冷|制冷/.test(text))return '想确认一下，是冷藏和冷冻都不冷，还是只有一个区？方便的话发一下设定温度和面板提示，我可以先帮你缩小范围。';
  if(/漏水|滴水|不排水/.test(text))return '水是从门边、机器底部还是排水管出来的？请先暂停使用，记下开始漏水的时机，避免用工具拆机器。';
  return '收到。请补充电器型号、问题出现的时间，以及屏幕上有没有报错。这样更容易判断要先检查哪里。';
}
function submitMasterChat(values,form){
  const dialog=modalStack.at(-1);
  const master=db.masters.find(m=>m.id===values.masterId);
  const text=values.text.trim();
  const role=values.role;
  if(!text||!master||dialog?.kind!=='master-chat'||dialog.masterId!==master.id||dialog.role!==role)return;
  let thread=masterThread(master.id);
  if(!thread){thread={masterId:master.id,messages:[]};db.masterThreads.push(thread);}
  const message={role,text};
  thread.messages.push(message);
  thread.messages=thread.messages.slice(-60);
  save();
  form.elements.text.value='';
  renderMasterMessages(master,role);
  if(role==='master')return;
  const epoch=datasetEpoch;
  setTimeout(()=>{
    if(epoch!==datasetEpoch||db.masterThreads.find(t=>t.masterId===master.id)!==thread||thread.messages.at(-1)!==message)return;
    thread.messages.push({role:'master',text:masterReply(master,text)});
    thread.messages=thread.messages.slice(-60);
    save();
    const currentDialog=modalStack.at(-1);
    if(currentDialog?.kind==='master-chat'&&currentDialog.masterId===master.id)renderMasterMessages(master,currentDialog.role);
  },850);
}
function masterMessageList(){
  return db.masterThreads.slice().reverse().map(thread=>{
    const master=db.masters.find(m=>m.id===thread.masterId);
    if(!master)return '';
    const last=thread.messages.at(-1);
    return btn('contact-master',`${I('community')}<span><strong>${esc(master.name)} · 在线咨询</strong><small>${esc(last?.text||'')}</small></span>`,'search-result',`data-id="${esc(master.id)}"`);
  }).join('');
}
function masterDetail(id){const m=db.masters.find(v=>v.id===id);if(!m)return;showModal('师傅详情',`<div class="master-detail-head"><div class="master-avatar">${avatar(m.name)}</div><div><h3>${esc(m.name)}</h3><p>${esc(m.title)} · 距你 ${m.distance.toFixed(1)} km</p></div></div><span class="detail-label">★ ${m.rating} 分 · 已服务 ${m.jobs} 单 · ${esc(m.experience)}</span><p class="detail-sub">${esc(m.bio)}</p><div class="master-tags">${m.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div><h4 class="subheading">服务参考价格</h4><div class="price-table">${m.fees.map(f=>`<div>${esc(f.item)}<strong>${esc(f.price)}</strong></div>`).join('')}</div><p class="helper-text">检测、人工及配件费分别展示；实际维修需检测后另行确认报价。</p><h4 class="subheading">可预约时间</h4><div class="slot-grid">${m.slots.map((s,i)=>btn('select-slot',esc(s),i===0?'active':'',`data-slot="${esc(s)}"`)).join('')}</div><h4 class="subheading">用户评价 <span class="helper-text">${m.reviews.length} 条示例</span></h4>${m.reviews.map(r=>`<div class="comment"><b>${esc(r.author)} <span style="color:#c79b63">★ ${r.rating}</span></b>${esc(r.text)}</div>`).join('')}<div class="button-row">${btn('contact-master',`${I('community')} 在线咨询`,'secondary-btn',`data-id="${esc(m.id)}"`)}${btn('book-master','预约这位师傅','primary-btn',`data-id="${esc(m.id)}"`)}</div>`);state.booking.slot=m.slots[0];}
function bookMaster(id){const m=db.masters.find(v=>v.id===id);if(!m)return;const device=db.devices.find(d=>d.id===state.booking.device);const typeLabel=device?.type==='fridge'?'冰箱':device?.type==='ac'?'空调':'洗衣机';if(!m.tags.includes(typeLabel)){const compatible=db.devices.find(d=>m.tags.includes(d.type==='fridge'?'冰箱':d.type==='ac'?'空调':'洗衣机'));if(!compatible){toast('我的电器中暂无这位师傅支持的类型，请先添加对应电器或选择其他师傅');return;}state.booking.device=compatible.id;toast(`已按${m.name}的服务范围选择电器`);}showModal('预约上门',`<form class="repair-form" data-form="booking">${bookingFields(m)}</form>`);}
function confirmBooking(form){const values=Object.fromEntries(new FormData(form));if(!values.address.trim()||!values.reason.trim()||!/^1[3-9]\d{9}$/.test(values.phone)){toast('请填写地址、问题和正确的手机号码');return;}state.booking={address:values.address.trim(),phone:values.phone,device:values.device,reason:values.reason.trim(),slot:values.slot};const d=db.devices.find(v=>v.id===values.device);if(!d){toast('所选电器已变更，请重新选择');return;}const type=d.type==='fridge'?'冰箱':d.type==='ac'?'空调':'洗衣机';let master=values.master?db.masters.find(m=>m.id===values.master):db.masters.filter(m=>m.tags.includes(type)&&m.slots.includes(values.slot)).sort((a,b)=>a.distance-b.distance)[0];if(values.master&&master&&(!master.tags.includes(type)||!master.slots.includes(values.slot))){toast('这位师傅暂不支持该电器或时段，请重新选择');return;}if(!master){showModal('当前时段暂无匹配',`<div class="empty-state">${I('calendar')}<h3>换个时间，好师傅更容易约到</h3><p>当前电器与所选时段暂无匹配的师傅。你也可以从师傅主页选择可约时间。</p>${btn('modal-back','修改预约时间','primary-btn')}</div>`);return;}state.pendingBooking={...state.booking,master:master.id};const html=`<div class="matching"><div class="matching-visual">${I('tool')}</div><h3>正在为你寻找合适的师傅</h3><p>根据维修电器、服务范围和预约时间匹配<br>演示匹配中，请稍候</p></div>`;showModal(values.master?'确认预约':'正在匹配师傅',html);const epoch=modalEpoch;setTimeout(()=>{if(modalEpoch!==epoch)return;const b=state.pendingBooking;modalStack.at(-1).title='确认预约信息';modalStack.at(-1).html=`<div class="recognition-result">${I('check')}<h3>${values.master?'可以预约这位师傅':'已找到适合你的师傅'}</h3><p>请核对信息，确认后创建演示订单</p></div>${masterCard(master)}<div class="price-table"><div>维修电器<strong>${esc(d.name)}</strong></div><div>上门时间<strong>${esc(b.slot)}</strong></div><div>上门检测<strong>¥${master.price} 起</strong></div><div>维修人工 / 配件<strong>检测后单独报价</strong></div></div><p class="detail-sub">${esc(b.address)}<br>${esc(b.phone)}<br>问题：${esc(b.reason)}</p><div class="safe-note">${I('order')}<span>这是可取消的演示预约，不会联系真实师傅、扣款或发送你的信息。</span></div>${btn('create-order','确认预约 · 创建演示订单','primary-btn')}`;paintModal();},1100);}
function createOrder(){if(!state.pendingBooking)return;const b=state.pendingBooking,o={...b,id:'DXD'+Date.now().toString().slice(-10),created:new Date().toISOString(),status:'待上门'};db.orders.unshift(o);state.pendingBooking=null;db.profile.phone=b.phone;db.profile.address=b.address;save();closeAll();showOrder(o.id);render(true);toast('预约已创建，可在“我的订单”查看');}
function showOrders(filter){const orders=db.orders.filter(o=>!filter||o.status===filter);showModal(filter?`${filter}订单`:'我的维修订单',orders.length?orders.map(o=>{const m=db.masters.find(m=>m.id===o.master);return btn('order-detail',`<div class="order-card-head"><strong>${esc(db.devices.find(d=>d.id===o.device)?.name||'家电维修')}</strong><span>${esc(o.status)}</span></div><p>${esc(m?.name||'师傅')} · ${esc(o.slot)}<br>${esc(o.reason)}</p><p>${esc(o.id)}</p>`,'order-card',`data-id="${esc(o.id)}" style="width:100%;text-align:left"`);}).join(''):empty('这里还没有订单','需要帮忙时，附近好师傅随时可预约。','go-service','去预约师傅'));}
function showOrder(id){const o=db.orders.find(v=>v.id===id);if(!o)return;const m=db.masters.find(v=>v.id===o.master),d=db.devices.find(v=>v.id===o.device);showModal('预约详情',`<div class="recognition-result">${I(o.status==='已取消'?'calendar':'check')}<h3>${esc(o.status==='已取消'?'预约已取消':'预约成功，安心等待')}</h3><p>订单 ${esc(o.id)} · 演示订单</p></div><div class="order-timeline"><div class="timeline-step current">已提交预约<small>${new Date(o.created).toLocaleString('zh-CN')}</small></div><div class="timeline-step ${o.status==='待上门'?'current':''}">${o.status==='已取消'?'预约已取消':'等待师傅上门'}<small>${esc(o.slot)}</small></div>${o.status!=='已取消'?'<div class="timeline-step">检测与报价确认<small>维修前确认方案与费用</small></div><div class="timeline-step">维修完成<small>验收后评价服务</small></div>':''}</div><div class="price-table"><div>师傅<strong>${esc(m?.name||'师傅')}</strong></div><div>电器<strong>${esc(d?.name||'家电')}</strong></div><div>参考检测费<strong>¥${m?.price||60} 起</strong></div></div><p class="detail-sub">上门地址：${esc(o.address)}<br>联系电话：${esc(o.phone)}<br>问题：${esc(o.reason)}</p>${o.status==='待上门'?`${btn('contact-master',`${I('community')} 在线咨询`,'primary-btn',`data-id="${esc(o.master)}"`)}${btn('cancel-order','取消演示预约','danger-btn',`data-id="${esc(id)}"`)}`:''}`);}
function showCamera(){state.recognizing=false;state.cameraMessage='';state.cameraImage=null;showModal('拍照识别',cameraMarkup(),{full:true,className:'camera-sheet'});}
function cameraMarkup(){return `<p class="camera-top-hint">${state.cameraMode==='电器识别'?'将电器或铭牌放进取景框':'拍下异常部位，辅助描述你遇到的问题'}</p><div class="camera-view" id="camera-view">${state.cameraImage?`<img src="${esc(state.cameraImage)}" alt="待识别照片">`:art(state.cameraType)}<div class="camera-scan"></div><div class="scan-line"></div></div><div class="camera-type">${['电器识别','问题识别'].map(t=>btn('camera-mode',t,state.cameraMode===t?'active':'',`data-value="${t}"`)).join('')}</div><div class="camera-controls">${btn('album',`${I('image')}相册`,'album-btn')}${btn('shutter','<span></span>','shutter','aria-label="拍照并识别"')}${btn('enable-camera',`${I('camera')}启用相机`,'album-btn')}</div><input id="camera-file" type="file" accept="image/*" hidden><p class="helper-text">${state.cameraImage?'已选择照片，可点击快门体验识别':'默认显示示例取景，点击快门体验识别流程'}<br>当前为原型演示，识别结果需手动确认</p><div id="camera-feedback"></div><div style="text-align:center">${btn('manual-device','手动填写电器信息','tiny-link')}</div>`;}
function refreshCamera(){const m=modalStack.at(-1);if(m?.className==='camera-sheet'){m.html=cameraMarkup();paintModal();}}
async function enableCamera(){if(!navigator.mediaDevices?.getUserMedia){$('#camera-feedback').innerHTML='<p class="camera-fallback">当前环境无法打开相机，可从相册选择照片或使用示例取景。</p>';return;}stopCamera();const request=cameraRequestEpoch,epoch=modalEpoch;try{const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(request!==cameraRequestEpoch||epoch!==modalEpoch||!$('#camera-view')){stream.getTracks().forEach(t=>t.stop());return;}cameraStream=stream;$('#camera-view').innerHTML='<video id="camera-video" autoplay muted playsinline></video><div class="camera-scan"></div><div class="scan-line"></div>';const video=$('#camera-video');video.srcObject=stream;await video.play();}catch{if(request===cameraRequestEpoch){stopCamera();if(epoch===modalEpoch&&$('#camera-feedback'))$('#camera-feedback').innerHTML='<p class="camera-fallback">相机未开启。你仍可以使用相册或示例取景完成体验。</p>';}}}
function shutter(){if(state.recognizing)return;const video=$('#camera-video');if(video?.videoWidth){const canvas=document.createElement('canvas');canvas.width=video.videoWidth;canvas.height=video.videoHeight;canvas.getContext('2d').drawImage(video,0,0);state.cameraImage=canvas.toDataURL('image/jpeg',.7);}stopCamera();state.recognizing=true;$('#camera-view')?.classList.add('scanning');$('#camera-feedback').innerHTML='<p class="camera-fallback">正在分析画面… 演示识别流程</p>';const epoch=modalEpoch;setTimeout(()=>{if(modalEpoch!==epoch)return;state.recognizing=false;showRecognition();},1100);}
function showRecognition(){const template=db.devices.find(d=>d.type===state.cameraType)||db.devices[0];showModal('确认识别结果',`<div class="recognition-result">${I('check')}<h3>找到一个可能的电器</h3><p>以下是示例候选，请核对并修正品牌、型号。<br>图片识别不能直接确定内部故障。</p></div>${state.cameraImage?`<img src="${esc(state.cameraImage)}" class="upload-preview" alt="所选照片">`:`<div class="detail-hero">${art(template.type)}</div>`}<form data-form="add-device"><label class="edit-field">电器类型<select name="type" id="recognition-type">${[['fridge','冰箱'],['ac','空调'],['laundry','洗衣机']].map(([v,t])=>`<option value="${v}" ${v===template.type?'selected':''}>${t}</option>`).join('')}</select></label><label class="edit-field">电器名称<input name="name" id="recognition-name" required maxlength="30" value="${esc(template.name)}"></label><label class="edit-field">品牌<input name="brand" id="recognition-brand" required maxlength="40" value="${esc(template.brand)}"></label><label class="edit-field">型号<input name="model" id="recognition-model" required maxlength="40" value="${esc(template.model)}"></label><label class="edit-field">所在空间<input name="room" maxlength="20" required value="厨房"></label>${state.cameraMode==='问题识别'?'<label class="edit-field">观察到的问题<input name="symptom" placeholder="例如：门封有缝隙、面板提示异常"></label>':''}<button class="primary-btn" type="submit">确认并添加到我的电器</button><p class="helper-text">识别为示例结果。你可以全部修改，也可以返回重拍。</p></form>`);}
function addDevice(form){
  const data=Object.fromEntries(new FormData(form)),template=db.devices.find(d=>d.type===data.type)||window.SEED_CONTENT.devices.find(d=>d.type===data.type)||db.devices[0],id='device-'+Date.now(),symptom=(data.symptom||'').trim(),isProblemRecognition=state.cameraMode==='问题识别'&&!!symptom;
  const d={...clone(template),id,name:data.name.trim(),model:data.model.trim(),brand:data.brand.trim(),room:data.room.trim(),purchased:new Date().toISOString().slice(0,10),health:'新添加 · 待确认',warranty:'待补充保修凭证',type:data.type,observedProblem:symptom};
  if(!d.name||!d.model||!d.brand||!d.room){toast('请补全电器信息');return;}
  d.issues=d.issues.map((v,i)=>({...v,id:id+'-issue-'+i}));d.tutorials=d.tutorials.map((v,i)=>({...v,id:id+'-tutorial-'+i}));
  if(state.cameraImage)d.image=state.cameraImage;db.devices.push(d);state.index=db.devices.length-1;state.mode='issues';if(symptom){state.booking.device=id;state.booking.reason=symptom;}
  save();navigate('home');toast('已添加到我的电器，可左右滑动查看');
  if(isProblemRecognition)showModal('现象已记录','<div class="recognition-result">'+I('check')+'<h3>已记录现象</h3><p>以下内容是你记录的观察结果，并非故障诊断。</p></div><div class="white-panel"><h4 class="subheading">'+esc(d.name)+'</h4><p class="detail-sub">'+esc(symptom)+'</p></div><p class="helper-text">可以先查看这台电器的通用排查内容，也可以把现象带入上门预约。</p><div class="button-row">'+btn('open-device','查看排查内容','secondary-btn','data-id="'+esc(id)+'"')+btn('issue-service','预约师傅','primary-btn','data-device="'+esc(id)+'" data-reason="'+esc(symptom)+'"')+'</div>');
}
function showAI(guideId){const context=(findContent('tutorials',guideId)||findContent('issues',guideId));showModal(db.config.ai,`<div class="chat-header">${assistantAvatar()}<div><strong>家电咨询</strong><small>演示助手</small></div></div><div class="chat-messages" id="chat-messages">${chatMessages()}</div><div class="chat-suggestions">${[context?'怎么操作：'+context.item.title:'冰箱温度怎么调？','空调滤网怎么清洁？','帮我预约维修'].map(t=>btn('chat-suggest',t,'',`data-value="${t}"`)).join('')}</div><form class="chat-input" data-form="chat"><input name="text" aria-label="给AI小懂发消息" placeholder="说说你遇到的问题…" maxlength="500" required><button type="submit" aria-label="发送消息">${I('send')}</button></form>`,{kind:'chat',mount:()=>{const c=$('#chat-messages');c.innerHTML=chatMessages()+(chatBusy?'<div class="chat-bubble">小懂正在整理建议…</div>':'');c.scrollTop=c.scrollHeight;}});}
function chatMessages(){return `<div class="chat-bubble">你好，我是${esc(db.config.ai)}。家里的电器遇到什么小问题了吗？\n你可以描述现象，也可以先拍照确认型号。</div>`+db.chat.map(c=>`<div class="chat-bubble ${c.role==='user'?'user':''}">${esc(c.text)}</div>`).join('');}
function chatReply(text){const d=current();if(/焦|烟|漏电|火花|烧/.test(text))return '如果出现焦味、冒烟、漏电或火花，请立即停止使用；在安全前提下断电，远离异常部位并联系专业人员。不要自行拆机。\n你可以通过下方“预约师傅”入口继续处理。';if(/预约|师傅|上门|维修/.test(text))return '可以的。进入“上门”，填写地址、电话、电器、问题和时间，就可以体验一键匹配。\n也可以先看师傅的服务范围、评价和价格，再自主预约。上门检测与维修人工、配件分别报价。';if(/冰箱.*温度|温度怎么设|温度怎么调|冷冻.*多少/.test(text))return '数字面板：冷藏先设 4℃、冷冻设 -18℃。旋钮机型先从中档试，用冰箱温度计放中层核对。设置后关门等温度稳定，再按实测结果小幅调整。';if(/空调|滤网/.test(text))return '先停机断电，在稳固且容易够到的位置取下可拆滤网。可水洗的滤网用常温清水冲洗，放在阴凉通风处晾透后再装回。\n如果位置较高、面板难打开，建议预约专业清洁。你可以到首页切换“美的空调”，查看使用教程。';if(/冰箱|制冷/.test(text))return '冰箱制冷变弱，可以先观察这几处：\n1. 显示面板和照明是否正常。\n2. 温度设置是否改变。\n3. 食材是否挡住出风位置、柜门是否关严。\n持续异常时记录表现并预约检测，不要自行处理制冷管路。';if(/洗衣|排水|脱水/.test(text))return '请先暂停并等待滚筒完全停止。观察衣物是否缠绕、外部排水管是否受压，核对屏幕提示与本机说明书。\n桶内有水时不要强拉机门。持续晃动或排水异常可以预约专业检测。';return `我记下了：“${text}”。当前查看的电器是${d.name}（${d.model}）。\n这个原型使用示例回复。你可以在首页选择最接近的故障现象，按步骤检查，或把具体症状写到上门预约中。你也可以问我“清洁”“制冷”或“预约”。`;}
function sendChat(text){if(chatBusy||!text.trim())return false;chatBusy=true;const reply=chatReply(text),epoch=datasetEpoch;db.chat.push({role:'user',text:text.trim()});save();$('#chat-messages').innerHTML=chatMessages()+'<div class="chat-bubble" id="chat-typing">小懂正在整理建议…</div>';$('#chat-messages').scrollTop=$('#chat-messages').scrollHeight;setTimeout(()=>{if(epoch!==datasetEpoch)return;db.chat.push({role:'assistant',text:reply});db.chat=db.chat.slice(-40);chatBusy=false;save();if(modalStack.at(-1)?.kind==='chat'&&$('#chat-messages')){$('#chat-messages').innerHTML=chatMessages();$('#chat-messages').scrollTop=$('#chat-messages').scrollHeight;}},650);return true;}
function syncMapTimer(){clearInterval(mapTimer);if(state.page==='service'&&state.mapLive)mapTimer=setInterval(()=>{state.mapTick++;if($('#map-markers'))$('#map-markers').innerHTML=mapMarkers();const pin=$('#user-map-pin');if(pin){pin.style.left=(48+Math.sin(state.mapTick*.3)*3)+'%';pin.style.top=(60+Math.cos(state.mapTick*.3)*3)+'%';}},2200);}
function toggleMap(){state.mapLive=!state.mapLive;render(true);}
function locate(){if(!navigator.geolocation){toast('当前环境不支持定位，可手动填写地址');return;}toast('正在获取位置，请在浏览器中选择是否允许');navigator.geolocation.getCurrentPosition(p=>{state.position={lat:p.coords.latitude,lng:p.coords.longitude};const s=$('#map-status');if(s)s.textContent=`已定位 ${p.coords.latitude.toFixed(3)}, ${p.coords.longitude.toFixed(3)} · 地图仍为示意`;toast('已获取坐标；师傅位置与距离仍为演示数据');},()=>toast('定位未开启，可手动填写上门地址'),{timeout:8000,maximumAge:60000});}
function search(query){showModal('搜索家电与问题',`<form class="search-box small-search" data-form="search-modal">${I('search')}<input name="query" id="modal-search-input" aria-label="搜索关键词" placeholder="电器、型号、问题、故障码" value="${esc(query)}"><button class="search-key">搜索</button></form><div id="search-results">${searchResults(query)}</div>`);}
function searchResults(query){query=query.trim().toLowerCase();if(!query)return `<p class="helper-text">试试这些关键词</p><div class="chat-suggestions">${['冰箱','空调','洗衣机','清洁','不制冷'].map(t=>btn('search-keyword',t,'',`data-value="${t}"`)).join('')}</div>`;const results=[];db.devices.forEach(d=>{if((d.name+d.brand+d.model).toLowerCase().includes(query))results.push(btn('device-detail',`${I('home')}<span><strong>${esc(d.name)}</strong><small>${esc(d.model)}</small></span><span class="result-tag">我的电器</span>`,'search-result',`data-id="${esc(d.id)}"`));['issues','tutorials'].forEach(kind=>d[kind].forEach(v=>{if((v.title+(v.subtitle||'')+v.steps.join('')).toLowerCase().includes(query))results.push(btn(kind==='issues'?'issue':'tutorial',`${I(kind==='issues'?'tool':'book')}<span><strong>${esc(v.title)}</strong><small>${esc(d.name)}</small></span><span class="result-tag">${kind==='issues'?'故障':'教程'}</span>`,'search-result',`data-id="${esc(v.id)}"`));}));});return results.length?`<p class="helper-text">找到 ${results.length} 条相关内容</p>${results.join('')}`:empty('暂时没有相关结果','故障码需要结合品牌型号核对，可试试描述具体现象。','ai','问问 小懂 AI');}
function collection(){const results=[];db.devices.forEach(d=>d.tutorials.forEach(t=>{if(db.favorites.includes(t.id))results.push(btn('tutorial',`${I('book')}<span><strong>${esc(t.title)}</strong><small>${esc(d.name)}</small></span>`,'search-result',`data-id="${esc(t.id)}"`));}));db.posts.forEach(p=>{if(db.favorites.includes(p.id))results.push(btn('post',`${I('bookmark')}<span><strong>${esc(p.title)}</strong><small>${esc(p.author)}</small></span>`,'search-result',`data-id="${esc(p.id)}"`));});showModal('我的收藏',results.length?results.join(''):empty('喜欢的内容，留在这里','打开教程或社区帖子，点击“收藏”即可保存。'));}
function deviceList(){showModal('我的电器',db.devices.map(d=>`<div class="device-edit-card">${art(d.type)}<div><h3>${esc(d.name)}</h3><p>${esc(d.room)} · ${esc(d.model)}</p></div>${btn('edit-device','编辑','',`data-id="${esc(d.id)}"`)}</div>`).join('')+btn('camera',`${I('plus')} 添加新电器`,'primary-btn','style="margin-top:18px"'));}
function editDevice(id){const d=db.devices.find(v=>v.id===id);if(!d)return;showModal('编辑电器档案',`<form data-form="edit-device"><input hidden name="id" value="${esc(id)}">${[['name','电器名称'],['model','型号'],['brand','品牌'],['room','所在空间'],['purchased','购入日期'],['warranty','保修信息'],['health','养护状态']].map(([key,title])=>`<label class="edit-field">${title}<input name="${key}" type="${key==='purchased'?'date':'text'}" value="${esc(d[key])}" maxlength="60" required></label>`).join('')}<button class="primary-btn">保存电器档案</button></form>${db.devices.length>1?btn('delete-device','移除这台电器','danger-btn',`data-id="${esc(id)}"`):''}`);}
function editProfile(){showModal('编辑个人资料',`<form data-form="profile">${[['name','昵称'],['bio','个人简介'],['phone','联系电话']].map(([key,title])=>`<label class="edit-field">${title}<input name="${key}" maxlength="50" value="${esc(db.profile[key])}" ${key==='name'?'required':''}></label>`).join('')}<button class="primary-btn" type="submit">保存资料</button></form>`);}
function address(){showModal('我的上门地址',`<form data-form="address"><p class="helper-text">填写地址后，会自动带入上门预约。人物、地点和地址均为虚构演示，不代表真实服务范围。</p><label class="edit-field">详细地址<textarea name="address" maxlength="100" required>${esc(db.profile.address)}</textarea></label><label class="edit-field">联系电话<input name="phone" type="tel" maxlength="11" value="${esc(db.profile.phone)}" placeholder="11 位手机号码"></label><button class="primary-btn">保存地址</button></form>`);}
function messages(){showModal('消息中心',`${masterMessageList()}<div class="notice-card">${I('leaf')}<div><strong>欢迎来到${esc(db.config.name)}</strong><p>添加第一台电器，把型号、保修和养护信息放在一起。</p><small>系统消息 · 示例</small></div></div><div class="notice-card">${I('shield')}<div><strong>预约前，先了解价格</strong><p>上门检测、维修人工和配件分别计费，维修前请确认最终报价。</p><small>服务提醒 · 示例</small></div></div>${db.orders.map(o=>btn('order-detail',`${I('calendar')}<span><strong>维修预约${esc(o.status)}</strong><small>${esc(o.slot)} · ${esc(o.id)}</small></span>`,'search-result',`data-id="${esc(o.id)}"`)).join('')}`);}
function care(){showModal('家电养护手册',`<span class="detail-label">生活小事，慢慢做好</span><h3 class="detail-heading">好好保养，多陪你几年</h3><p class="detail-sub">把保养放进日常，选择一件电器开始吧。</p>${db.devices.map(d=>btn('tutorial',`${I('leaf')}<span><strong>${esc(d.tutorials[1]?.title||d.tutorials[0].title)}</strong><small>${esc(d.name)} · 参考本机说明书</small></span>`,'search-result',`data-id="${esc(d.tutorials[1]?.id||d.tutorials[0].id)}"`)).join('')}`);}
function settings(){showModal('设置',`<div class="white-panel"><label class="switch-row">服务消息提醒<input type="checkbox" data-setting="notifications" ${db.settings.notifications?'checked':''}></label><label class="switch-row">家电养护提醒<input type="checkbox" data-setting="reminders" ${db.settings.reminders?'checked':''}></label><p class="helper-text">仅保存开关状态，不发送真实系统推送。</p></div>${btn('editor','编辑原型内容','primary-btn')}${btn('export','导出浏览器内的数据','secondary-btn','style="margin-top:12px;width:100%"')}<p class="helper-text">本原型无需注册。资料、帖子、收藏和预约仅存储在当前设备的浏览器中。</p>`);}
function editor(){showModal('原型内容编辑',editorMarkup());}
function editorMarkup(){return `<div class="edit-tabs">${['基本设置','电器内容','社区帖子','师傅资料'].map(t=>btn('editor-tab',t,state.editorTab===t?'active':'',`data-value="${t}"`)).join('')}</div>${state.editorTab==='基本设置'?`<form data-form="config"><label class="edit-field">产品名称<input name="name" value="${esc(db.config.name)}" maxlength="12" required></label><label class="edit-field">助手名称<input name="ai" value="${esc(db.config.ai)}" maxlength="12" required></label><label class="edit-field">主题色<input type="color" name="primary" value="${esc(db.config.primary)}"></label><button class="primary-btn">保存设置</button></form><p class="helper-text">内容会保存在当前浏览器。要在其他设备继续，先导出数据，再导入。</p>`:`<p class="helper-text">可直接修改下方 JSON：${state.editorTab==='电器内容'?'电器型号、房间、故障步骤和教程':state.editorTab==='社区帖子'?'帖子标题、正文、作者与评论':'师傅信息、距离、价格、时间和评价'}。保存前会检查格式与必要字段。</p><form data-form="json-editor"><textarea name="json" aria-label="编辑JSON示例内容" style="width:100%;height:320px;font-family:Consolas,monospace;font-size:11px;line-height:1.7;border:1px solid #d9e4d0;border-radius:10px;padding:12px;background:#fff;resize:vertical" spellcheck="false">${esc(JSON.stringify(db[editorKey()],null,2))}</textarea><div class="form-error" id="json-error"></div><button class="primary-btn">验证并保存内容</button></form>`}<div class="button-row">${btn('export','导出数据','secondary-btn')}${btn('import','导入数据','secondary-btn')}</div>${btn('reset','恢复初始演示','danger-btn')}`;}
function editorKey(){return {'电器内容':'devices','社区帖子':'posts','师傅资料':'masters'}[state.editorTab];}
function validArray(key,value){
  if(!Array.isArray(value)||!value.length)throw Error('请保留至少一条记录。');
  const ids=new Set(),assertText=(record,field,label)=>{if(typeof record[field]!=='string'||!record[field].trim())throw Error(`${label}需要非空字符串字段：${field}`);},assertId=(record,label)=>{if(!record||typeof record!=='object'||Array.isArray(record))throw Error(`${label}需要对象记录。`);assertText(record,'id',label);if(ids.has(record.id))throw Error(`${label}的 id 重复。`);ids.add(record.id);};
  value.forEach((v,index)=>{const label=`第 ${index+1} 条`;assertId(v,label);const required=key==='devices'?['name','model','type','room','brand','health','warranty','purchased']:key==='posts'?['title','author','body','category','cover']:['name','title','experience','bio'];required.forEach(k=>assertText(v,k,label));
    if(v.image!=null&&v.image!==''&&(typeof v.image!=='string'||v.image.length>6*1024*1024||!/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(v.image)))throw Error('图片请使用不超过 6MB 的 PNG、JPEG、WebP 或 GIF 图片 data URL。');
    if(key==='devices'){
      if(v.observedProblem!=null&&typeof v.observedProblem!=='string')throw Error('识别时记录的问题 observedProblem 需要文字。');
      if(!['fridge','ac','laundry'].includes(v.type))throw Error('电器 type 使用 fridge、ac 或 laundry。');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(v.purchased)||!Number.isFinite(Date.parse(v.purchased)))throw Error('购入日期请使用 YYYY-MM-DD。');
      for(const kind of ['issues','tutorials']){if(!Array.isArray(v[kind])||!v[kind].length)throw Error(`${v.name} 的 ${kind} 需要至少一项。`);v[kind].forEach(c=>{assertId(c,`${v.name}的${kind}`);(kind==='issues'?['title','subtitle','tag','safety']:['title','duration']).forEach(k=>assertText(c,k,v.name));if(!Array.isArray(c.steps)||!c.steps.length||c.steps.some(step=>typeof step!=='string'||!step.trim()))throw Error('故障或教程需要非空步骤字符串数组。');});}
    }
    if(key==='posts'){
      if(!['经验','求助','教程'].includes(v.category)||!['fridge','laundry','kitchen','ac','tip','repair'].includes(v.cover))throw Error('请保留有效的帖子类型与示例封面。');
      if(v.appliance!=null&&!['name','model','type'].every(k=>typeof v.appliance[k]==='string'&&v.appliance[k].trim()))throw Error('关联电器需要名称、型号与类型。');
      if(v.avatar!=null&&typeof v.avatar!=='string')throw Error('帖子头像文字需为字符串。');
      if(!Number.isFinite(v.likes)||v.likes<0||!Array.isArray(v.comments)||v.comments.some(c=>!c||typeof c.author!=='string'||typeof c.text!=='string'))throw Error('帖子需要非负 likes 数字和 comments: [{author,text}] 数组。');
    }
    if(key==='masters'){
      if(!['distance','rating','jobs','price'].every(k=>Number.isFinite(v[k])&&v[k]>=0)||v.rating>5)throw Error('师傅距离、评分、单数和价格需为非负数字，评分不超过5。');
      if(!['tags','slots','fees','reviews'].every(k=>Array.isArray(v[k])&&v[k].length))throw Error('师傅需有 tags、slots、fees 和 reviews 数组。');
      if(v.tags.some(x=>typeof x!=='string'||!x.trim())||v.slots.some(x=>typeof x!=='string'||!x.trim())||v.fees.some(x=>!x||typeof x.item!=='string'||typeof x.price!=='string')||v.reviews.some(x=>!x||typeof x.author!=='string'||typeof x.text!=='string'||!Number.isFinite(x.rating)||x.rating<0||x.rating>5))throw Error('请保留标签、时段、费用和评价的原有字段类型。');
      if(v.phone!=null&&(typeof v.phone!=='string'||!/^1[3-9]\d(?:\d{4}|\*{4})\d{4}$/.test(v.phone.replace(/\s/g,''))))throw Error('师傅电话请使用“138 **** 0001”式遮掩示例，或 11 位手机号码。');
    }
  });return true;
}
function validatedData(source){
  if(!source||typeof source!=='object'||Array.isArray(source))throw Error('数据文件需要一个 JSON 对象。');
  for(const key of ['devices','posts','masters'])validArray(key,source[key]);
  if(!source.config||!['name','ai'].every(k=>typeof source.config[k]==='string'&&source.config[k].trim())||!/^#[0-9a-f]{6}$/i.test(source.config.primary)||!source.profile||typeof source.profile.name!=='string'||!source.profile.name.trim())throw Error('缺少有效的配置或个人资料。');
  const defaults=defaultData(),next={...defaults,...source,config:{...defaults.config,...source.config},profile:{...defaults.profile,...source.profile}};
  if(!['id','bio','address','phone'].every(k=>typeof next.profile[k]==='string')||(next.profile.phone&&!/^1[3-9]\d{9}$/.test(next.profile.phone)))throw Error('个人资料字段需为文字，联系电话需为空或 11 位手机号码。');
  if(!next.settings||Array.isArray(next.settings)||!['notifications','reminders'].every(k=>typeof next.settings[k]==='boolean'))throw Error('settings 需要 notifications 和 reminders 布尔开关。');
  for(const k of ['favorites','likes','following','orders','history','chat'])if(!Array.isArray(next[k]))throw Error(`${k} 必须为数组。`);
  for(const k of ['favorites','likes','following'])if(next[k].some(v=>typeof v!=='string'||!v.trim()))throw Error(`${k} 需要非空字符串数组。`);
  const recordIds=new Set();for(const list of [next.devices,next.posts,next.masters,...next.devices.flatMap(d=>[d.issues,d.tutorials])])for(const item of list){if(recordIds.has(item.id))throw Error('电器、帖子、师傅、故障和教程的 id 必须全局唯一。');recordIds.add(item.id);}
  const orderIds=new Set();if(next.orders.some(o=>!o||!['id','created','status','address','phone','device','reason','slot','master'].every(k=>typeof o[k]==='string'&&o[k].trim())||!Number.isFinite(Date.parse(o.created))||!/^1[3-9]\d{9}$/.test(o.phone)||!['待上门','服务中','待评价','售后','已取消'].includes(o.status)||orderIds.has(o.id)||(orderIds.add(o.id),false)))throw Error('订单格式不完整、id 重复或联系电话不正确。');
  if(!Array.isArray(next.masterThreads)||next.masterThreads.some(t=>!t||typeof t.masterId!=='string'||!Array.isArray(t.messages)||t.messages.some(m=>!m||!['user','master'].includes(m.role)||typeof m.text!=='string')))throw Error('师傅咨询记录格式不正确。');
  if(next.chat.some(c=>!c||!['user','assistant'].includes(c.role)||typeof c.text!=='string')||next.history.some(h=>!h||!['issue','tutorial','post'].includes(h.type)||typeof h.id!=='string'||!Number.isFinite(h.time)))throw Error('对话或浏览记录格式不完整。');
  if(next.version<2){
    next.devices=enrichDevices(next.devices);
    next.posts=enrichSeedPosts(next.posts);
    if(next.config.primary.toLowerCase()==='#187f74')next.config.primary=defaults.config.primary;
    if(next.config.ai.includes('小董'))next.config.ai=defaults.config.ai;
    next.profile.id=next.profile.id.match(/\d+/)?.[0]||defaults.profile.id;
  }
  next.version=2;
  return next;
}
function resetTransientState(){datasetEpoch++;chatBusy=false;state.index=0;state.category='全部';state.communityTab='发现';state.sameModelDevice=null;state.masterQuery='';state.selectedMaster=null;state.mapLive=false;state.position=null;state.pendingBooking=null;state.cameraImage=null;state.recognizing=false;state.booking={address:db.profile.address,phone:db.profile.phone,device:db.devices[0].id,reason:'',slot:db.masters[0].slots[0]};}
function exportData(){const blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`电小懂-原型数据-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('数据已导出，可在其他设备导入');}
function reset(){showModal('恢复初始演示',`<p>恢复后，将清除当前浏览器中的修改、帖子、收藏和演示订单。你可以先导出数据留存。</p><div class="button-row">${btn('export','先导出数据','secondary-btn')}${btn('confirm-reset','确认恢复','primary-btn')}</div>`);}
async function imageFile(file){if(!file?.type.startsWith('image/'))throw Error('请选择图片文件');if(file.size>20*1024*1024)throw Error('请选择小于20MB的图片');const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{const canvas=document.createElement('canvas'),ratio=Math.min(1,900/Math.max(img.width,img.height));canvas.width=img.width*ratio;canvas.height=img.height*ratio;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.75));};img.onerror=()=>reject(Error('这张图片暂时无法读取，请换一张 JPG 或 PNG'));img.src=data;});}
function refreshSocial(button,id){const isPost=!!db.posts.find(v=>v.id===id);if(isPost){const p=db.posts.find(v=>v.id===id);if(button.dataset.action==='like')button.innerHTML=I('heart')+(p.likes+(db.likes.includes(id)?1:0));else button.innerHTML=I('bookmark')+(db.favorites.includes(id)?'已收藏':'收藏');button.classList.toggle('active',button.dataset.action==='like'?db.likes.includes(id):db.favorites.includes(id));}else button.innerHTML=I('bookmark')+(db.favorites.includes(id)?'已收藏':'收藏');render(true);}
const actions={
'play-guide-video':playGuideVideo,
nav:b=>navigate(b.dataset.page),camera:showCamera,'next-device':()=>{state.index=(state.index+1)%db.devices.length;render(true);},'previous-device':()=>{state.index=(state.index+db.devices.length-1)%db.devices.length;render(true);},'select-device':b=>{state.index=+b.dataset.index;render(true);},mode:b=>{state.mode=b.dataset.mode;render(true);},'device-detail':b=>deviceDetail(b.dataset.id||current().id),issue:b=>showIssue(b.dataset.id),tutorial:b=>showTutorial(b.dataset.id),ai:b=>showAI(b.dataset.guideId),messages,care,'modal-back':backModal,resolved:()=>{toast('太好了！已记录这次排查');backModal();},'issue-service':b=>{state.booking.device=b.dataset.device;state.booking.reason=b.dataset.reason;navigate('service');},'issue-help':b=>publishPost(`求助：${b.dataset.reason}`,'',b.dataset.device),'community-tab':b=>{state.communityTab=b.dataset.value;state.category='全部';if(state.communityTab==='同款'&&!state.sameModelDevice)state.sameModelDevice=current().id;render();},category:b=>{state.category=b.dataset.value;render(true);},post:b=>showPost(b.dataset.id),publish:()=>publishPost(),'edit-post':b=>publishPost('',b.dataset.id),follow:b=>{const a=b.dataset.author;db.following.includes(a)?db.following=db.following.filter(v=>v!==a):db.following.push(a);save();b.textContent=db.following.includes(a)?'已关注':'+ 关注';render(true);},like:b=>{const id=b.dataset.id;db.likes.includes(id)?db.likes=db.likes.filter(v=>v!==id):db.likes.push(id);save();refreshSocial(b,id);},favorite:b=>{const id=b.dataset.id;db.favorites.includes(id)?db.favorites=db.favorites.filter(v=>v!==id):db.favorites.push(id);save();refreshSocial(b,id);},'focus-comment':()=>$('#comment-input')?.focus(),'community-search':()=>showModal('搜索社区',`<div class="search-box small-search">${I('search')}<input id="community-query" aria-label="搜索社区内容" placeholder="搜索经验、问题或分享者"></div><div id="community-results">${empty('发现生活里的好经验','输入关键词开始搜索。')}</div>`),'master-sort':b=>{state.masterSort=b.dataset.value;render(true);},master:b=>masterDetail(b.dataset.id),'book-master':b=>bookMaster(b.dataset.id),'select-slot':b=>{state.booking.slot=b.dataset.slot;$$('.slot-grid button').forEach(v=>v.classList.toggle('active',v===b));},'contact-master':b=>openMasterChat(b.dataset.id),'switch-master-role':b=>openMasterChat(b.dataset.id,b.dataset.role,true),'map-master':b=>{state.selectedMaster=b.dataset.id;$('#map-markers').innerHTML=mapMarkers();$('#map-selection').hidden=false;$('#map-selection').innerHTML=mapSelection();},'map-live':toggleMap,locate,'create-order':createOrder,orders:b=>showOrders(b.dataset.filter),'order-detail':b=>showOrder(b.dataset.id),'cancel-order':b=>showModal('取消演示预约',`<p>确认取消这次预约吗？取消后会保留订单记录。</p>${btn('confirm-cancel','确认取消','primary-btn',`data-id="${esc(b.dataset.id)}"`)}`),'confirm-cancel':b=>{db.orders.find(v=>v.id===b.dataset.id).status='已取消';save();closeAll();showOrder(b.dataset.id);render(true);toast('演示预约已取消');},'go-service':()=>navigate('service'),'camera-mode':b=>{stopCamera();state.cameraMode=b.dataset.value;refreshCamera();},'enable-camera':enableCamera,shutter,album:()=>$('#camera-file')?.click(),'manual-device':showRecognition,'chat-suggest':b=>sendChat(b.dataset.value),collection,'device-list':deviceList,'edit-device':b=>editDevice(b.dataset.id),'open-device':b=>{state.index=db.devices.findIndex(v=>v.id===b.dataset.id);navigate('home');},'delete-device':b=>showModal('移除电器',`<p>确认从“我的电器”移除这台设备？已创建的预约记录仍会保留。</p>${btn('confirm-delete-device','确认移除','danger-btn',`data-id="${esc(b.dataset.id)}"`)}`),'confirm-delete-device':b=>{if(db.devices.length<2)return;db.devices=db.devices.filter(d=>d.id!==b.dataset.id);state.index=0;state.booking.device=db.devices[0].id;save();closeAll();render(true);toast('已移除电器');},'edit-profile':editProfile,address,settings,help:()=>showModal('帮助与反馈',`<h3 class="detail-heading">很高兴，听到你的想法</h3><p class="detail-sub">这是电小懂的第一版交互原型。你可以体验完整流程，也可以直接修改示例内容。</p><form data-form="feedback"><label class="edit-field">你的建议<textarea name="text" placeholder="你希望新增或调整什么？" required></textarea></label><button class="primary-btn">保存我的建议</button></form><p class="helper-text">建议仅保存在当前浏览器，可随数据一起导出。</p>`),'my-posts':()=>{const posts=db.posts.filter(p=>p.own);showModal('我的帖子',posts.length?`<div class="masonry">${posts.map(postCard).join('')}</div>`:empty('你的生活经验，也值得被分享','记录一个小妙招，或向大家提个问题。','publish','发布第一篇帖子'));},editor,'editor-tab':b=>{state.editorTab=b.dataset.value;modalStack.at(-1).html=editorMarkup();paintModal();},export:exportData,import:()=>$('#import-file').click(),reset,'confirm-reset':()=>{db=defaultData();resetTransientState();save();navigate('home');toast('已恢复初始演示');},'search-keyword':b=>{$('#modal-search-input').value=b.dataset.value;$('#search-results').innerHTML=searchResults(b.dataset.value);}
};
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');
  if(button){
    actions[button.dataset.action]?.(button,event);
    return;
  }
  if(event.target.classList.contains('modal-overlay'))backModal();
});
document.addEventListener('submit',event=>{const form=event.target.closest('[data-form]');if(!form)return;event.preventDefault();const values=Object.fromEntries(new FormData(form));switch(form.dataset.form){case'global-search':search(values.query);break;case'search-modal':$('#search-results').innerHTML=searchResults(values.query);break;case'booking':confirmBooking(form);break;case'add-device':addDevice(form);break;case'chat':if(sendChat(values.text))form.elements.text.value='';break;case'comment':{const p=db.posts.find(v=>v.id===values.id);if(!values.text.trim())return;p.comments.push({author:db.profile.name,text:values.text.trim()});save();showPost(p.id,true);$('.sheet-body').scrollTop=$('.sheet-body').scrollHeight;toast('评论已添加');break;}case'publish':submitPost(values);break;case'master-chat':submitMasterChat(values,form);break;case'edit-device':{const d=db.devices.find(v=>v.id===values.id);for(const key of ['name','model','brand','room','purchased','warranty','health']){if(!values[key].trim()){toast('请补全电器档案');return;}}Object.assign(d,values);save();closeAll();render(true);deviceDetail(d.id);toast('电器档案已保存');break;}case'profile':{if(!values.name.trim())return;if(values.phone&&!/^1[3-9]\d{9}$/.test(values.phone)){toast('联系电话请填写 11 位手机号码，或留空');return;}const old=db.profile.name;Object.assign(db.profile,values);state.booking.phone=values.phone;db.posts.filter(p=>p.own&&p.author===old).forEach(p=>p.author=values.name);save();backModal();render(true);toast('资料已更新');break;}case'address':if(!values.address.trim()){toast('请填写上门地址');return;}if(values.phone&&!/^1[3-9]\d{9}$/.test(values.phone)){toast('联系电话请填写 11 位手机号码，或留空');return;}Object.assign(db.profile,values);state.booking.address=values.address;state.booking.phone=values.phone;save();backModal();render(true);toast('地址已保存');break;case'config':if(!values.name.trim()||!values.ai.trim())return;Object.assign(db.config,values);save();backModal();render(true);toast('原型设置已保存');break;case'json-editor':try{const key=editorKey(),value=JSON.parse(values.json);validArray(key,value);const next=validatedData({...db,[key]:value});db=next;datasetEpoch++;chatBusy=false;state.index=Math.min(state.index,db.devices.length-1);if(!db.devices.some(d=>d.id===state.booking.device))state.booking.device=db.devices[0].id;state.selectedMaster=db.masters.some(m=>m.id===state.selectedMaster)?state.selectedMaster:null;save();modalStack.at(-1).html=editorMarkup();paintModal();render(true);toast('内容已更新');}catch(error){$('#json-error').textContent='未保存：'+error.message;}break;case'feedback':db.feedback=db.feedback||[];db.feedback.push({text:values.text,time:Date.now()});save();backModal();toast('建议已保存，可随数据导出');break;}});
document.addEventListener('input',event=>{const e=event.target;if(e.id==='issue-search')$('#device-content').innerHTML=deviceContent(e.value);if(e.id==='master-search'){state.masterQuery=e.value;$('#master-list').innerHTML=masterList();}if(e.id==='modal-search-input')$('#search-results').innerHTML=searchResults(e.value);if(e.id==='community-query'){$('#community-results').innerHTML=db.posts.filter(p=>([p.title,p.author,p.body,p.appliance?.name,p.appliance?.model].join(' ')).includes(e.value)).map((p,i)=>btn('post',`${I('community')}<span><strong>${esc(p.title)}</strong><small>${esc(p.author)}</small></span>`,'search-result',`data-id="${esc(p.id)}"`)).join('')||empty('没有找到相关帖子','换个关键词试试。');}if(e.closest('[data-form="booking"]')&&e.name)state.booking[e.name]=e.value;});
document.addEventListener('change',async event=>{
  const e=event.target;
  if(e.dataset.setting){db.settings[e.dataset.setting]=e.checked;save();toast('设置已保存');}
  if(e.id==='same-model-device'){state.sameModelDevice=e.value;$('#post-grid').innerHTML=postGrid();}if(e.id==='recognition-type'){state.cameraType=e.value;const d=db.devices.find(d=>d.type===e.value)||window.SEED_CONTENT.devices.find(d=>d.type===e.value);if(d){$('#recognition-name').value=d.name;$('#recognition-brand').value=d.brand;$('#recognition-model').value=d.model;e.form.elements.room.value=d.room;}}
  if((e.id==='camera-file'||e.id==='post-photo')&&e.files[0]){const epoch=modalEpoch;try{const image=await imageFile(e.files[0]);if(modalEpoch!==epoch||!document.contains(e))return;if(e.id==='camera-file'){state.cameraImage=image;stopCamera();refreshCamera();toast('照片已选好，点击快门继续');}else{state.publishImage=image;$('#publish-preview').innerHTML=`<img class="upload-preview" src="${esc(state.publishImage)}" alt="帖子配图">`;}}catch(error){if(modalEpoch===epoch)toast(error.message||'图片读取失败，请换一张图片');}}
  if(e.id==='import-file'&&e.files[0]){try{if(e.files[0].size>20*1024*1024)throw Error('请选择小于 20MB 的数据文件');const next=validatedData(JSON.parse(await e.files[0].text()));db=next;resetTransientState();save();navigate('home');toast('原型数据已导入');}catch(error){toast('导入失败：'+error.message);}e.value='';}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modalStack.length)backModal();if(e.key==='Tab'&&modalStack.length){const focusables=$$('.sheet button:not([disabled]),.sheet input:not([hidden]),.sheet textarea,.sheet select').filter(el=>el.offsetParent!==null),first=focusables[0],last=focusables.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});
let touchStart=null;document.addEventListener('touchstart',e=>{if(e.target.closest('#device-carousel'))touchStart=e.touches[0].clientX;},{passive:true});document.addEventListener('touchend',e=>{if(touchStart===null)return;const delta=e.changedTouches[0].clientX-touchStart;touchStart=null;if(Math.abs(delta)>45){state.index=(state.index+(delta<0?1:db.devices.length-1))%db.devices.length;render(true);}},{passive:true});
window.addEventListener('beforeunload',stopCamera);
render();
})();

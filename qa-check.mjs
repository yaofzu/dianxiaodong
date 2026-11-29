// Offline logic integration checks. This is a deliberately minimal DOM stub,
// not a browser renderer or a substitute for visual/native-control checks.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const base=path.dirname(fileURLToPath(import.meta.url));
const read=name=>fs.readFileSync(path.join(base,name),'utf8');
const report=[];
const check=(name,fn)=>{fn();report.push(name);};

function harness(storage=new Map()){
  const nodes=new Map(),listeners=new Map(),timers=new Map();let timerId=0,document;
  class Element {
    constructor(selector=''){this.selector=selector;this._html='';this.textContent='';this.value='';this.scrollTop=0;this.scrollHeight=100;this.dataset={};this.style={setProperty(){}};this.classList={add(){},remove(){},toggle(){},contains(){return false;}};this.options=[];this.offsetParent={};}
    get innerHTML(){return this._html;}
    set innerHTML(value){this._html=String(value);if(this.selector==='#modal-root'){const body=this._html.match(/<div class="sheet-body">([\s\S]*)<\/div><\/section><\/div>$/);get('.sheet-body')._html=body?body[1]:'';}}
    querySelector(selector){return get(selector);}
    querySelectorAll(){return [];}
    cloneNode(){const copy=new Element();copy._html=this._html;return copy;}
    focus(){document.activeElement=this;}
    setAttribute(name,value){this[name]=String(value);}
    toggleAttribute(){}
    click(){}
    closest(selector){return selector==='[data-form]'&&this.dataset.form?this:null;}
  }
  const get=selector=>{if(!nodes.has(selector))nodes.set(selector,new Element(selector));return nodes.get(selector);};
  document={querySelector:get,querySelectorAll:()=>[],documentElement:new Element(),activeElement:null,title:'',addEventListener:(name,fn)=>listeners.set(name,fn),contains:()=>true,createElement:()=>new Element()};
  class FormDataStub {constructor(form){this.entries=Object.entries(form._data||{});}[Symbol.iterator](){return this.entries[Symbol.iterator]();}}
  const ctx={console,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},navigator:{},FormData:FormDataStub,Blob,URL,URLSearchParams,Date,setTimeout:(fn,ms)=>{const id=++timerId;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),setInterval:()=>++timerId,clearInterval(){}};
  ctx.window=ctx;ctx.addEventListener=()=>{};vm.createContext(ctx);
  for(const file of ['content.js','guides.js','guide-media.js','artwork.js'])vm.runInContext(read(file),ctx);
  const source=read('app.js'),closing=source.lastIndexOf('})();');assert(closing>0);
  const expose=`\nwindow.__qa={get db(){return db;},get stack(){return modalStack;},state,actions,render,navigate,homePage,communityPage,servicePage,profilePage,search,searchResults,showIssue,showTutorial,showPost,bookMaster,masterDetail,bookingFields,confirmBooking,createOrder,showOrders,showOrder,showCamera,showRecognition,addDevice,showAI,sendChat,editor,editorMarkup,validArray,validatedData,save,closeAll,backModal};\n`;
  vm.runInContext(source.slice(0,closing)+expose+source.slice(closing),ctx);
  const submit=(kind,data)=>{const form=new Element();form.dataset.form=kind;form._data=data;form.elements={text:{value:data.text||''}};listeners.get('submit')({target:form,preventDefault(){}});return form;};
  const form=data=>({_data:data});
  const runTimers=ms=>{for(const [id,t]of [...timers])if(t.ms===ms){timers.delete(id);t.fn();}};
  return {api:ctx.__qa,nodes,get,submit,form,runTimers,listeners,ctx,storage};
}

const h=harness(),q=h.api;
check('default render and four destinations',()=>{assert.match(h.get('#screen').innerHTML,/我的电器/);assert.match(h.get('#nav').innerHTML,/拍照识别/);assert.match(h.get('#float-layer').innerHTML,/xiaodong-avatar\.jpg/);for(const p of ['community','service','profile','home']){q.navigate(p);assert(h.get('#screen').innerHTML.length>1000);}assert.match(q.profilePage(),/懂懂号 102867/);});
check('search and device switching',()=>{assert.match(q.searchResults('BCD-218'),/海尔双门冰箱/);assert.match(q.searchResults('不制冷'),/fridge-cooling/);q.actions['next-device']();assert.equal(q.state.index,1);assert.match(h.get('#screen').innerHTML,/KFR-35GW/);q.actions['previous-device']();assert.equal(q.state.index,0);});
check('issue and tutorial modals',()=>{q.showIssue(q.db.devices[0].issues[0].id);assert.equal(q.stack.at(-1).title,'故障排查');assert.match(q.stack.at(-1).html,/step-check/);q.closeAll();q.showTutorial(q.db.devices[1].tutorials[0].id);assert.match(q.stack.at(-1).html,/滤网清洁/);q.closeAll();});
// Format-only synthetic input used inside the offline test harness, never a contact number.
const fixturePhone=String(13).padEnd(11,'0');
const booking={address:'示例城市向阳小区 1 号 2 幢 301（虚构）',phone:fixturePhone,device:'fridge-1',reason:'冰箱不制冷',slot:'今天 14:00–16:00',master:''};
check('quick booking, timer, create and cancel order',()=>{q.navigate('service');q.confirmBooking(h.form(booking));assert.equal(q.state.pendingBooking.master,'master-1');h.runTimers(1100);assert.equal(q.stack.at(-1).title,'确认预约信息');assert.match(q.stack.at(-1).html,/创建演示订单/);q.createOrder();assert.equal(q.db.orders.length,1);assert.equal(q.db.orders[0].status,'待上门');assert.equal(q.db.profile.phone,booking.phone);q.actions['confirm-cancel']({dataset:{id:q.db.orders[0].id}});assert.equal(q.db.orders[0].status,'已取消');assert.match(q.stack.at(-1).html,/预约已取消/);q.closeAll();});
check('direct booking retains chosen master and slot',()=>{q.masterDetail('master-2');q.actions['select-slot']({dataset:{slot:'明天 10:00–12:00'}});q.bookMaster('master-2');const markup=q.stack.at(-1).html;assert.equal((markup.match(/<form\b/g)||[]).length,1);assert.equal((markup.match(/<\/form>/g)||[]).length,1);assert.match(markup,/<input hidden name="master" value="master-2">/);assert.match(markup,/<option selected>明天 10:00–12:00<\/option>/);assert.equal(q.state.booking.device,'laundry-1');q.confirmBooking(h.form({...booking,device:'laundry-1',master:'master-2',slot:'明天 10:00–12:00'}));h.runTimers(1100);assert.equal(q.state.pendingBooking.master,'master-2');assert.equal(q.state.pendingBooking.slot,'明天 10:00–12:00');q.createOrder();assert.equal(q.db.orders[0].master,'master-2');assert.equal(q.db.orders[0].slot,'明天 10:00–12:00');q.closeAll();});
check('unsupported master and no matching slot do not create bookings',()=>{q.state.pendingBooking=null;q.confirmBooking(h.form({...booking,master:'master-2'}));assert.equal(q.state.pendingBooking,null);q.confirmBooking(h.form({...booking,slot:'今天 00:00–01:00'}));assert.equal(q.stack.at(-1).title,'当前时段暂无匹配');assert.equal(q.state.pendingBooking,null);q.closeAll();});
check('cancel matching ignores delayed timer',()=>{q.confirmBooking(h.form(booking));q.backModal();h.runTimers(1100);assert.equal(q.stack.length,0);assert.equal(q.db.orders.length,2);});
check('add device clones unique content IDs and persists',()=>{const previous=q.db.devices.length;q.addDevice(h.form({type:'ac',name:'书房空调',model:'TEST-AC',brand:'演示品牌',room:'书房'}));assert.equal(q.db.devices.length,previous+1);assert.equal(q.state.index,previous);assert.equal(q.state.mode,'issues');assert.equal(q.db.devices.at(-1).room,'书房');assert.match(q.db.devices.at(-1).issues[0].id,/device-\d+-issue-0/);q.validatedData(q.db);});
check('JSON editor saves refreshed markup and rejects invalid IDs',()=>{q.state.editorTab='电器内容';q.editor();const data=JSON.parse(JSON.stringify(q.db.devices));data[0].room='开放式厨房';h.submit('json-editor',{json:JSON.stringify(data)});assert.equal(q.db.devices[0].room,'开放式厨房');assert.match(q.stack.at(-1).html,/开放式厨房/);const bad=JSON.parse(JSON.stringify(data));bad[0].id=42;h.submit('json-editor',{json:JSON.stringify(bad)});assert.equal(q.db.devices[0].id,data[0].id);assert.match(h.get('#json-error').textContent,/未保存/);q.closeAll();});
check('phone validation preserves profile',()=>{const old=q.db.profile.phone;q.actions['edit-profile']();h.submit('profile',{name:'测试用户',bio:'',phone:'123'});assert.equal(q.db.profile.phone,old);q.closeAll();});
check('unavailable master contact is handled without a modal or exception',()=>{q.closeAll();const masters=q.db.masters;q.db.masters=masters.filter(m=>m.id!=='master-1');q.actions['contact-master']({dataset:{id:'master-1'}});assert.equal(q.stack.length,0);assert.match(h.get('#toast').textContent,/资料已更新/);q.db.masters=masters;});
check('direct booking stops when no owned appliance is compatible',()=>{q.closeAll();const devices=q.db.devices;q.db.devices=devices.filter(d=>d.type==='fridge');q.state.booking.device='fridge-1';q.bookMaster('master-2');assert.equal(q.stack.length,0);assert.equal(q.state.booking.device,'fridge-1');assert.match(h.get('#toast').textContent,/暂无这位师傅支持的类型/);q.db.devices=devices;});
check('problem recognition saves symptoms, shows the record and continues to service',()=>{q.closeAll();q.state.cameraMode='问题识别';const symptom='面板提示异常，运行时有异响';q.addDevice(h.form({type:'laundry',name:'带问题记录的洗衣机',model:'TEST-OBSERVED',brand:'演示品牌',room:'阳台',symptom}));const device=q.db.devices.at(-1);assert.equal(device.observedProblem,symptom);assert.equal(q.state.booking.device,device.id);assert.equal(q.state.booking.reason,symptom);assert.equal(q.stack.at(-1).title,'现象已记录');assert.match(q.stack.at(-1).html,/并非故障诊断/);assert.match(q.stack.at(-1).html,/查看排查内容/);assert.match(q.stack.at(-1).html,/data-action="issue-service"/);q.actions['open-device']({dataset:{id:device.id}});assert.equal(q.state.page,'home');assert.equal(q.state.mode,'issues');assert.equal(q.db.devices[q.state.index].id,device.id);q.actions['device-detail']({dataset:{id:device.id}});assert.match(q.stack.at(-1).html,/识别时记录的问题/);assert(q.stack.at(-1).html.includes(symptom));q.actions['issue-service']({dataset:{device:device.id,reason:symptom}});assert.equal(q.state.page,'service');assert.equal(q.state.booking.reason,symptom);assert.equal(q.state.booking.device,device.id);q.state.cameraMode='电器识别';q.validatedData(q.db);});
check('community publish/comment/like/favorite and chat',()=>{q.actions.publish();h.submit('publish',{id:'',title:'离线集成检查帖子',body:'今天整理了冰箱。',category:'经验',cover:'fridge'});const p=q.db.posts[0];assert.equal(p.own,true);q.showPost(p.id);h.submit('comment',{id:p.id,text:'测试评论'});assert.equal(p.comments.length,1);const socialButton={dataset:{id:p.id,action:'like'},classList:{toggle(){}}};q.actions.like(socialButton);assert(q.db.likes.includes(p.id));socialButton.dataset.action='favorite';q.actions.favorite(socialButton);assert(q.db.favorites.includes(p.id));q.closeAll();q.showAI();assert.equal(q.sendChat('冰箱不制冷怎么办'),true);h.runTimers(650);assert.equal(q.db.chat.length,2);assert.equal(q.db.chat[1].role,'assistant');q.closeAll();});
check('reload validates and restores saved state including observed problem',()=>{q.save();const reloaded=harness(h.storage);assert.equal(reloaded.api.db.devices.length,q.db.devices.length);assert.equal(reloaded.api.db.orders.length,2);assert.equal(reloaded.api.db.posts[0].title,'离线集成检查帖子');assert.equal(reloaded.api.db.devices[0].room,'开放式厨房');assert.equal(reloaded.api.db.devices.at(-1).observedProblem,'面板提示异常，运行时有异响');});

check('every built-in guide renders credited real photos and a playable video entry',()=>{
  const {api,ctx,get}=harness();
  const {guides,photos,videos}=ctx.GUIDE_MEDIA;
  const all=api.db.devices.flatMap(device=>[
    ...device.issues.map(item=>[item,api.showIssue]),
    ...device.tutorials.map(item=>[item,api.showTutorial])
  ]);
  assert.equal(all.length,21);
  for(const [item,open] of all){
    const media=guides[item.guideKey];
    const video=videos[media.video];
    open(item.id);
    const html=api.stack.at(-1).html;
    assert.match(html,/实拍视频/);
    assert(html.includes(video.url));
    const figures=Object.entries(media.photos);
    assert(figures.length>0);
    for(const [step,name] of figures){
      assert(Number(step)>=1&&Number(step)<=item.steps.length);
      assert(html.includes(photos[name].url));
      assert(html.includes(`src="media/photos/${name}.webp"`));
      assert.equal(fs.readFileSync(path.join(base,'media','photos',name+'.webp')).subarray(8,12).toString(),'WEBP');
    }
    if(video.file){
      const clip=fs.readFileSync(path.join(base,'media','footage',video.file+'.mp4'));
      assert.equal(clip.subarray(4,8).toString(),'ftyp');
      assert(clip.includes(Buffer.from('avc1')));
      assert(html.includes(`src="media/footage/${video.file}.mp4"`));
      assert(fs.existsSync(path.join(base,'media','footage',video.file+'.webp')));
    }else{
      assert.doesNotMatch(html,/<iframe\b/);
      assert.match(html,/data-action="play-guide-video"/);
      const player=get('.guide-player');
      api.actions['play-guide-video']({dataset:{video:media.video},closest:()=>player});
      assert.match(player.innerHTML,/https:\/\/player\.bilibili\.com\/player\.html/);
      assert(player.innerHTML.includes(`bvid=${video.bvid}&amp;cid=${video.cid}`));
    }
    api.closeAll();
  }
  assert.match(api.homePage(),/制冷与温控/);
  assert.match(api.homePage(),/门体与密封/);
  assert.doesNotMatch(api.homePage(),/4 步排查/);
  api.showTutorial('fridge-temp');
  const tutorial=api.stack.at(-1).html;
  assert.match(tutorial,/面板示范/);
  assert.match(tutorial,/4℃、冷冻 -18℃/);
  assert.doesNotMatch(tutorial,/说明书/);
});

check('same-model feed and posts with associated appliances',()=>{
  const fresh=harness(), {api}=fresh;
  api.navigate('community');
  api.actions['community-tab']({dataset:{value:'同款'}});
  assert.match(api.communityPage(),/BCD-218STPS/);
  assert.doesNotMatch(api.communityPage(),/第一次自己洗空调/);
  api.state.sameModelDevice='ac-1';
  assert.match(api.communityPage(),/第一次自己洗空调/);
  api.actions.publish();
  assert.match(api.stack.at(-1).html,/name="applianceId"/);
  const device=api.db.devices.find(d=>d.id==='ac-1');
  fresh.submit('publish',{title:'同款交流验证',body:'关于同款空调的使用经验',id:'',category:'经验',cover:'ac',applianceId:device.id});
  assert.equal(api.db.posts[0].appliance.model,device.model);
  assert.equal(api.state.communityTab,'同款');
  assert.match(api.communityPage(),/同款交流验证/);
  api.showPost(api.db.posts[0].id);
  assert.match(api.stack.at(-1).html,/detail-appliance/);
});

check('two-way service chat receives demo and manually entered replies',()=>{
  const fresh=harness(), {api}=fresh;
  const id='master-1';
  api.actions['contact-master']({dataset:{id}});
  assert.match(api.stack.at(-1).html,/演示会话/);
  fresh.submit('master-chat',{masterId:id,role:'user',text:'检测多少钱？'});
  fresh.runTimers(850);
  assert.equal(api.db.masterThreads[0].messages[0].role,'user');
  assert.match(api.db.masterThreads[0].messages[1].text,/60 元/);
  api.actions['switch-master-role']({dataset:{id,role:'master'}});
  fresh.submit('master-chat',{masterId:id,role:'master',text:'请发一下冰箱型号。'});
  api.actions['switch-master-role']({dataset:{id,role:'user'}});
  assert.match(fresh.get('#master-chat-messages').innerHTML,/请发一下冰箱型号/);
  assert.equal(harness(fresh.storage).api.db.masterThreads[0].messages.length,3);
});

check('previous browser data upgrades without overwriting user edits',()=>{
  const fresh=harness(), {api,ctx}=fresh;
  const legacy={...api.db,version:1,devices:JSON.parse(JSON.stringify(ctx.SEED_CONTENT.devices)),posts:JSON.parse(JSON.stringify(ctx.SEED_CONTENT.posts))};
  legacy.config={...legacy.config,primary:'#187f74',ai:'AI 小董'};
  legacy.profile={...legacy.profile,id:'DXD 775501'};
  legacy.devices[0].tutorials[0].steps=['用户保留的自定义步骤'];
  const updated=api.validatedData(legacy);
  assert.equal(updated.version,2);
  assert.equal(updated.config.primary,'#1769dc');
  assert.equal(updated.config.ai,'小懂 AI');
  assert.equal(updated.profile.id,'775501');
  assert.equal(updated.devices[0].tutorials[0].steps[0],'用户保留的自定义步骤');
  assert.match(updated.devices[0].tutorials[2].steps[1],/4℃/);
  assert.equal(updated.posts[0].appliance.model,'BCD-218STPS');
});

console.log(JSON.stringify({status:'passed',checks:report.length,report},null,2));

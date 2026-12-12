
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)]
const main=$('main'),modal=$('dialog'),root=document.documentElement
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const names={search:'<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/>',moon:'<path d="M20.7 14.6a9 9 0 0 1-11.3-11.3 9 9 0 1 0 11.3 11.3Z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',bookmark:'<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',next:'<path d="m9 6 6 6-6 6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',toc:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',pen:'<path d="m3 21 10-10M5 19l2-10 14-6-6 14-10 2Zm7-12 5 5"/><circle cx="11" cy="13" r="1.2"/>',out:'<path d="M5 19 19 5M7 5h12v12"/>',back:'<path d="M21 12H4m6 6-6-6 6-6"/>'}
const icon=k=>`<svg aria-hidden="true" class="i ${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${names[k]}</svg>`
const logo=`<a class="logo" href="#home" aria-label="zempty 笔记首页"><svg viewBox="0 0 36 38" fill="currentColor" aria-hidden="true"><path d="M3 6 31 1l-2 7L13 25l15-3-1 6-26 5 2-7L19 9 2 12Z"/><path d="m8 35 23-4 2-13-3 2-1 9-19 4Z" opacity=".63"/></svg><b>zempty</b><span class="brand-extra">笔记</span></a>`
const navs={home:'首页',series:'专题',finance:'财商课',archive:'归档'}
const groups=['全部','算法','开发','工具','随笔']

const articles=posts.filter(p=>p.group!=='财商课')
const lessons=posts.filter(p=>p.group==='财商课')
const paths=[
 {name:'财商系统课',info:`已发布 ${lessons.length} 课 · 含练习`,href:'#finance',ids:[]},
 ...routes.map((r,i)=>({...r,href:`#series-${i+1}`,info:`${r.ids.length} 篇 · ${r.short}`}))
]
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('zempty-demo-'+key))??fallback}catch{return fallback}}
const put=(key,value)=>{try{localStorage.setItem('zempty-demo-'+key,JSON.stringify(value));return true}catch{return false}}
let dark=get('dark',matchMedia('(prefers-color-scheme: dark)').matches),size=get('size',1)
let route='',current=-1,currentHead=-1,headings=[],searchIndex,selection=-1
const url=i=>`#post-${i}`
const goTop=()=>window.scrollTo(0,0)
const tags=new Map(),byURL=new Map()
posts.forEach((p,i)=>{
 p.id=i
 byURL.set(p.url,p)
 if(p.group!=='财商课')p.tags2.forEach(t=>tags.set(t,[...(tags.get(t)||[]),i]))
})
const tagList=[...tags].sort((a,b)=>b[1].length-a[1].length)
const tagLink=t=>'#tags-'+tagList.findIndex(([tag])=>tag===t)
const original=p=>new URL(p.url,'https://blog.zempty.sg').href
// Only stable article URLs are persisted. Skip stale IDs from the first prototype.
const stored=get('saved-urls',[])
const saved=new Set((Array.isArray(stored)?stored:[]).filter(key=>byURL.has(key)))
let persistent=put('saved-urls',[...saved])
const viewed=new Set()
let sawFirstFrame=false
$$('[data-route]').forEach(a=>a.href='#'+a.dataset.route)
function header(){
 root.classList.toggle('dark-theme',dark)
 root.classList.toggle('light-theme',!dark)
 let active=/^(page|topic)-/.test(route)?'home':route.split('-')[0]
 $('.mast-in').innerHTML=logo+`<nav aria-label="主导航">${Object.entries(navs).map(([id,name])=>`<a href="#${id}"${active===id?' aria-current="page"':''}>${name}</a>`).join('')}</nav>
 <div class="actions">
 <button class="tool search-btn" data-do="search" aria-label="搜索文章与课程" aria-haspopup="dialog">${icon('search')}<span>搜索</span><kbd>${/Mac|iPhone/.test(navigator.platform)?'⌘ K':'Ctrl K'}</kbd></button>
 <a class="tool collection" href="#saved" aria-label="稍后读" title="稍后读"${active==='saved'?' aria-current="page"':''}>${icon('bookmark')}</a>
 <button class="tool" data-do="theme" aria-label="切换到${dark?'浅':'深'}色" title="切换主题">${icon(dark?'sun':'moon')}</button>
 <button class="tool menu" data-do="menu" aria-label="导航菜单" aria-haspopup="dialog">${icon('menu')}</button></div>`
}
function bookmark(i){
 return `<button class="tool save" data-save="${i}" aria-pressed="${saved.has(posts[i].url)}" title="${saved.has(posts[i].url)?'移出稍后读':'稍后读'}" aria-label="稍后读 · ${esc(posts[i].label)}">${icon('bookmark')}</button>`
}
function meta(p){
 return `<a class="topic" href="#topic-${groups.indexOf(p.group)}">${esc(p.group)}</a><time datetime="${p.date}">${p.date.replaceAll('-','.')}</time><span>${p.minutes} 分钟</span>`
}
function item(p){
 return `<article class="item"><div class="meta">${meta(p)}</div><h3><a href="${url(p.id)}">${esc(p.label)}</a></h3><p class="snippet">${esc(p.intro)}</p>${bookmark(p.id)}</article>`
}
function books(){
 return paths.map((p,i)=>`<a class="bookline" href="${p.href}">${book(i)}<span><strong>${p.name}</strong><small>${p.info}</small></span>${icon('next')}</a>`).join('')
}
const tagButtons=list=>`<div class="tagbox">${list.map(([tag,ids])=>`<button data-tag="${esc(tag)}">${esc(tag)} <small>${ids.length}</small></button>`).join('')}</div>`
function topics(active){
 return `<div class="tabs" role="group" aria-label="文章主题">${groups.map((g,i)=>`<a href="${i?'#topic-'+i:'#home'}" ${i===active?'aria-current="page"':''}>${g}</a>`).join('')}</div>`
}
function listing(page){
 const pages=Math.ceil(articles.length/perPage)
 const pager=`<div class="pager" aria-label="文章分页" role="group">
 ${page>1?`<a class="link" href="${page===2?'#home':'#page-'+(page-1)}">${icon('back')} 上一页</a>`:'<span></span>'}
 <span class="meta">第 ${page} / ${pages} 页</span>
 ${page<pages?`<a class="link" href="#page-${page+1}">下一页 ${icon('arrow')}</a>`:'<span></span>'}</div>`
 return articles.slice(page===1?1:(page-1)*perPage,page*perPage).map(item).join('')+(pages>1?pager:'')
}
function home(page=1){
 if(!Number.isInteger(page)||page<1||page>Math.ceil(articles.length/perPage))page=1
 const first=articles[0],cover=first.url==='/iphone/'?panorama:''
 const feature=`<section class="cover${cover?'':' plain'}"><div class="scene">${cover}</div>
 <div class="lead"><div class="kicker">${icon('pen')}最新文章<time datetime="${first.date}">${first.date.replaceAll('-','.')}<span class="short-duration"> · ${first.minutes} 分钟</span></time></div>
 <h1><a href="${url(first.id)}">${esc(first.label)}</a></h1><p>${esc(first.intro)}</p>
 <div class="cover-link"><a class="action" href="${url(first.id)}">阅读全文 ${icon('arrow')}</a><span class="duration">约 ${first.minutes} 分钟</span></div></div></section>`
 main.innerHTML=`${page===1?feature:'<h1 class="page-title">全部文章 · 第 '+page+' 页</h1>'}
 <div class="columns"><section><div class="bar"><h2>${page===1?'近期文章':'往期文章'}</h2><a class="link mobile-series" href="#series">专题导读 ${icon('arrow')}</a>${topics(0)}</div>
 <div id="articles">${listing(page)}</div></section>
 <aside class="rail"><div class="rail-title"><h2>专题导读</h2><a class="link" aria-label="全部专题" href="#series">全部 ${icon('arrow')}</a></div>${books()}
 <div class="rail-title"><h2>常用标签</h2><a class="link" aria-label="全部标签" href="#tags">全部 ${icon('arrow')}</a></div>${tagButtons(tagList.slice(0,7))}</aside></div>`
}
function savedPage(){
 const body=saved.size?`<button class="link" data-do="clear">清空稍后读</button>`+
  [...saved].reverse().map(key=>item(byURL.get(key))).join(''):'<a class="link" href="#home">浏览文章 →</a>'
 const note=persistent?'保存在当前浏览器中。':'当前浏览器无法保存，刷新后将清空。'
 sub('稍后读',saved.size?note:'点击标题旁的书签，即可把文章留到稍后再读。',body)
}
function topic(k){
 const name=groups[k]
 if(!k||!name)return home()
 const matches=articles.filter(p=>p.group===name)
 sub(name,`${matches.length} 篇文章`,topics(k)+matches.map(item).join(''))
}
function sub(title,info,body){
 main.innerHTML=`<section class="sub"><h1>${esc(title)}</h1>${info?`<p>${esc(info)}</p>`:''}${body}</section>`
}
function series(k){
 if(!k||!paths[k])return sub('专题导读','按照学习顺序，读完一组相关的文章。',books())
 const s=paths[k]
 sub(s.name,s.intro,`<a class="link" href="#series">${icon('back')} 全部专题</a>`+s.ids.map((i,j)=>`<a class="compact" href="${url(i)}"><span class="num">${String(j+1).padStart(2,'0')}</span><span>${esc(posts[i].label)}</span></a>`).join(''))
}

function course(){
 const l=lessons[0]
 const unit=m=>{
  const live=lessons.filter(p=>p.module===m.num)
  return `<p>${esc(m.title)}</p><div class="meta">${esc(m.span)} · ${live.length?'已更新 '+live.length+' 课':'待更新'}</div>`+
   live.map(p=>`<a class="compact" href="${esc(original(p))}"><span class="num">${esc(p.key)}</span><span>${esc(p.label)} ↗</span></a>`).join('')
 }
 sub('财商系统课',`已发布 ${lessons.length} 课。全系列规划 ${finance.length} 阶段，共 104 课。`,`<div class="course"><div class="kicker">${esc(l.key)}　财务体检</div><h2>${esc(l.label)}</h2><p class="note">${esc(l.intro)}</p>
 <p class="note">阅读 ${l.minutes} 分钟　·　练习 ${l.practice} 分钟</p>
 <a href="${esc(original(l))}" class="action">阅读第一课 ${icon('out')}</a>
 ${l.widget==='gap'?`<a class="link" href="${esc(original(l))}#sheet">直接试算 ${icon('out')}</a>`:''}</div>
 <h2>课程目录</h2>${finance.map((s,i)=>`<details ${i===0?'open':''}><summary>${esc(s.title)}</summary>${s.modules.map(unit).join('')}</details>`).join('')}
 <p class="note">课程仅供学习。课程正文和练习在原站打开。</p>`)
}
function archive(year){
 const a=articles,years=[...new Set(a.map(p=>p.date.slice(0,4)))]
 sub('文章归档',`按发布时间浏览 ${a.length} 篇笔记。`,`<div class="options">${['全部',...years].map(y=>`<a href="#archive${y==='全部'?'':'-'+y}" ${y===(year||'全部')?'aria-current="true"':''}>${y}</a>`).join('')}</div>`+
 years.filter(y=>!year||y===year).map(y=>`<h2>${y}</h2>`+a.filter(p=>p.date.startsWith(y)).map(p=>`<a class="compact" href="${url(p.id)}"><time>${p.date.slice(5)}</time><span>${esc(p.label)}</span></a>`).join('')).join(''))
}
function tagView(t){
 if(!tags.has(t))return sub('全部标签','合并同义标签后，按文章数排列。',tagButtons(tagList))
 sub(t,`${tags.get(t).length} 篇笔记`,`<a class="link" href="#tags">${icon('back')} 全部标签</a>`+tags.get(t).map(i=>item(posts[i])).join(''))
}

function fontSize(){
 const entry=$('.entry')
 if(!entry)return
 entry.style.fontSize=['1rem','var(--text-prose)','1.25rem'][size]
 if($('.sample',modal))$('.sample',modal).style.fontSize=entry.style.fontSize
 $$('[data-size]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.size)===size))
}
function outline(){
 return headings.map((h,j)=>`<a href="${url(current)}~${j}" data-jump="${j}" ${h.tagName==='H3'?'class="minor"':''}>${esc(h.textContent.trim())}</a>`).join('')
}
function reading(i,anchor){
 current=i
 const p=posts[i],s=paths.find(t=>t.ids.includes(i)),idx=s?s.ids.indexOf(i):-1,next=s?s.ids[idx+1]:undefined

 viewed.add(i)
 const alt=articles.filter(x=>!s&&x.group===p.group&&!viewed.has(x.id))
  .map(x=>({post:x,score:x.tags2.filter(t=>p.tags2.includes(t)).length}))
  .filter(x=>x.score>0).sort((a,b)=>b.score-a.score)[0]?.post
 const to=next??alt?.id
 const nextAction=to!=null?`<div class="meta">${s?'专题下一篇':'延伸阅读'}</div><a href="${url(to)}"><h2>${esc(posts[to].label)} →</h2></a>`:
  s?`<a class="link" href="${s.href}">已到专题末篇，返回${esc(s.name)} ${icon('arrow')}</a>`:''
 const prev=idx>0?`<a class="link" href="${url(s.ids[idx-1])}">${icon('back')} 专题上一篇</a>`:''
 main.innerHTML=`<div class="reading"><article>
 <div class="trail">${s?`<a href="${s.href}">${icon('back')} ${esc(s.name)} · 第 ${idx+1} / ${s.ids.length} 篇</a>`:`<a href="#home">${icon('back')} 首页</a>`}<a class="link" href="${esc(original(p))}">原文与评论 ${icon('out')}</a></div>
 <h1>${esc(p.title)}</h1>
 <div class="byline meta">${meta(p)}${bookmark(i)}</div>
 <div class="read-controls"><button class="tool outline-btn" data-do="outline">${icon('toc')}目录</button><span class="now"></span><button data-do="font" class="tool" aria-label="设置字号">Aa</button></div>
 <div class="entry">${content[i]}</div>
 <div class="after">${nextAction}${prev}
 <div class="read-tags" aria-label="文章标签">${p.tags2.map(t=>`<a href="${tagLink(t)}">${esc(t)}</a>`).join('')}</div>
 <div class="options"><a href="#home">回到首页</a><button data-do="share">复制原文链接</button><a href="${esc(original(p))}">原文与评论 ↗</a></div></div></article>
 <aside class="outline"><div class="row"><strong>本文目录</strong><button class="tool" data-do="font" aria-label="设置字号">Aa</button></div><div class="outline-list"></div></aside></div>`
 const entry=$('.entry')
 $$('a[href]',entry).forEach(a=>{
  const resolved=new URL(a.href)
  const target=byURL.get(resolved.pathname)
  if(resolved.origin==='https://blog.zempty.sg'&&target&&!resolved.hash)a.href=url(target.id)
 })
 headings=$$('h2,h3',entry)
 headings.forEach((h,j)=>{h.tabIndex=-1;if(!h.id)h.id='chapter-'+j})
 $('.outline-list').innerHTML=outline()
 if(!headings.length){$('.outline-btn').hidden=true;$('.outline strong').textContent='阅读设置'}
 $$('pre',entry).forEach(pre=>{
  const box=document.createElement('div')
  box.className='snippetbox'
  const label=pre.closest('[class*="language-"]')?.className.match(/language-([^ ]+)/)?.[1]||'code'
  pre.before(box)
  box.innerHTML=`<div class="snippetbar"><span>${esc(label==='plaintext'?'text':label)}</span><button data-do="wrap" aria-pressed="false">换行</button><button data-do="copy">复制</button></div>`
  box.append(pre)
  pre.tabIndex=0
 })
 $$('table',entry).forEach(x=>{const wrapper=document.createElement('div');wrapper.className='table-scroll';wrapper.tabIndex=0;wrapper.setAttribute('role','region');wrapper.setAttribute('aria-label','表格，可左右滚动');x.before(wrapper);wrapper.append(x)})
 fontSize()
 if(anchor!==undefined)jumpTo(+anchor)
}
function jumpTo(j){
 const h=headings[j]
 if(!h)return
 if(modal.open)modal.close()
 h.focus({preventScroll:true})
 h.scrollIntoView({block:'start'})
 currentHead=-1
 update()
}
function update(){
 if(current<0)return
 const rect=$('.entry').getBoundingClientRect()
 const fraction=rect.height<=innerHeight-150?1:Math.max(0,Math.min(1,(144-rect.top)/(rect.height-innerHeight+172)))
 $('#progress').style.transform=`scaleX(${fraction})`
 let j=0
 for(let k=0;k<headings.length;k++){
  if(headings[k].getBoundingClientRect().top>162)break
  j=k
 }
 if(!headings.length||currentHead===j)return
 currentHead=j
 let parent=j
 while(parent>0&&headings[parent].tagName==='H3')parent--
 let list=$('.outline-list')
 $$('[data-jump]',list).forEach((link,k)=>{
  if(k===j)link.setAttribute('aria-current','location')
  else link.removeAttribute('aria-current')
  let last=k
  while(last>0&&headings[last].tagName==='H3')last--
  link.hidden=headings[k].tagName==='H3'&&last!==parent
 })
 let el=$('[aria-current]',list)
 if(el){
  let item=el.getBoundingClientRect(),bounds=list.getBoundingClientRect()
  if(item.bottom>bounds.bottom||item.top<bounds.top)list.scrollTop+=item.top-bounds.top-64
 }
 $('.now').textContent=headings[j].textContent
}

function showModal(){
 root.classList.add('modal-open')
 modal.showModal()
 modal.scrollTop=0
}
modal.addEventListener('close',()=>{
 if(!modal.open)root.classList.remove('modal-open')
})
async function copyArticle(button){
 const link=original(posts[current])
 try{
  await navigator.clipboard.writeText(link)
  button.textContent='链接已复制'
  $('#status').textContent='原文链接已复制'
  setTimeout(()=>button.textContent='复制原文链接',1800)
 }catch{
  dialog('复制原文链接',`<input class="copy-fallback" readonly aria-label="原文地址" value="${esc(link)}">`)
  $('.copy-fallback',modal).select()
 }
}
function dialog(title,body){
 modal.innerHTML=`<div class="row cap"><h2>${title}</h2><button class="tool" aria-label="关闭" data-do="close">${icon('close')}</button></div>`+body
 modal.setAttribute('aria-label',title);showModal();modal.scrollTop=0
}
function openSearch(){
 modal.setAttribute('aria-label','搜索文章与课程')
 modal.innerHTML=`<div class="row cap">${icon('search')}<input type="search" aria-label="搜索文章与课程" aria-controls="results" aria-expanded="true" aria-autocomplete="list" role="combobox" autocomplete="off" maxlength="90" placeholder="搜文章、题号或章节…" autofocus><button class="tool" aria-label="关闭" data-do="close">${icon('close')}</button></div><div class="meta" role="status"></div><div id="results" role="listbox" aria-label="搜索结果"></div>`
 showModal()
 let input=$('input',modal)
 input.focus()
 input.oninput=e=>{if(!e.isComposing)results()}
 input.oncompositionend=results
 input.onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='Escape'){e.preventDefault();modal.close();return}
  let opts=$$('.result',modal)
  if(!opts.length)return
  if(e.key==='Enter'){e.preventDefault();opts[Math.max(0,selection)].click()}
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  selection=(selection+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length
  opts.forEach((a,k)=>a.setAttribute('aria-selected',k===selection))
  input.setAttribute('aria-activedescendant',opts[selection].id)
  opts[selection].scrollIntoView({block:'nearest'})
 }
 results()
}
function norm(text){return text.toLowerCase().replace(/\s/g,'')}
function index(){
 return posts.map(p=>{
  const div=document.createElement('template')
  div.innerHTML=content[p.id]||''
  let sections=[{title:'',body:''}]
  for(const el of div.content.children){
   if(el.matches('h2,h3'))sections.push({title:el.textContent.trim(),body:''})
   sections[sections.length-1].body+=norm(el.textContent)
  }
  const synonyms=Object.keys(aliases).filter(t=>p.tags2.includes(aliases[t]))
  return {p,title:norm(p.label+' | '+p.title),tags:[...p.tags,...p.tags2,...synonyms,p.group].map(norm).join('|'),intro:norm(p.intro),sections}
 })
}

function results(){
 const q=$('input',modal),v=q.value.normalize('NFKC').trim()
 const digits=v.match(/^(?:第\s*|(?:leetcode|lc)\s*#?\s*|#\s*)?(\d+)\s*题?$/i)?.[1]
 const canonical=Object.keys(aliases).find(t=>norm(t)===norm(v))
 const terms=(digits||(canonical&&aliases[canonical])||v).toLowerCase().split(/\s+/).filter(Boolean)
 let matches=[]
 if(v){
  searchIndex??=index()
  for(let doc of searchIndex){
   let {p,title,tags,intro,sections}=doc,score=0,at=-1,found=true
   for(let term of terms){
    if(title.includes(term)){
     const number=title.match(/leetcode[.#·:-]?(\d+)/)?.[1]
     score+=number===term?24:12;continue
    }
    if(tags.includes(term)){score+=6;continue}
    let h=sections.findIndex(s=>norm(s.title).includes(term))
    if(h>=0){at=h;score+=5;continue}
    if(intro.includes(term)){score+=3;continue}
    h=sections.findIndex(s=>s.body.includes(term))
    if(h<0){found=false;break}
    at=h;score+=1
   }
   if(found)matches.push({p,score,at,hit:sections[at]?.title})
  }
  matches.sort((a,b)=>b.score-a.score||b.p.date.localeCompare(a.p.date))
  for(const s of paths.slice(1)){
   if(terms.every(t=>norm(s.name).includes(t)))matches.unshift({series:s})
  }
 }else matches=[lessons[0],...articles.slice(0,2),...paths.slice(1).map(s=>posts[s.ids[0]])].map(p=>({p}))
 const paint=text=>{
  let start=terms.length?text.toLowerCase().indexOf(terms[0]):-1
  if(start<0)return esc(text)
  let end=start+terms[0].length
  return esc(text.slice(0,start))+'<mark>'+esc(text.slice(start,end))+'</mark>'+esc(text.slice(end))
 }
 $('.meta',modal).textContent=v?(matches.length?`找到 ${matches.length} 条结果`:'没有匹配的内容。试试「二分」「夜景」或「L001」。'):'推荐阅读'
 $('#results').innerHTML=matches.map(({p,at,hit,series},k)=>{
  const lesson=p?.group==='财商课'
  const href=series?series.href:lesson?original(p):url(p.id)+(at>0?'~'+(at-1):'')
  const title=series?series.name:lesson?`${p.key} · ${p.label}`:p.label
  const note=series?'专题 · '+series.info:p.group+' · '+(hit||p.date)
  return `<a class="result" id="res-${k}" role="option" tabindex="-1" aria-selected="${k===0}" href="${esc(href)}"><span><strong>${paint(title)}</strong><small>${paint(note)}</small></span>${icon(lesson?'out':'next')}</a>`
 }).join('')
 selection=matches.length?0:-1
 q.setAttribute('aria-expanded',String(selection===0))
 $('#results').hidden=selection<0
 if(selection===0)q.setAttribute('aria-activedescendant','res-0')
 else q.removeAttribute('aria-activedescendant')
 modal.scrollTop=0
}
const scrollPos=new Map()
let busy=false,hash=''
function render(){
 if(modal.open)modal.close()
 const [raw,anchor]=location.hash.slice(1).split('~'),[page,n]=raw.split('-')
 route=raw||'home'
 if(hash&&hash!==location.hash)scrollPos.set(hash,scrollY)
 hash=location.hash||'#home'
 current=-1;currentHead=-1;headings=[];$('#progress').style.transform='scaleX(0)'
 header()
 if(sawFirstFrame)main.focus({preventScroll:true})
 sawFirstFrame=true
 if(page==='series')series(+n)
 else if(page==='finance'||(page==='post'&&posts[+n]?.group==='财商课'))course()
 else if(page==='archive')archive(n)
 else if(page==='tags')tagView(tagList[Number(n)]?.[0])
 else if(page==='saved')savedPage()
 else if(page==='topic')topic(+n)
 else if(page==='page')home(+n)
 else if(page==='post'&&posts[+n]&&content[+n])reading(+n,anchor)
 else home()
 if(current<0||anchor===undefined)window.scrollTo(0,scrollPos.get(hash)||0)
 document.title=route==='home'?'zempty 笔记 · 思考与行动，让未来更清晰':$('h1',main).textContent+' · zempty 笔记'
 update()
}
main.addEventListener('error',e=>{
 const el=e.target
 if(el.tagName!=='IMG')return
 const message=document.createElement('small')
 message.className='note'
 message.textContent=el.alt?'图片未能加载 · '+el.alt:'图片未能加载，请查看原文。'
 el.replaceWith(message)
},true)
function refresh(){
 if(!busy&&current>=0){busy=true;requestAnimationFrame(()=>{busy=false;update()})}
}
async function copy(b){
 const pre=$('pre',b.closest('.snippetbox'))
 try{await navigator.clipboard.writeText(pre.textContent);b.textContent='已复制'}
 catch{
  const r=document.createRange()
  r.selectNodeContents(pre)
  const s=window.getSelection();s.removeAllRanges();s.addRange(r)
  try{b.textContent=document.execCommand('copy')?'已复制':'已选中，请复制'}catch{b.textContent='已选中，请复制'}
 }
 $('#status').textContent=b.textContent
 setTimeout(()=>b.textContent='复制',1800)
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(a&&a.hash&&a.getAttribute('href')?.startsWith('#')&&!e.metaKey&&!e.ctrlKey){
  if(modal.open)modal.close()
  if(a.hash==='#content'){e.preventDefault();main.focus();goTop();return}
  if(a.hash===location.hash||(!location.hash&&a.hash==='#home')){
   e.preventDefault()
   if(a.hasAttribute('data-jump'))jumpTo(+a.dataset.jump)
   else if(a.hash.includes('~'))jumpTo(+a.hash.split('~')[1])
   else goTop()
   return
  }
  if(a.closest('.mast,.foot-links,dialog,.pager,.tabs')||a.hash.startsWith('#post-'))scrollPos.delete(a.hash)
  return
 }
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.tag!=null)location.hash='tags-'+tagList.findIndex(t=>t[0]===d.tag)

 if(d.save!=null){
  const key=posts[Number(d.save)].url
  if(saved.has(key))saved.delete(key);else saved.add(key)
  persistent=put('saved-urls',[...saved])
  b.setAttribute('aria-pressed',saved.has(key))
  b.title=saved.has(key)?'移出稍后读':'稍后读'
  $('#status').textContent=(saved.has(key)?'已加入稍后读':'已移出稍后读')+(persistent?'':'，仅本次有效')
  if(route==='saved'){scrollPos.set(hash,scrollY);render()}
 }
 if(d.size!=null){size=+d.size;put('size',size);fontSize();refresh()}
 switch(d.do){
  case 'search':openSearch();break
  case 'share':copyArticle(b);break
  case 'clear':
   dialog('清空稍后读？','<p class="note">只移除本机保存的书签。</p><div class="options"><button data-do="close">取消</button><button data-do="clear-confirm">确认清空</button></div>')
   break
  case 'clear-confirm':
   saved.clear()
   persistent=put('saved-urls',[])
   render()
   $('#status').textContent='已清空稍后读'
   break
  case 'close':modal.close();break
  case 'menu':dialog('导航',Object.entries({...navs,saved:'稍后读',tags:'全部标签'}).map(([id,label])=>`<a class="result" href="#${id}">${label} ${icon('next')}</a>`).join(''));break
  case 'theme':dark=!dark;put('dark',dark);header();$('[data-do="theme"]').focus({preventScroll:true});break
  case 'font':dialog('正文字号',`<div class="options">${['小','标准','大'].map((label,i)=>`<button data-size="${i}" aria-pressed="${i===size}">${label}</button>`).join('')}</div><p class="note sample">思考与行动，让未来更清晰。</p>`);fontSize();break
  case 'outline':{
   dialog('本文目录','<div class="outline-pop"></div>')
   let container=$('.outline-pop',modal),items=document.createElement('template')
   items.innerHTML=outline()
   let section
   Array.from(items.content.children).forEach(link=>{
    if(link.classList.contains('minor')&&section){
     section.append(link)
     if(Number(link.dataset.jump)===currentHead)section.open=true
    }else {
     let j=Number(link.dataset.jump)
     if(headings[j+1]?.tagName==='H3'){
      section=document.createElement('details')
      section.open=j===currentHead
      const summary=document.createElement('summary')
      summary.textContent=headings[j].textContent
      section.append(summary)
      link.textContent='从本章开头读'
      section.append(link)
      container.append(section)
     }else{section=null;container.append(link)}
    }
   })
   let target=$(`[data-jump="${currentHead}"]`,modal)
   if(target){target.setAttribute('aria-current','location')
    if(target.getBoundingClientRect().bottom>modal.getBoundingClientRect().bottom)target.scrollIntoView({block:'center'})}
   break
  }
  case 'copy':copy(b);break
  case 'wrap':{
   let wrapped=b.closest('.snippetbox').classList.toggle('soft')
   b.setAttribute('aria-pressed',wrapped);b.textContent=wrapped?'不换行':'换行';refresh();break
  }
 }
})
modal.addEventListener('click',e=>{
 const r=modal.getBoundingClientRect()
 if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
})
document.addEventListener('keydown',e=>{
 if(e.isComposing||modal.open||e.target.matches('input,textarea,select,[contenteditable]'))return
 if((location.hash.slice(1).split('~')[0]||'home')!==route)return
 if((e.key==='/'&&!e.metaKey&&!e.ctrlKey)||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){
  e.preventDefault();if(modal.open)modal.close();openSearch()
 }
})
window.addEventListener('scroll',refresh,{passive:true})
window.addEventListener('resize',refresh)
window.addEventListener('hashchange',render)
if('scrollRestoration' in history)history.scrollRestoration='manual'
render()

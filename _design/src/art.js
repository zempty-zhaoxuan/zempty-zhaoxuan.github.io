// Original landscape, generated once. The same coordinates are used in both themes.
function landscape(){
  let seed=526
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647), fix=x=>Math.round(x*10)/10
  const path=(d,fill,o=1)=>'<path opacity="'+o+'" d="'+d+'" fill="var(--'+fill+')"/>'
  const line=(d,c,w=1,o=1)=>'<path fill="none" d="'+d+'" stroke="var(--'+c+')" stroke-width="'+w+'" opacity="'+o+'" stroke-linecap="round"/>'
  function ridge(pts,clr,base,jitter,trees=0) {
    let d='M'+pts[0][0]+','+base, foliage=''
    for(let k=1;k<pts.length;k++){
      const [a,b]=pts[k-1],[x,y]=pts[k],n=Math.ceil((x-a)/4)
      for(let i=0;i<n;i++) {
        const t=i/n,px=fix(a+t*(x-a)),py=fix(b+(y-b)*t+(rnd()-.5)*jitter)
        d+='L'+px+' '+py
        if(trees&&rnd()>.26)foliage+=pine(px,py+1,fix(trees*(.2+rnd()*.8)))
      }
    }
    return path(d+'L'+pts[pts.length-1][0]+' '+base+'Z',clr)+(foliage?path(foliage,clr):'')
  }
  function pine(x,y,h,c){
    // Tiny trees share a simplified silhouette. Keep the detailed foreground.
    if(h<29)return 'M'+x+' '+fix(y-h)+'l'+fix(h*.19)+' '+h+'h-'+fix(h*.38)+'Z'
    let pts='M'+x+' '+fix(y-h)
    for (let s of [1,-1])for(let i=0;i<8;i++){
      const j=s===1?i:7-i,w=h*(.05+j*.018),py=y-h*(.86-.126*j)
      pts+='L'+fix(x+s*w*(.75+rnd()*.4))+' '+fix(py)+'L'+fix(x+s*w*.42)+' '+fix(py-h*.05)
    }
    return c?path(pts+'Z',c):pts+'Z'
  }
  let art='<svg aria-hidden="true" viewBox="0 0 740 320" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><defs>'+
    '<linearGradient id="fade"><stop stop-color="var(--sky)"/><stop offset=".21" stop-color="var(--sky)" stop-opacity=".88"/><stop offset=".55" stop-color="var(--sky)" stop-opacity="0"/></linearGradient>'+
    '<linearGradient id="lake" x2=".1" y2="1"><stop stop-color="var(--sky)"/><stop offset="1" stop-color="var(--water)"/></linearGradient>'+
    '<linearGradient id="mist" x2="0" y2="1"><stop stop-color="var(--sky)" stop-opacity="0"/><stop offset="1" stop-color="var(--sky)" stop-opacity=".84"/></linearGradient>'+
    '</defs>'
  art+='<svg x="413" y="49" width="92" height="92" viewBox="0 0 92 92"><circle cx="46" cy="46" r="46" fill="var(--sun)"/></svg>'
  art+=path('M321 82L415 80L450 83L371 85ZM431 96L581 90L540 94ZM240 60L323 57L354 60Z','sky',.66)
  art+=ridge([[0,151],[110,126],[136,130],[214,85],[229,89],[247,80],[283,111],[301,108],[333,128],[380,138],[409,124],[452,147],[490,121],[518,117],[553,88],[593,114],[685,107],[740,164]],'ridge-far',204,4)
  art+='<path d="M0 97H740V201H0Z" fill="url(#mist)"/>'
  art+=ridge([[0,95],[130,126],[168,107],[203,112],[230,138],[242,136],[288,155],[322,163],[373,172],[416,198],[740,220]],'ridge-mid',224,3)
  art+=ridge([[308,209],[370,191],[420,168],[441,166],[495,146],[529,121],[556,119],[582,102],[614,97],[672,55],[686,49],[708,65],[740,52]],'ridge-mid',224,4)
  art+='<path d="M0 137H740V221H0Z" fill="url(#mist)"/>'
  art+=ridge([[0,141],[109,132],[175,154],[198,155],[240,183],[265,184],[313,203],[350,209],[392,221]],'ridge',224,3,6)
  art+=ridge([[422,221],[453,210],[484,208],[510,201],[533,181],[551,179],[574,160],[603,152],[629,134],[664,139],[740,84]],'ridge',224,2,7)
  art+='<path d="M0 194H740V224H0Z" fill="url(#mist)"/><path d="M0 222H740V320H0Z" fill="url(#lake)"/>'
  for(let i=0;i<74;i++){
    const y=fix(222+rnd()*98),x=fix(85+rnd()*650)
    art+=line('M'+x+' '+y+'h'+fix(rnd()*42+3),rnd()>.3?'glint':'ridge',fix(rnd()*1.3+.25),fix(rnd()*.5+.12))
  }
  for(let i=0;i<24;i++)art+=line('M'+fix(413+rnd()*62)+' '+fix(224+rnd()*94)+'h'+fix(3+rnd()*38),i%3?'glint':'sun',fix(.6+rnd()*2),.68)
  art+=ridge([[501,231],[542,223],[569,205],[598,197],[626,182],[647,164],[683,158],[714,136],[740,127]],'forest',233,2,17)
  art+=path('M496 235H739V271L608 241Z','forest',.21)
  art+=ridge([[0,192],[122,194],[166,201],[204,222],[242,228],[278,244]],'forest',246,2.5,15)
  art+=path('M0 246H280L235 249L181 262L0 273Z','forest',.23)
  // A small two-sailed boat, with the same warm paper as the book covers.
  art+=line('M391 209V268','pine',1.65)+path('M395 212Q418 235 424 258L394 260Z','sun')+path('M387 224L365 260L388 258Z','glint')
  art+=path('M359 264Q397 268 429 263L420 272L373 273Z','pine')
  art+=path('M394 279L414 279L395 287Z','sun',.4)+line('M368 276H422M354 279H389M399 284H418M374 289H404','forest',1.1,.42)
  art+='<g class="birds">'
  for(const [x,y,w] of [[359,59,13],[332,50,10],[311,67,7],[377,41,7],[343,79,6]])art+=line('M'+(x-w)+' '+(y-3)+'q'+(w*.65)+' -1 '+w+' 4q'+(w*.35)+' -6 '+w+' -7','pine',1.65,.83)
  art+='</g>'
  art+=ridge([[490,320],[534,309],[566,286],[596,280],[625,259],[659,245],[686,222],[708,221],[740,189]],'pine',322,3,29)
  for(let [x,y,h] of [[702,240,109],[722,219,96],[675,247,81],[615,283,54],[643,270,59],[578,300,31],[732,233,148]])art+=pine(x,y,h,'pine')
  return art+'<path d="M0 0H740V320H0Z" fill="url(#fade)"/></svg>'
}
const panorama=landscape()
function book(key){
 const covers=[
 '<circle cx="37" cy="25" r="9" fill="var(--sun)"/><path d="M4 52Q19 21 37 44T65 33V87H4Z" fill="var(--ridge-mid)"/><path d="M4 48Q23 68 39 49T65 47V87H4Z" fill="var(--forest)"/><path d="M4 70Q23 51 43 60L65 61V87H4Z" fill="var(--ridge)"/><path d="M14 87Q56 55 39 55T43 45Q37 50 50 54T28 87" fill="var(--book-ink)"/>',
 '<g fill="none" stroke="var(--book-ink)" stroke-width="1.5"><path d="M36 23L23 42L18 61M36 23L49 42L54 61M23 42L30 61M49 42L42 61"/>'+[[36,23],[23,42],[49,42],[18,61],[30,61],[42,61],[54,61]].map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="var(--'+(i===2?'sun':'book-2')+')"/>').join('')+'</g>',
 '<g fill="none" stroke="var(--book-ink)" stroke-width="2.3"><path d="M27 22V66M27 57C27 41 47 49 47 28"/><circle cx="27" cy="21" r="4" fill="var(--book-3)"/><circle cx="47" cy="25" r="4" fill="var(--book-3)"/><circle cx="27" cy="65" r="4" fill="var(--book-3)"/></g>'
 ]
 return '<svg class="book" viewBox="0 0 64 86" aria-hidden="true"><path fill="var(--book-'+(key+1)+')" d="M0 0H64V86H0Z"/>'+covers[key]+'<path fill="var(--pine)" opacity=".32" d="M0 0H7V86H0Z"/><path stroke="var(--book-ink)" opacity=".3" d="M8 0V86M1 84H64"/></svg>'
}

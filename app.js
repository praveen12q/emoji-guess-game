(() => {
  "use strict";
  const {collection,birthday,film}=window.birthdayStories;
  const $=selector=>document.querySelector(selector);
  const mode=document.body.dataset.view;
  const showAll=mode==="all";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const indiaDate=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"long"});
  const timeFormat=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"numeric",minute:"2-digit"});
  const formatter=ms=>indiaDate.format(new Date(ms));
  const pad=n=>String(n).padStart(2,"0");
  const esc=(value="")=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
  const asset=id=>"assets/art/"+id+".jpg";
  const symbols={print:"✧",smile:"♡",book:"❦",stack:"✸",paint:"✿",float:"✶",film:"✧",firefly:"✦",collage:"✳",gallery:"✴",gift:"✷",colour:"✻",letter:"♥",moon:"☾",party:"✸"};
  const sections=new Map(), ready=new Set();
  let anchor=Date.now(), at=performance.now(), active=0;
  let clockInitialized=location.protocol==="file:";
  const now=()=>anchor+(performance.now()-at);
  const timers={days:"Days",hours:"Hours",minutes:"Minutes",seconds:"Seconds"};

  if(showAll){
    const link=$("[data-view-link]");
    link.textContent="Calendar view";
    link.href="index.html";
    $("#view-note").textContent="Every chapter is open in this view. Scroll through the collection or jump to a day.";
  }

  function countdown(el,target,showBirthday=false){
    const n=Math.max(0,Math.ceil((target-now())/1000));
    if(el.dataset.last===String(n))return;
    el.dataset.last=String(n);
    if(n===0&&showBirthday){
      el.innerHTML='<span class="birthday-is-here">Happy birthday, Rinki! ✦</span>';
      $("#birthday-label").textContent="15 December";
      return;
    }
    const values=[Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60];
    el.innerHTML=Object.values(timers).map((label,i)=>'<span><strong>'+pad(values[i])+'</strong><small>'+label+'</small></span>').join("");
  }

  async function refreshClock(){
    if(location.protocol==="file:")return;
    const initial=!clockInitialized;
    try{
      const response=await fetch("clock.txt?clock="+Date.now(),{method:"HEAD",cache:"no-store",signal:AbortSignal.timeout(3000)});
      const remote=Date.parse(response.headers.get("Date"));
      if(response.ok&&Number.isFinite(remote)){anchor=remote;at=performance.now();}
    }catch{/* Keep the last known clock when offline. */}
    finally{clockInitialized=true;tick();if(initial)jumpToChapter();}
  }

  function shell(day){
    const node=document.createElement("article");
    node.id="day-"+day.id;
    node.className="chapter is-locked";
    node.dataset.kind=day.kind;
    node.dataset.day=day.id;
    node.setAttribute("aria-labelledby","name-"+day.id);
    ["--ground","--glow","--accent","--cream"].forEach((key,i)=>node.style.setProperty(key,day.palette[i]));
    node.innerHTML='<div class="spread"><div class="chapter-copy"><p class="chapter-number"><span></span> Day '+pad(day.id)+' <span></span> '+formatter(Date.parse(day.opens))+'</p><h2 id="name-'+day.id+'">'+esc(day.title)+'</h2><div class="chapter-words"><p class="future">Opens at '+timeFormat.format(new Date(day.opens))+' IST</p><div class="countdown chapter-clock" aria-label="Time until this chapter opens"></div></div></div><div class="chapter-art"><div class="locked-art" aria-hidden="true"><span>✧</span><b>'+pad(day.id)+'</b></div></div></div>';
    $("#chapters").append(node);
    sections.set(day.id,node);
    sceneObserver.observe(node);
    railObserver.observe(node.querySelector(".chapter-number"));
  }
  function accents(day){
    const n=day.kind==="party"?24:day.kind==="firefly"?15:8;
    return '<div class="decor" aria-hidden="true">'+Array.from({length:n},(_,i)=>'<i style="--x:'+((i*29+6)%98)+'%;--y:'+((i*43+9)%95)+'%;--d:'+(-.28*i)+'s;--angle:'+((i*49)%180)+'deg">'+(i%3===0?symbols[day.kind]:"")+'</i>').join("")+'</div>';
  }
  function visual(day,image,i,featured=false){
    const caption=featured?day.caption:"Artwork "+(i+1)+" from "+day.title;
    return '<figure class="'+(featured?"feature":"mini")+'" style="--i:'+i+'"><button class="art-button" type="button" data-art="'+i+'" aria-label="View '+esc(caption)+'"><img src="'+asset(image)+'" alt="'+esc(caption)+'" loading="lazy" decoding="async"></button>'+(featured?'<figcaption>'+esc(caption)+'</figcaption>':"")+'</figure>';
  }
  function open(day){
    if(ready.has(day.id))return;
    const el=sections.get(day.id);
    const extra=day.photos.slice(1);
    el.classList.remove("is-locked");
    el.querySelector(".chapter-words").innerHTML="<p>"+esc(day.note)+"</p>";
    el.querySelector(".chapter-art").innerHTML=accents(day)+'<div class="frame-glow"></div>'+visual(day,day.lead,0,true);
    if(extra.length){
      const gallery=document.createElement("div");
      gallery.className="gallery";
      gallery.innerHTML='<p>'+(day.id===15?"From the collection":"More from this chapter")+'</p><div class="gallery-track" tabindex="0" aria-label="More artwork for '+esc(day.title)+'">'+extra.map((id,i)=>visual(day,id,i+1)).join("")+'</div>';
      el.append(gallery);
    }
    if(day.id===15){
      const video=document.createElement("section");
      video.className="video-story";
      video.innerHTML='<div><p class="chapter-number"><span></span> The story film</p><h3>Made for the little screen.</h3><p>Full-screen portraits, grids and layered collages set to music.</p><a class="primary-button" href="'+esc(film)+'" download>Download Story MP4 <span aria-hidden="true">↓</span></a></div><video src="'+esc(film)+'" poster="'+asset(day.lead)+'" muted playsinline preload="none" controls aria-label="Birthday Story video"></video>';
      el.append(video);
      filmObserver.observe(video.querySelector("video"));
    }
    const link=$("#day-strip a[href='#"+el.id+"']");
    link.classList.remove("locked");
    link.setAttribute("aria-label","Day "+day.id+": "+day.title);
    ready.add(day.id);
  }
  function tick(){
    countdown($("#birthday-clock"),Date.parse(birthday),true);
    const t=now();
    for(const day of collection){
      if(showAll||clockInitialized&&Date.parse(day.opens)<=t)open(day);
      else if(!ready.has(day.id))countdown(sections.get(day.id).querySelector(".chapter-clock"),Date.parse(day.opens));
    }
  }

  const sceneObserver=new IntersectionObserver(changes=>{
    for(const change of changes){
      change.target.classList.toggle("on-screen",change.isIntersecting);
      if(change.isIntersecting)change.target.classList.add("seen");
    }
  },{rootMargin:"90px 0px"});
  const railObserver=new IntersectionObserver(changes=>{
    for(const change of changes){
      if(!change.isIntersecting)continue;
      const id=Number(change.target.closest("article").dataset.day);
      if(id===active)continue;
      active=id;
      const rail=$("#day-strip"),link=rail.querySelector("a[href='#day-"+id+"']");
      rail.querySelector("[aria-current]")?.removeAttribute("aria-current");
      link.setAttribute("aria-current","location");
      const bounds=rail.getBoundingClientRect(),here=link.getBoundingClientRect();
      rail.scrollLeft+=here.left+bounds.width*(here.width/bounds.width-1)/2-bounds.left;
    }
  },{rootMargin:"-18% 0px -62% 0px"});
  const filmObserver=new IntersectionObserver(changes=>{
    for(const {target,intersectionRatio} of changes){
      if(intersectionRatio>.5&&!target.dataset.hasAutoplayed&&!reduced.matches){
        target.play().then(()=>{target.dataset.hasAutoplayed="yes";}).catch(()=>{});
      }else if(intersectionRatio<.2&&!target.paused)target.pause();
    }
  },{threshold:[0,.2,.51]});

  const dialog=$("#viewer");
  let images=[],index=0,trigger=null,zoom=false,currentTitle;
  function viewer(){
    const image=dialog.querySelector("img");
    image.src=asset(images[index]);image.alt=currentTitle;
    dialog.querySelector("figcaption").textContent=currentTitle;
    $("#viewer-position").textContent=(index+1)+" / "+images.length;
    dialog.classList.toggle("zoom",zoom);
    const zoomButton=dialog.querySelector('[data-viewer="zoom"]');
    zoomButton.setAttribute("aria-pressed",String(zoom));zoomButton.textContent=zoom?"Reset zoom":"Zoom in";
  }
  function viewerAction(action){
    if(action==="close"){dialog.close();return;}
    if(action==="zoom")zoom=!zoom;
    else{zoom=false;index=(index+images.length+(action==="prev"?-1:1))%images.length;}
    viewer();
  }
  $("#chapters").addEventListener("click",event=>{
    const button=event.target.closest("[data-art]");
    if(!button)return;
    const day=collection[Number(button.closest("article").dataset.day)-1];
    images=day.photos;index=Number(button.dataset.art);zoom=false;trigger=button;currentTitle=day.title;
    viewer();dialog.showModal();
    dialog.querySelector('[data-viewer="close"]').focus();
  });
  dialog.addEventListener("click",event=>{
    const command=event.target.closest("[data-viewer]");
    if(command)viewerAction(command.dataset.viewer);
  });
  dialog.addEventListener("keydown",event=>{
    if(event.key==="ArrowRight"||event.key==="ArrowLeft"){
      event.preventDefault();viewerAction(event.key==="ArrowLeft"?"prev":"next");
    }
  });
  dialog.addEventListener("close",()=>trigger?.focus());
  $("#day-strip").innerHTML=collection.map(day=>'<a class="locked" href="#day-'+day.id+'" aria-label="Day '+day.id+', upcoming">'+pad(day.id)+'</a>').join("");
  collection.forEach(shell);
  function jumpToChapter(){
    if(/^#(?:day-\d{1,2}|top|stories)$/.test(location.hash)){
      requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"instant"}));
    }
  }
  tick();refreshClock();jumpToChapter();
  setInterval(tick,1000);
  setInterval(refreshClock,60000);
})();

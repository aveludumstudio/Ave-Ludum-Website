// Shared by every page: theme toggle, footer links, the year, price formatting and motion.
(()=>{
const $=s=>document.querySelector(s),c=window.siteContent;
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;

// Theme
const root=document.documentElement,themeColor=$("#themeColor");
const isDark=()=>root.dataset.theme?root.dataset.theme==="dark":matchMedia("(prefers-color-scheme: dark)").matches;
const syncThemeColor=()=>themeColor.setAttribute("content",isDark()?"#080d18":"#f6f5f1");
syncThemeColor();
$("#themeToggle").addEventListener("click",()=>{
  const next=isDark()?"light":"dark";
  const apply=()=>{root.dataset.theme=next;syncThemeColor()};
  try{localStorage.setItem("ave-ludum-theme",next)}catch(e){}
  // crossfade between light and dark where the browser supports view transitions
  if(still||!document.startViewTransition)return apply();
  root.classList.add("theme-switching");
  document.startViewTransition(apply).finished.finally(()=>root.classList.remove("theme-switching"));
});

// The header picks up a soft shadow once the page scrolls under it
const header=$(".site-header");
if(header){
  const syncHeader=()=>header.classList.toggle("is-scrolled",scrollY>8);
  addEventListener("scroll",syncHeader,{passive:true});syncHeader();
}

// Menu button on phones and tablets, where the header nav doesn't fit
const menu=$("#menuToggle");
if(menu){
  const setMenu=open=>{
    document.body.classList.toggle("menu-open",open);
    menu.setAttribute("aria-expanded",String(open));
    menu.setAttribute("aria-label",open?"Close menu":"Open menu");
  };
  menu.addEventListener("click",()=>setMenu(!document.body.classList.contains("menu-open")));
  $("#mainNav").addEventListener("click",e=>{if(e.target.closest("a"))setMenu(false)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("menu-open")){setMenu(false);menu.focus()}});
  addEventListener("resize",()=>{if(innerWidth>900)setMenu(false)});
}

// Footer
$("#footerSocials").innerHTML=c.socials.map(([label,url])=>`<li><a href="${url}" target="_blank" rel="noopener">${label}</a></li>`).join("");
$("#footerServices").innerHTML=c.whatWeDo.map(s=>`<li><a href="services.html#${s.id}">${s.title}</a></li>`).join("")+`<li><a href="services.html#offers">Packages &amp; pricing</a></li>`;
$("#year").textContent=new Date().getFullYear();

// Motion runs once the page's own script has rendered its content
document.addEventListener("DOMContentLoaded",()=>{
  rollButtons(document);
  if(still||!("IntersectionObserver" in window))return;
  revealOnScroll();
});

// Scroll reveals: blocks below the first screen fade and rise into place as they arrive
// (0.8s, once). A row of cards comes in left to right, 90ms apart. Page heroes have their
// own entrance in CSS, carousels arrive as one piece, and anything already on screen stays put.
const revealOnScroll=()=>{
  const skip=".hero,.page-hero,.case-head,.case-media,dialog,[hidden],[aria-hidden='true']";
  const targets=[];
  const add=(el,i=0)=>{el.style.setProperty("--rv-d",`${Math.min(i,5)*90}ms`);targets.push(el)};
  const shown=el=>el.getClientRects().length>0;
  const visit=(el,depth)=>{
    if(el.matches(skip)||!shown(el))return;
    const cs=getComputedStyle(el),kids=[...el.children].filter(shown);
    const scroller=/auto|scroll/.test(cs.overflowX);
    if(!scroller&&kids.length>1&&/grid|flex/.test(cs.display)&&!/column/.test(cs.flexDirection)){
      const cols=cs.display.includes("grid")?cs.gridTemplateColumns.split(" ").length:kids.length;
      kids.forEach((k,i)=>add(k,i%cols));
    }else if(!scroller&&depth<2&&kids.length>1&&el.offsetHeight>innerHeight*.9){
      kids.forEach(k=>visit(k,depth+1)); // too tall to reveal as one piece
    }else add(el);
  };
  document.querySelectorAll("main > section, main > article > *").forEach(sec=>{
    if(sec.matches(skip))return;
    [...sec.children].flatMap(ch=>ch.classList.contains("shell")?[...ch.children]:[ch]).forEach(b=>visit(b,0));
  });
  const reveal=el=>{
    if(!el.classList.contains("rv")||el.classList.contains("is-in"))return;
    io.unobserve(el);el.classList.add("is-in");
    // hand the element back to its own hover transitions once it has landed
    setTimeout(()=>el.classList.remove("rv","is-in"),1000+parseFloat(el.style.getPropertyValue("--rv-d")));
  };
  const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)reveal(e.target)}),{rootMargin:"0px 0px -8% 0px"});
  const pending=targets.filter(el=>{
    if(el.getBoundingClientRect().top<innerHeight)return false;
    el.classList.add("rv");io.observe(el);return true;
  });
  // Safety net: when scrolling pauses, anything on screen or already scrolled past is shown,
  // so a fast fling or a jump from the menu never leaves a gap in the page
  let pause=0;
  addEventListener("scroll",()=>{
    clearTimeout(pause);
    pause=setTimeout(()=>pending.forEach(el=>{if(el.getBoundingClientRect().top<innerHeight*.92)reveal(el)}),150);
  },{passive:true});
};
})();

// Button labels roll up on hover: a second copy of the label slides in from below.
// Run again on content rendered later (e.g. the package cards).
const rollButtons=root=>root.querySelectorAll("a.button:not(.is-roll)").forEach(b=>{
  const text=b.textContent.trim();
  if(!text||b.children.length)return;
  b.classList.add("is-roll");
  b.innerHTML=`<span class="roll"><span><span></span><span aria-hidden="true"></span></span></span>`;
  b.querySelectorAll(".roll span span").forEach(s=>s.textContent=text);
});

// A statement that lights up word by word, from faint to full, as it scrolls through the screen
const scrollFill=el=>{
  const words=el.textContent.trim().split(/\s+/);
  el.textContent="";
  words.forEach((w,i)=>{const s=document.createElement("span");s.className="fw";s.textContent=w;el.append(s,i<words.length-1?" ":"")});
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const spans=[...el.querySelectorAll(".fw")],n=spans.length;
  let raf=0;
  const update=()=>{
    raf=0;
    const r=el.getBoundingClientRect(),vh=innerHeight;
    const p=Math.min(1,Math.max(0,(.85*vh-r.top)/(.5*vh+r.height)));
    spans.forEach((s,i)=>{const a=i/n-.08,b=i/n+.04;s.style.opacity=(.2+.8*Math.min(1,Math.max(0,(p-a)/(b-a)))).toFixed(3)});
  };
  addEventListener("scroll",()=>{if(!raf)raf=requestAnimationFrame(update)},{passive:true});
  addEventListener("resize",update);
  update();
};

// Delivery guarantee cards (services page and the home page "Process" section)
const guaranteeCards=list=>list.map(g=>`
  <article class="guarantee">
    <span class="guarantee-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/></svg></span>
    <h3>${g.title}</h3>
    <p>${g.text}</p>
  </article>`).join("");

// "Rp1.500.000" style prices, as written in Indonesia
const formatRupiah=n=>"Rp"+n.toLocaleString("id-ID");

// US dollars: converted from rupiah at siteContent.usdRate and rounded to a tidy figure
// (whole dollars under $20, e.g. hourly rates, then to the nearest $5, then the nearest $10 from $1,000).
const formatUsd=n=>"US$"+n.toLocaleString("en-US");
const roundUsd=v=>v<20?Math.max(1,Math.round(v)):v<1000?Math.round(v/5)*5:Math.round(v/10)*10;
const toUsd=(idr,override)=>override??roundUsd(idr/window.siteContent.usdRate);

// Which currency leads: the visitor's choice if they made one, otherwise rupiah for
// visitors in Indonesia (by time zone or browser language) and dollars for everyone else.
const currencyKey="ave-ludum-currency";
const preferredCurrency=()=>{
  try{const saved=localStorage.getItem(currencyKey);if(saved==="IDR"||saved==="USD")return saved}catch(e){}
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||"";
  const langs=navigator.languages||[navigator.language||""];
  return /^Asia\/(Jakarta|Makassar|Jayapura|Pontianak)$/.test(zone)||langs.some(l=>/^(id|in)\b/i.test(l))?"IDR":"USD";
};
const saveCurrency=cur=>{try{localStorage.setItem(currencyKey,cur)}catch(e){}};
// [lead price, the other price] in the preferred currency first. Rupiah prices are for
// clients in Indonesia, dollar prices (priceUsd) for international clients.
const priceText=(idr,usdOverride,cur=preferredCurrency())=>{
  const rp=formatRupiah(idr),usd=formatUsd(toUsd(idr,usdOverride));
  return cur==="USD"?[usd,`Indonesia: ${rp}`]:[rp,`International: ${usd}`];
};

// A visible, keyboard-reachable pause/play button for clips that loop on their own
// (WCAG 2.2.2). Returns the button so callers can hide it when no clip is showing.
const playToggle=(video,host=video.parentElement)=>{
  const b=document.createElement("button");
  b.type="button";b.className="play-toggle";
  const sync=()=>{b.textContent=video.paused?"▶":"❚❚";b.setAttribute("aria-label",video.paused?"Play video":"Pause video")};
  b.addEventListener("click",e=>{e.stopPropagation();video.paused?video.play().catch(()=>{}):video.pause()});
  video.addEventListener("play",sync);video.addEventListener("pause",sync);sync();
  host.append(b);
  return b;
};

// Mouse drag for strips that fingers can already scroll natively.
// onEnd(dx) runs after a drag, e.g. to settle on the nearest card.
const dragScroll=(el,onEnd)=>{
  let startX=0,startLeft=0,dragging=false,moved=false;
  el.addEventListener("pointerdown",e=>{
    if(e.pointerType!=="mouse"||e.button!==0)return;
    dragging=true;moved=false;startX=e.clientX;startLeft=el.scrollLeft;
  });
  addEventListener("pointermove",e=>{
    if(!dragging)return;
    const dx=e.clientX-startX;
    if(!moved&&Math.abs(dx)<6)return;
    if(!moved){moved=true;el.classList.add("is-dragging")} // turns snapping off while dragging
    el.scrollLeft=startLeft-dx;
  });
  addEventListener("pointerup",e=>{
    if(!dragging)return;dragging=false;
    if(!moved)return;
    el.classList.remove("is-dragging");
    onEnd?.(e.clientX-startX);
    setTimeout(()=>moved=false); // let the click that ends the drag be swallowed first
  });
  // a drag shouldn't also count as a click on the card it started on
  el.addEventListener("click",e=>{if(moved){e.preventDefault();e.stopImmediatePropagation()}},true);
  el.addEventListener("dragstart",e=>e.preventDefault());
};

// Swipe with a finger, or drag with the mouse, to step back/forward (step gets -1 or 1)
const onSwipe=(el,step)=>{
  let x0=null,y0=0,id=null;
  el.classList.add("swipeable");
  el.addEventListener("pointerdown",e=>{if(e.button!==0)return;x0=e.clientX;y0=e.clientY;id=e.pointerId});
  addEventListener("pointerup",e=>{
    if(x0===null||e.pointerId!==id)return;
    const dx=e.clientX-x0,dy=e.clientY-y0;x0=null;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2)step(dx<0?1:-1);
  });
  addEventListener("pointercancel",()=>x0=null);
  el.addEventListener("dragstart",e=>e.preventDefault());
};

// Close a dialog on a backdrop click, but not when a drag inside it ends out there
const closeOnBackdrop=d=>{
  let downOnBackdrop=false;
  d.addEventListener("pointerdown",e=>downOnBackdrop=e.target===d);
  d.addEventListener("click",e=>{if(e.target===d&&downOnBackdrop)d.close()});
};


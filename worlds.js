// Game worlds: the home page background. Each block with data-world="name" in index.html has a drawn scene below,
// and the next scene fades in over the last one as that block scrolls up past the middle of the screen.
// New game: add a scene here (1600 x 900 units) and use its name as data-world on the game's bar.
{
let seed=7;const R=()=>(seed=seed*16807%2147483647)/2147483647, rr=(a,b)=>a+R()*(b-a), many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const svg=(s,al='xMidYMax')=>`<svg viewBox="0 0 1600 900" preserveAspectRatio="${al} slice">${s}</svg>`;
let gid=0;const grad=(...c)=>{const id='g'+gid++;return `<linearGradient id="${id}" x2="0" y2="1">${c.map((x,i)=>`<stop offset="${i/(c.length-1)}" stop-color="${x}"/>`).join('')}</linearGradient><rect width="1600" height="900" fill="url(#${id})"/>`};
const rect=(x,y,w,h,f,o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
const circ=(x,y,r,f,o='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
const path=(d,f,o='')=>`<path d="${d}" fill="${f}" ${o}/>`;
const stars=n=>many(n,()=>circ(rr(0,1600)|0,rr(0,900)|0,rr(1,3).toFixed(1),R()<.2?'#ffe9a8':'#fff',`opacity="${rr(.4,1).toFixed(2)}"`));
const cloud=(x,y,s,o=1)=>`<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}" fill="#fff"><circle cx="50" cy="50" r="38"/><circle cx="105" cy="32" r="50"/><circle cx="165" cy="52" r="36"/><rect x="20" y="50" width="176" height="40" rx="20"/></g>`;
const city=(base,min,max,f,win,w0=70)=>{let x=-10,o='';while(x<1610){const w=rr(w0,w0*1.7)|0,h=rr(min,max)|0;o+=rect(x,base-h,w,h+10,f)+(R()<.35?rect(x+w/2-3,base-h-40,6,40,f):'');if(win)for(let a=x+12;a<x+w-16;a+=24)for(let b=base-h+16;b<base-20;b+=32)if(R()<.55)o+=rect(a,b,11,15,win);x+=w+rr(0,10)}return o};
const coin=(x,y,r)=>circ(x,y+r*.14,r,'#b87a00')+circ(x,y,r,'#ffc21a')+circ(x,y,r*.76,'none',`stroke="#d99400" stroke-width="${r*.1}"`)+`<text x="${x}" y="${y+r*.38}" font-family="Lilita One" font-size="${r*1.1}" text-anchor="middle" fill="#a86a00">$</text>`;
const pixelPlanet=()=>{let o='';const s=20,cx=1180,cy=760,r=520;for(let x=cx-r;x<cx+r;x+=s)for(let y=cy-r;y<900;y+=s){const d=Math.hypot(x-cx,y-cy);if(d>r||x>1600)continue;const dug=Math.hypot(x-880,y-420)<120+R()*40;if(dug)continue;const v=d>r-30?210:R()<.05?150:R()<.5?44:30;o+=rect(x,y,s-2,s-2,`rgb(${v},${v},${v+4})`)}return o};
const digits=()=>many(10,c=>many(6,r=>R()<.32?`<text x="${c*160+80}" y="${r*160+20}" font-family="Georgia,serif" font-weight="700" font-size="92" text-anchor="middle" fill="${R()<.12?'#d8574a':'#c9bb98'}">${1+(R()*9|0)}</text>`:''));
const SCENES={
 sky: grad('#7ecbff','#d9f0ff')+cloud(90,110,1.3)+cloud(1180,90,1.5)+cloud(660,240,.9,.8)+city(900,140,330,'#8cc4ee','',90)+city(900,70,190,'#5a9bdb','#e8f6ff',80),
 tycoon: grad('#ffe27a','#ffa93d')+many(18,i=>path(`M800 900L${i*200-1000} -200L${i*200-900} -200Z`,'#fff','opacity=".16"'))+city(900,150,420,'#f08a24','#ffe9a0',100)+coin(130,230,80)+coin(1480,170,100)+coin(1390,520,52)+coin(210,560,48),
 star: rect(0,0,1600,900,'#000')+stars(120)+pixelPlanet()+circ(820,330,16,'#fff')+circ(770,280,10,'#777')+circ(728,240,6,'#444'),
 grid: rect(0,0,1600,900,'#efe6cf')+digits()+many(11,i=>rect(i*160-2,-100,i%3?2:7,1100,'#b7a883'))+many(7,i=>rect(0,i*160-94,1600,i%3?2:7,'#b7a883')),
 news: grad('#4f86f7','#9cc7ff')+cloud(-40,160,1.7,.5)+cloud(1160,420,1.9,.5)+cloud(560,600,1.4,.4),
 community: grad('#6a5cf0','#a78bff')+many(26,()=>circ(rr(0,1600)|0,rr(0,900)|0,rr(14,70)|0,'#fff','opacity=".1"')),
 contact: grad('#ff8a70','#ffc182')+many(9,i=>{const x=(i%3)*560+rr(0,160),y=(i/3|0)*280+rr(30,120);return `<g transform="translate(${x|0} ${y|0}) rotate(${rr(-18,8)|0})" opacity=".85"><path d="M0 40L170 0L70 96Z" fill="#fff"/><path d="M170 0L70 96L62 58Z" fill="#ffd9cc"/></g>`})
};

const blocks = [...document.querySelectorAll('[data-world]')].filter((b) => SCENES[b.dataset.world]);
const holder = document.getElementById('worlds');
if (holder && blocks.length) {
  holder.innerHTML = blocks.map((b) => '<div class="scene">' + svg(SCENES[b.dataset.world]) + '</div>').join('');
  document.body.classList.add('has-worlds');
  const scenes = [...holder.children];
  let queued = false;
  const draw = () => {
    queued = false;
    const vh = innerHeight;
    blocks.forEach((b, i) => {
      if (!i) return; // the first scene is always there, under the others
      const t = Math.min(1, Math.max(0, (vh * .86 - b.getBoundingClientRect().top) / (vh * .42)));
      const o = t * t * (3 - 2 * t);
      scenes[i].style.opacity = o;
      scenes[i].style.visibility = o ? 'visible' : 'hidden';
    });
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  draw();
}
}

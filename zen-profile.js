(function(){
 const WALK_STYLES = Object.freeze({"classic":{"name":"Classique","rate":1,"leg":0.58,"arm":0.47,"sway":0.02,"lean":0,"knee":0.65,"accent":0},"sport":{"name":"Sportif","rate":1.24,"leg":0.79,"arm":0.64,"sway":0.035,"lean":0.16,"knee":0.95,"accent":0},"street":{"name":"Street","rate":0.79,"leg":0.49,"arm":0.3,"sway":0.085,"lean":0.025,"knee":0.44,"accent":0.28},"relaxed":{"name":"Détendu","rate":0.7,"leg":0.39,"arm":0.25,"sway":0.035,"lean":-0.035,"knee":0.52,"accent":0},"hero":{"name":"Héros","rate":0.94,"leg":0.72,"arm":0.48,"sway":0.015,"lean":0.055,"knee":0.7,"accent":0},"ninja":{"name":"Ninja","rate":1.06,"leg":0.47,"arm":0.26,"sway":0.01,"lean":0.28,"knee":0.8,"accent":0},"robot":{"name":"Robot","rate":0.91,"leg":0.54,"arm":0.61,"sway":0.006,"lean":0,"knee":0.2,"accent":0},"bounce":{"name":"Rebond","rate":1.35,"leg":0.67,"arm":0.87,"sway":0.07,"lean":0.07,"knee":1.12,"accent":0.22},"elegant":{"name":"Défilé","rate":0.88,"leg":0.63,"arm":0.24,"sway":0.055,"lean":-0.065,"knee":0.46,"accent":0.12},"cartoon":{"name":"Cartoon","rate":1.09,"leg":0.92,"arm":0.84,"sway":0.105,"lean":0.11,"knee":1.2,"accent":0.36},"glide":{"name":"Glissé","rate":0.66,"leg":0.25,"arm":0.12,"sway":0.02,"lean":0.01,"knee":0.15,"accent":0},"power":{"name":"Puissant","rate":0.77,"leg":0.7,"arm":0.62,"sway":0.045,"lean":0.12,"knee":0.86,"accent":0.08}});
const cleanWalk = id => typeof id==='string' && Object.hasOwn(WALK_STYLES,id) ? id : 'classic';
function walkPose(id,phase,strength=1){ const key=cleanWalk(id), g=WALK_STYLES[key], a=Math.max(0,Math.min(1,strength)), t=phase*g.rate; let wave=Math.sin(t); if(key==='robot')wave=Math.round(wave*3)/3; else if(g.accent)wave=(wave+g.accent*Math.sin(3*t))/(1+g.accent); return {leg:wave*g.leg*a,arm:wave*g.arm*a,sway:Math.cos(t)*g.sway*a,lean:g.lean*a,knee:g.knee,step:wave,bob:Math.abs(wave)*g.sway*a}; }

 const defaults={name:'Explorateur',shirt:'#3178c6',pants:'#252b3b',skin:'#d6a080',board:'#24b7bb',walk:'classic'};
 const colors=['#3178c6','#b64ef2','#16aa84','#dd5549','#e2ad33','#ece9df','#252b3b','#ff78b7'];
 const skins=['#f5d2b3','#e5b28a','#d6a080','#b57d59','#875639','#533522'];
 function read(key,fallback){try{let v=JSON.parse(localStorage.getItem(key));return v===null?fallback:v}catch{return fallback}}
 function write(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
 function get(){const p=read('zenProfile',{});return {name:typeof p?.name==='string'?p.name.trim().slice(0,20)||defaults.name:defaults.name,shirt:colors.includes(p?.shirt)?p.shirt:defaults.shirt,pants:colors.includes(p?.pants)?p.pants:defaults.pants,skin:skins.includes(p?.skin)?p.skin:defaults.skin,board:colors.includes(p?.board)||p?.board===defaults.board?p.board:defaults.board,walk:cleanWalk(p?.walk)}}
 let walk=get().walk;
 function save(p){write('zenProfile',p);const saved=get();walk=saved.walk;return saved}
 function setWalk(id){const p=get();p.walk=cleanWalk(id);return save(p).walk}
 addEventListener('storage',e=>{if(e.key==='zenProfile')walk=get().walk});
 window.ZenProfile={get,save,read,write,colors,skins,defaults,walkStyles:WALK_STYLES,cleanWalk,walkPose,getWalk:()=>walk,setWalk};
})();

(function(){
 const defaults={name:'Explorateur',shirt:'#3178c6',pants:'#252b3b',skin:'#d6a080',board:'#24b7bb'};
 const colors=['#3178c6','#b64ef2','#16aa84','#dd5549','#e2ad33','#ece9df','#252b3b','#ff78b7'];
 const skins=['#f5d2b3','#e5b28a','#d6a080','#b57d59','#875639','#533522'];
 function read(key,fallback){try{let v=JSON.parse(localStorage.getItem(key));return v===null?fallback:v}catch{return fallback}}
 function write(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
 function get(){const p=read('zenProfile',{});return {name:typeof p?.name==='string'?p.name.trim().slice(0,20)||defaults.name:defaults.name,shirt:colors.includes(p?.shirt)?p.shirt:defaults.shirt,pants:colors.includes(p?.pants)?p.pants:defaults.pants,skin:skins.includes(p?.skin)?p.skin:defaults.skin,board:colors.includes(p?.board)||p?.board===defaults.board?p.board:defaults.board}}
 function save(p){write('zenProfile',p);return get()}
 window.ZenProfile={get,save,read,write,colors,skins,defaults};
})();

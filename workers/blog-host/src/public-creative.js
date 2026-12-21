const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const headers = { "content-type":"text/html; charset=utf-8", "cache-control":"public, max-age=60, s-maxage=120", "x-content-type-options":"nosniff", "referrer-policy":"strict-origin-when-cross-origin" };
async function rows(env, table, params) {
  const url = new URL("/rest/v1/"+table, env.SUPABASE_URL);
  for (const [key,value] of Object.entries(params)) url.searchParams.set(key,value);
  const response = await fetch(url,{headers:{apikey:env.SUPABASE_ANON_KEY,authorization:"Bearer "+env.SUPABASE_ANON_KEY,accept:"application/json"}});
  if (!response.ok) throw new Error("Could not load public "+table+" ("+response.status+").");
  return response.json();
}
function shell(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f7f6f3"><title>${esc(title)} · Yukou</title><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Fustat:wght@400;500;600;700;800&display=swap" rel="stylesheet"><style>
  *{box-sizing:border-box}body{margin:0;background:#f7f6f3;color:#242321;font:16px/1.65 Fustat,system-ui,sans-serif}.wrap{width:min(1040px,calc(100% - 36px));margin:0 auto;padding:34px 0 80px}.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:28px}.brand{font-weight:800;font-size:23px;letter-spacing:-1px;text-decoration:none;color:inherit}.back{color:#555;text-decoration:none;font-size:14px}.hero{background:#fff;border:1px solid #e6e2de;border-radius:26px;padding:clamp(24px,5vw,54px);display:flex;gap:26px;align-items:center;min-height:210px}.avatar{width:112px;height:112px;flex:0 0 112px;border-radius:28px;object-fit:cover;background:#eee}.avatar-fallback{display:grid;place-items:center;font-size:42px;font-weight:800}.eyebrow{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#888}.hero h1{font-size:clamp(32px,6vw,52px);line-height:1.05;letter-spacing:-1.8px;margin:5px 0 8px}.bio{margin:0;color:#666;max-width:620px;white-space:pre-wrap}.section{margin-top:42px}.section-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:16px}.section h2{font-size:25px;letter-spacing:-.7px;margin:0}.count{font-size:13px;color:#888}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:15px}.card{display:block;color:inherit;text-decoration:none;background:#fff;border:1px solid #e7e3df;border-radius:20px;overflow:hidden;transition:transform .18s,border-color .18s}.card:hover{transform:translateY(-3px);border-color:#bdb5ae}.cover{width:100%;height:160px;object-fit:cover;background:#ece9e5;display:block}.cover-empty{height:110px;background:linear-gradient(135deg,#eee9ef,#e8e7e2)}.card-copy{padding:17px}.card h3{margin:0 0 5px;font-size:19px;line-height:1.2}.card p{margin:0;color:#777;font-size:14px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.chips{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}.chip{font-size:11px;color:#69645f;background:#f3f1ee;padding:4px 9px;border-radius:99px}.empty{padding:24px;border:1px dashed #d7d1cb;border-radius:18px;color:#777;background:#fbfaf8}.detail{margin-top:22px;background:#fff;border:1px solid #e7e3df;border-radius:24px;padding:clamp(22px,4vw,40px)}.detail h2{font-size:24px;margin:26px 0 8px}.detail p{white-space:pre-wrap}.facts{display:flex;gap:8px;flex-wrap:wrap;margin:15px 0}.art-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}.art-grid figure{margin:0;background:#f1efec;border-radius:16px;overflow:hidden}.art-grid img{width:100%;height:250px;object-fit:cover;display:block}.art-grid figcaption{padding:10px 12px;font-size:13px;color:#666}.relation{padding:12px 0;border-bottom:1px solid #eee;color:#555}.footer{margin-top:50px;text-align:center;color:#aaa;font-size:12px}.error{padding:60px 0}.error h1{font-size:38px;letter-spacing:-1px}@media(max-width:600px){.hero{align-items:flex-start;flex-direction:column}.avatar{width:84px;height:84px;flex-basis:84px}.wrap{width:min(100% - 24px,1040px);padding-top:20px}.top{margin-bottom:18px}}
  </style></head><body><main class="wrap"><nav class="top"><a class="brand" href="https://yukou.hrmnx.site">Yukou</a><a class="back" href="https://yukou.hrmnx.site">Back to Yukou ↗</a></nav>${body}<footer class="footer">A little corner of the internet · Yukou</footer></main></body></html>`;
}
function errorPage(title, message, status=404) {
  return new Response(shell(title,`<section class="error"><div class="eyebrow">Yukou · not found</div><h1>${esc(title)}</h1><p>${esc(message)}</p></section>`),{status,headers});
}
function card(title, description, href, image, chips=[]) {
  return `<a class="card" href="${esc(href)}">${image?`<img class="cover" src="${esc(image)}" alt="">`:'<div class="cover-empty"></div>'}<div class="card-copy"><h3>${esc(title)}</h3><p>${esc(description||"")}</p>${chips.length?`<div class="chips">${chips.map(x=>'<span class="chip">'+esc(x)+'</span>').join("")}</div>`:""}</div></a>`;
}
export async function renderPublicCreative(request, env) {
  const path = new URL(request.url).pathname;
  const profileRoute = path.match(/^\/profile\/@([a-z0-9][a-z0-9_-]{2,29})\/?$/i);
  const characterRoute = path.match(/^\/oc\/@([a-z0-9][a-z0-9_-]{2,29})\/([a-z0-9][a-z0-9_-]{0,99})\/?$/i);
  if (!profileRoute && !characterRoute) return null;
  try {
    const username=(profileRoute||characterRoute)[1].toLowerCase();
    const owners=await rows(env,"yukou_profiles",{select:"user_id,username,display_name,bio,avatar_url",username:"eq."+username,limit:"1"});
    if(!owners.length)return errorPage("Creator not found","This creator profile is not available.");
    const owner=owners[0];
    const [characters,universes,blog]=await Promise.all([
      rows(env,"yukou_characters",{select:"id,display_name,slug,pronouns,age_label,species,role_label,summary,personality,backstory,appearance,avatar_url",owner_id:"eq."+owner.user_id,visibility:"eq.public",publication_status:"eq.published",order:"display_name.asc"}),
      rows(env,"yukou_universes",{select:"id,title,slug,description,cover_image_url",owner_id:"eq."+owner.user_id,visibility:"eq.public",publication_status:"eq.published",order:"title.asc"}),
      rows(env,"yukou_blogs",{select:"title,description,visibility,publication_status",owner_id:"eq."+owner.user_id,visibility:"eq.public",publication_status:"eq.published",limit:"1"})
    ]);
    if(characterRoute) {
      const slug=characterRoute[2].toLowerCase();
      const character=characters.find(item=>item.slug===slug);
      if(!character)return errorPage("Character not found","This character may be private, unpublished, or no longer available.");
      const [artworks,links,relationships]=await Promise.all([
        rows(env,"yukou_character_artworks",{select:"label,artwork_type,image_url,sort_order",character_id:"eq."+character.id,order:"sort_order.asc"}),
        rows(env,"yukou_universe_characters",{select:"universe_id",character_id:"eq."+character.id}),
        rows(env,"yukou_character_relationships",{select:"source_character_id,target_character_id,label,description",owner_id:"eq."+owner.user_id})
      ]);
      const universeIds=links.map(x=>x.universe_id);
      const belongs=universes.filter(x=>universeIds.includes(x.id));
      const relationMarkup=relationships.filter(r=>r.source_character_id===character.id||r.target_character_id===character.id).map(r=>{
        const other=characters.find(x=>x.id===(r.source_character_id===character.id?r.target_character_id:r.source_character_id));
        return other?`<div class="relation"><strong>${esc(other.display_name)}</strong> · ${esc(r.label)}<div>${esc(r.description||"")}</div></div>`:"";
      }).join("");
      const artMarkup=artworks.length?`<div class="art-grid">${artworks.map(a=>`<figure><img loading="lazy" src="${esc(a.image_url)}" alt="${esc(a.label||character.display_name+" artwork")}"><figcaption>${esc(a.label||"Untitled")} · ${esc((a.artwork_type||"artwork").replaceAll("_"," "))}</figcaption></figure>`).join("")}</div>`:'<div class="empty">No public artwork has been added yet.</div>';
      const avatar=character.avatar_url?`<img class="avatar" src="${esc(character.avatar_url)}" alt="">`:`<div class="avatar avatar-fallback">${esc(character.display_name.slice(0,1).toUpperCase())}</div>`;
      const facts=[character.pronouns,character.age_label,character.species,character.role_label].filter(Boolean);
      const body=`<section class="hero">${avatar}<div><div class="eyebrow">Character · by @${esc(username)}</div><h1>${esc(character.display_name)}</h1><p class="bio">${esc(character.summary||"")}</p><div class="facts">${facts.map(x=>'<span class="chip">'+esc(x)+'</span>').join("")}</div></div></section><section class="detail">${character.personality?`<h2>Personality</h2><p>${esc(character.personality)}</p>`:""}${character.appearance?`<h2>Appearance</h2><p>${esc(character.appearance)}</p>`:""}${character.backstory?`<h2>Backstory</h2><p>${esc(character.backstory)}</p>`:""}<h2>Artwork & designs</h2>${artMarkup}${belongs.length?`<h2>Universes</h2><div class="grid">${belongs.map(u=>card(u.title,u.description,"/profile/@"+username,null,["Universe"])).join("")}</div>`:""}${relationMarkup?`<h2>Relationships</h2>${relationMarkup}`:""}</section>`;
      return new Response(shell(character.display_name,body),{status:200,headers});
    }
    const avatar=owner.avatar_url?`<img class="avatar" src="${esc(owner.avatar_url)}" alt="">`:`<div class="avatar avatar-fallback">${esc((owner.display_name||owner.username).slice(0,1).toUpperCase())}</div>`;
    const characterCards=characters.map(c=>card(c.display_name,c.summary,"/oc/@"+username+"/"+c.slug,c.avatar_url,[c.role_label||"Character",c.pronouns].filter(Boolean))).join("");
    const universeCards=universes.map(u=>card(u.title,u.description,"/profile/@"+username,u.cover_image_url,["Universe"])).join("");
    const blogMarkup=blog.length?card(blog[0].title,blog[0].description,"/@"+username,null,["Website"]):"";
    const [connections]=await Promise.all([rows(env,"yukou_playlist_connections",{select:"playlist_id,title_override,player_theme,show_cover",owner_id:"eq."+owner.user_id})]);
    let playlistCards="";
    if(connections.length){
      const ids=[...new Set(connections.map(x=>x.playlist_id))];
      const playlists=await rows(env,"clear_user_playlists",{select:"id,name,description,cover,songs,is_public",id:"in.("+ids.join(",")+")",is_public:"eq.true"});
      playlistCards=connections.map(c=>{const p=playlists.find(x=>x.id===c.playlist_id);return p?card(c.title_override||p.name,p.description,"https://clear.hrmnx.site/playlist.html?id="+p.id,c.show_cover===false?null:p.cover,["Clear playlist",Array.isArray(p.songs)?p.songs.length+" tracks":"Clear"]):""}).join("");
    }
    const body=`<section class="hero">${avatar}<div><div class="eyebrow">Yukou creator</div><h1>${esc(owner.display_name||owner.username)}</h1><p class="bio">@${esc(owner.username)}${owner.bio?"\n"+esc(owner.bio):""}</p></div></section>${blogMarkup?`<section class="section"><div class="section-head"><h2>My website</h2></div><div class="grid">${blogMarkup}</div></section>`:""}<section class="section"><div class="section-head"><h2>Characters</h2><span class="count">${characters.length}</span></div>${characterCards?`<div class="grid">${characterCards}</div>`:'<div class="empty">No public characters yet.</div>'}</section><section class="section"><div class="section-head"><h2>Universes</h2><span class="count">${universes.length}</span></div>${universeCards?`<div class="grid">${universeCards}</div>`:'<div class="empty">No public universes yet.</div>'}</section>${playlistCards?`<section class="section"><div class="section-head"><h2>Playlists</h2></div><div class="grid">${playlistCards}</div></section>`:""}`;
    return new Response(shell(owner.display_name||owner.username,body),{status:200,headers});
  } catch(error) {
    return errorPage("This page could not be loaded",error.message||"Please try again later.",503);
  }
}

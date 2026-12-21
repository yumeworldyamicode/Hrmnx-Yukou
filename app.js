import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.110.0/+esm";
import { renderYukouMusicStudio } from "./music-studio.js";

const supabase = createClient(
  "https://bftgnubawqwvpbqkldpm.supabase.co",
  "sb_publishable_Uoky_Y8iSnzCu0wOa5_y-w_McGOJcJ4"
);
window.yukouSupabase = supabase;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
let user = null, profile = null, blog = null, templates = [], platformBranding = {}, isPlatformAdmin = false;
let toastTimer;
const fallbackTemplates = [
  ["soft-journal","Soft Journal","A gentle personal journal with a welcoming homepage and readable entries.","Personal","#e9e1ed",{layout:"journal",mood:"soft",accent:"lilac"}],
  ["independent-web","Independent Web","A playful, nostalgic starting point inspired by the handmade web.","Retro web","#e5e9ed",{layout:"classic-web",mood:"nostalgic",accent:"blue"}],
  ["scrapbook","Scrapbook","A layered archive for images, notes, collections and small discoveries.","Scrapbook","#f1e2e8",{layout:"scrapbook",mood:"collage",accent:"rose"}],
  ["literary","Literary","A typography-led home for essays, reading notes and long-form writing.","Literature","#eee9df",{layout:"editorial",mood:"quiet",accent:"ink"}],
  ["character-archive","Character Archive","A structured home for original characters, profiles and connected lore.","OC archive","#e6e9df",{layout:"archive",mood:"curated",accent:"sage"}],
  ["minimal-home","Minimal Home","A calm, flexible canvas with plenty of room for your own direction.","Minimal","#e8e7e3",{layout:"minimal",mood:"clean",accent:"stone"}],
  ["poem-doll","Poem Doll","A poetic personal homepage with a little poetry archive and a quiet, dreamy reading layout.","Poetry","#fff1f4",{layout:"poem-doll",mood:"poetic",accent:"rose"}],
  ["lace-picnic","Lace Picnic","A delicate diary-inspired blog with a framed masthead, sidebar and decorated entry cards.","Diary","#fff7ef",{layout:"lace-picnic",mood:"delicate",accent:"cream"}],
  ["decoden-dream","Decoden Dream","A playful maximalist homepage with rounded widgets, scrapbook panels and a bright little profile area.","Playful","#fff0f8",{layout:"decoden",mood:"maximalist",accent:"pink"}],
  ["aioi-archive","Aioi Archive","A clean, personal archive with compact navigation, a journal column and a thoughtful profile rail.","Archive","#f3f3f3",{layout:"aioi",mood:"minimal",accent:"ink"}]
].map(([template_key,name,description,category,preview_color,config])=>({template_key,name,description,category,preview_color,config}));

function toast(message) {
  const node=$("#toast");
  if(!node)return;
  node.textContent=message;
  node.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>node.classList.remove("visible"),3200);
}
function showView(name, updateHash=true, selectedTemplate="") {
  const target=$("#view-"+name);
  if(!target)return;
  $$(".page-view").forEach(view=>view.classList.toggle("active-view",view===target));
  $$(".nav-link").forEach(link=>link.classList.toggle("active",link.dataset.view===name));
  const labels={home:"Home",discover:"Discover","my-blog":"My Blog",characters:"OC Studio",stories:"Stories",playlists:"Playlists",templates:"Templates",settings:"Settings"};
  $("#current-section").textContent=labels[name]||"Home";
  $("#sidebar")?.classList.remove("open");
  $("#mobile-menu")?.setAttribute("aria-expanded","false");
  if(updateHash && location.hash!=="#"+name)history.replaceState(null,"","#"+name);
  window.scrollTo({top:0,behavior:"smooth"});
  if(name==="my-blog")renderStudio(selectedTemplate);
  if(name==="templates")renderTemplates();
  if(name==="settings")renderPlatformSettings();
  if(name==="characters")renderOCStudio();
  if(name==="playlists")renderYukouMusicStudio();
  if(name==="home"||name==="discover")loadDiscoverFeed();
  if(name==="discover")$("#discover-search")?.focus();
}
function updateAccount() {
  const display=profile?.display_name||profile?.username||user?.email?.split("@")[0]||"Your space";
  const adminLink=$("#platform-settings-link");if(adminLink)adminLink.hidden=!isPlatformAdmin;
  const accountButton=$("#account-button");
  if(accountButton){
    if(user){accountButton.classList.add("has-account");accountButton.innerHTML=profile?.avatar_url?'<img class="account-avatar-image" src="'+escapeHTML(profile.avatar_url)+'" alt="">':'<svg class="icon"><use href="#i-user"/></svg>';accountButton.setAttribute("aria-label","Open account and profile settings");accountButton.title=display;}
    else{accountButton.classList.remove("has-account");accountButton.textContent="Log in";accountButton.removeAttribute("title");accountButton.setAttribute("aria-label","Log in");}
  }
  const initial=(display[0]||"Y").toUpperCase();
  const accountName=$("#account-name");if(accountName)accountName.textContent=display;
  const accountStatus=$("#account-status");if(accountStatus)accountStatus.textContent=profile?"@"+profile.username:user?"Finish your Yukou profile":"Connect your account";
  const accountAvatar=$("#account-avatar");if(accountAvatar)accountAvatar.textContent=initial;
  const topbarAvatar=$("#topbar-avatar");if(topbarAvatar)topbarAvatar.textContent=initial;
}
function openAuth() {
  $("#auth-message").textContent="";
  $("#auth-signout").hidden=!user;
  $("#auth-email").readOnly=!!user;
  $("#auth-email").value=user?.email||"";
  $("#auth-submit").hidden=!!user;
  $("#auth-title").textContent=user?"Your account and profile":"Welcome to Yukou";
  let editor=$("#account-profile-editor");
  if(user){
    if(!editor){
      editor=document.createElement("section");editor.id="account-profile-editor";editor.className="account-profile-editor";
      editor.innerHTML='<div class="account-editor-heading"><h3>Your profile</h3><p>Manage how you appear across Yukou.</p></div><label for="profile-display-name">Display name</label><input id="profile-display-name" maxlength="60"><label for="profile-username">Username</label><input id="profile-username" minlength="3" maxlength="30"><label for="profile-bio">Bio</label><textarea id="profile-bio" rows="3" maxlength="240"></textarea><label for="profile-avatar-file">Profile picture</label><input id="profile-avatar-file" type="file" accept="image/png,image/jpeg,image/webp"><p class="form-message" id="profile-editor-message" role="status"></p><button class="button button-dark" id="save-profile" type="button">Save profile</button>';
      $("#auth-signout").before(editor);
      $("#save-profile").addEventListener("click",saveProfile);
    }
    editor.hidden=false;
    $("#profile-display-name").value=profile?.display_name||"";
    $("#profile-username").value=profile?.username||"";
    $("#profile-bio").value=profile?.bio||"";
    $("#profile-avatar-file").value="";
    let publicProfileLink=$("#public-creator-profile-link",editor);
    if(!publicProfileLink){publicProfileLink=document.createElement("a");publicProfileLink.id="public-creator-profile-link";publicProfileLink.className="button button-light";publicProfileLink.target="_blank";publicProfileLink.rel="noopener noreferrer";editor.append(publicProfileLink);}
    publicProfileLink.href="https://blogs.hrmnx.site/profile/@"+encodeURIComponent(profile?.username||"");
    publicProfileLink.textContent="View public creator profile ↗";
  }else if(editor)editor.hidden=true;
  $("#auth-dialog").showModal();
}
async function saveProfile(){
  const message=$("#profile-editor-message"),button=$("#save-profile");
  const username=$("#profile-username").value.trim().toLowerCase();
  const display_name=$("#profile-display-name").value.trim()||username;
  const bio=$("#profile-bio").value.trim();
  if(!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(username)){message.textContent="Choose a username with 3–30 letters, numbers, underscores or hyphens.";return;}
  button.disabled=true;message.textContent="Saving your profile…";
  try{
    let avatar_url=profile?.avatar_url||null;
    const file=$("#profile-avatar-file").files?.[0];
    if(file){
      if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>5*1024*1024)throw new Error("Choose a PNG, JPG or WebP image smaller than 5 MB.");
      const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
      const path=user.id+"/profile/avatar."+ext;
      const {error:uploadError}=await supabase.storage.from("website-assets").upload(path,file,{upsert:true,contentType:file.type});
      if(uploadError)throw uploadError;
      avatar_url=supabase.storage.from("website-assets").getPublicUrl(path).data.publicUrl;
    }
    const {error}=await supabase.from("yukou_profiles").upsert({user_id:user.id,username,display_name,bio,avatar_url,updated_at:new Date().toISOString()},{onConflict:"user_id"});
    if(error)throw error;
    await refreshAccount();$("#auth-dialog").close();toast("Profile updated.");
  }catch(error){message.textContent=error.code==="23505"?"That username is already taken.":error.message||"Your profile could not be saved.";}
  finally{button.disabled=false;}
}

async function loadPlatformBranding(){
  const {data}=await supabase.from("yukou_platform_settings").select("logo_url,favicon_url").eq("id",1).maybeSingle();
  platformBranding=data||{};
  const brand=$("#platform-brand");
  if(brand){
    brand.innerHTML=platformBranding.logo_url
      ? '<img class="platform-logo" src="'+escapeHTML(platformBranding.logo_url)+'" alt="Yukou">'
      : '<span class="brand-word">Yukou</span>';
  }
  let favicon=$("#platform-favicon");
  if(!favicon){favicon=document.createElement("link");favicon.id="platform-favicon";favicon.rel="icon";document.head.append(favicon);}
  if(platformBranding.favicon_url)favicon.href=platformBranding.favicon_url;
}
async function renderPlatformSettings(){
  const host=$("#platform-branding-content");if(!host)return;
  host.replaceChildren();
  if(!user){host.innerHTML='<div class="empty-state"><h2>Sign in to continue.</h2><p>Platform branding is only available to authorized administrators.</p></div>';return;}
  if(!isPlatformAdmin){host.innerHTML='<div class="empty-state"><h2>Administrator access required.</h2><p>This area is reserved for Yukou platform administrators.</p></div>';return;}
  const panel=document.createElement("section");panel.className="platform-branding-panel";
  panel.innerHTML='<h2>Yukou identity</h2><p>These assets appear across the Yukou platform and in browser tabs. They do not change individual blog branding.</p><div class="platform-branding-preview"><span>Header preview</span><div id="platform-logo-preview"></div></div><label for="platform-logo-file">Platform logo</label><input id="platform-logo-file" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"><label for="platform-favicon-file">Platform favicon</label><input id="platform-favicon-file" type="file" accept="image/png,image/jpeg,image/webp,image/x-icon,image/vnd.microsoft.icon,image/svg+xml"><p class="form-message" id="platform-branding-message" role="status"></p><button class="button button-dark" id="save-platform-branding" type="button">Save platform branding</button>';
  host.append(panel);
  const preview=$("#platform-logo-preview",panel);
  preview.innerHTML=platformBranding.logo_url?'<img class="platform-logo" src="'+escapeHTML(platformBranding.logo_url)+'" alt="Yukou">':'<strong>Yukou</strong>';
  $("#save-platform-branding",panel).addEventListener("click",async()=>{
    const button=$("#save-platform-branding",panel),message=$("#platform-branding-message",panel);
    button.disabled=true;message.textContent="Uploading platform assets…";
    try{
      const branding={...platformBranding};
      for(const [input,key,max,types] of [
        ["platform-logo-file","logo_url",5,["image/png","image/jpeg","image/webp","image/svg+xml"]],
        ["platform-favicon-file","favicon_url",1,["image/png","image/x-icon","image/vnd.microsoft.icon","image/svg+xml"]]
      ]){
        const file=$("#"+input,panel).files?.[0];if(!file)continue;
        if(!types.includes(file.type)||file.size>max*1024*1024)throw new Error(key==="logo_url"?"Choose a PNG, JPG, WebP or SVG logo under 5 MB.":"Choose a PNG, ICO or SVG favicon under 1 MB.");
        const ext=file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"")||"img";
        const path="platform/branding/"+key+"."+ext;
        const {error}=await supabase.storage.from("website-assets").upload(path,file,{upsert:true,contentType:file.type});
        if(error)throw error;
        branding[key]=supabase.storage.from("website-assets").getPublicUrl(path).data.publicUrl;
      }
      const {error}=await supabase.from("yukou_platform_settings").upsert({id:1,...branding,updated_at:new Date().toISOString()},{onConflict:"id"});
      if(error)throw error;
      platformBranding=branding;await loadPlatformBranding();message.textContent="Yukou's platform branding has been saved.";toast("Platform branding updated.");
      preview.innerHTML=branding.logo_url?'<img class="platform-logo" src="'+escapeHTML(branding.logo_url)+'" alt="Yukou">':'<strong>Yukou</strong>';
    }catch(error){message.textContent=error.message||"The platform branding could not be saved.";}
    finally{button.disabled=false;}
  });
}

async function loadTemplates() {
  const {data,error}=await supabase.from("yukou_templates").select("id,template_key,name,description,category,preview_color,config").eq("is_published",true).order("name");
  templates=[...(data||[]),...fallbackTemplates.filter(item=>!(data||[]).some(saved=>saved.template_key===item.template_key))];
  renderTemplates();
}
async function refreshAccount() {
  const {data}=await supabase.auth.getUser();
  user=data?.user||null; profile=null; blog=null;
  if(user) {
    const p=await supabase.from("yukou_profiles").select("user_id,username,display_name,bio,avatar_url").eq("user_id",user.id).maybeSingle();
    profile=p.data||null;
    const b=await supabase.from("yukou_blogs").select("id,owner_id,title,description,visibility,publication_status,template_id,website_theme").eq("owner_id",user.id).maybeSingle();
    blog=b.data||null;
  }
  const adminCheck=user?await supabase.from("yukou_platform_admins").select("user_id").eq("user_id",user.id).maybeSingle():{data:null};
  isPlatformAdmin=!!adminCheck.data;
  updateAccount();
  if($("#view-my-blog").classList.contains("active-view"))renderStudio();
  if($("#view-characters").classList.contains("active-view"))renderOCStudio();
  if($("#view-settings").classList.contains("active-view"))renderPlatformSettings();
}
function templateCard(item) {
  const card=document.createElement("article");
  card.className="template-card";
  const art=document.createElement("div"); art.className="template-art template-art-preview";
  const previews={
    "poem-doll":'<div class="preview-poem"><b>little poems</b><span>an archive of words</span><i></i><i></i></div>',
    "lace-picnic":'<div class="preview-lace"><b>my diary</b><span>────────────</span><section><i></i><i></i><i></i></section><small>notes & memories</small></div>',
    "decoden-dream":'<div class="preview-deco"><b>hello, world!</b><section><i></i><i></i><i></i></section><span>little favourites</span></div>',
    "aioi-archive":'<div class="preview-aioi"><b>index / 01</b><section><i></i><i></i><i></i></section><span>journal · archive · links</span></div>',
    "soft-journal":'<div class="preview-journal"><b>dear diary</b><span>today, and other things</span><i></i><i></i></div>',
    "independent-web":'<div class="preview-web"><b>WELCOME!</b><section><i></i><i></i><i></i></section><span>links / guestbook / about</span></div>',
    "scrapbook":'<div class="preview-scrap"><i></i><i></i><b>little collection</b><span>bits & pieces</span></div>',
    "literary":'<div class="preview-literary"><b>Collected thoughts</b><span>notes on ordinary life</span><i></i><i></i></div>',
    "character-archive":'<div class="preview-character"><b>CHARACTER INDEX</b><section><i></i><i></i><i></i></section><span>profiles & lore</span></div>',
    "minimal-home":'<div class="preview-minimal"><b>hello.</b><span>a personal website</span><i></i></div>',
    "field-notes":'<div class="preview-field"><b>Field notes</b><span>observations / 01</span><i></i><i></i></div>',
    "tiny-museum":'<div class="preview-museum"><b>Small collection</b><section><i></i><i></i><i></i></section><span>objects & stories</span></div>',
    "night-library":'<div class="preview-night"><b>Night Library</b><span>catalogue / journal</span><i></i><i></i></div>',
    "postcard-club":'<div class="preview-postcard"><b>Postcards</b><span>greetings from here</span><i></i><i></i></div>'
  };
  art.style.background=item.preview_color||"#eee8f0";
  art.innerHTML=previews[item.template_key]||'<div class="preview-journal"><b>'+escapeHTML(item.name)+'</b><span>'+escapeHTML(item.category||"personal")+'</span><i></i></div>';
  const meta=document.createElement("div"); meta.className="template-meta";
  const title=document.createElement("h3"); title.textContent=item.name;
  const category=document.createElement("span"); category.textContent=item.category;
  meta.append(title,category);
  const desc=document.createElement("p"); desc.textContent=item.description;
  card.append(art,meta,desc);
  return card;
}
function renderTemplates() {
  const gallery=$("#template-gallery"); if(!gallery)return;
  gallery.replaceChildren();
  templates.forEach(item=>{
    const card=templateCard(item);
    const button=document.createElement("button"); button.className="template-select"; button.innerHTML='Use this template <svg class="icon"><use href="#i-arrow"/></svg>';
    button.addEventListener("click",()=>showView("my-blog",true,item.template_key));
    card.append(button);gallery.append(card);
  });
}
function renderStudio(selectedKey="") {
  const host=$("#blog-studio-content"); if(!host)return;
  if(blog&&host.dataset.blog===blog.id)return;
  host.replaceChildren();
  if(!user) {
    const panel=document.createElement("div");panel.className="studio-gate";
    panel.innerHTML='<div class="studio-gate-mark">y.</div><h2>Your website starts with you.</h2><p>Create an account or sign in with your email. Yukou uses the same shared Hrmnx identity as KiKi and other connected services.</p>';
    const button=document.createElement("button");button.className="button button-dark";button.textContent="Sign in to continue →";button.addEventListener("click",openAuth);
    panel.append(button);host.append(panel);return;
  }
  if(!profile){renderProfileSetup(host);return;}
  if(!blog){renderBlogCreation(host,selectedKey);return;}
  renderDashboard(host);
}
function renderProfileSetup(host) {
  const panel=document.createElement("section");panel.className="setup-panel";
  panel.innerHTML='<h2>Make a little space for yourself.</h2><p>Your username becomes your Yukou address. Use letters, numbers, underscores and hyphens.</p>';
  const form=document.createElement("form");form.className="setup-form";
  form.innerHTML='<label for="yukou-username">Username</label><div class="username-field"><span>@</span><input id="yukou-username" name="username" minlength="3" maxlength="30" pattern="[a-zA-Z0-9][a-zA-Z0-9_-]{2,29}" autocomplete="username" placeholder="yourname" required></div><label for="yukou-display-name">Display name <span>(optional)</span></label><input id="yukou-display-name" name="display_name" maxlength="60" placeholder="What should people call you?"><p class="form-hint">Your public address will be https://blogs.hrmnx.site/@yourname.</p><button class="button button-dark" type="submit">Continue to Blog Studio →</button><p class="form-message" role="status"></p>';
  form.addEventListener("submit",async event=>{
    event.preventDefault();const values=new FormData(form);
    const username=String(values.get("username")).trim().toLowerCase();
    const display_name=String(values.get("display_name")).trim()||username;
    const button=$("button[type=submit]",form),message=$(".form-message",form);
    button.disabled=true;message.textContent="Saving your username…";
    const {error}=await supabase.from("yukou_profiles").insert({user_id:user.id,username,display_name});
    button.disabled=false;
    if(error){message.textContent=error.code==="23505"?"That username is already taken. Try another one.":error.message;return;}
    await refreshAccount();renderStudio();
  });
  panel.append(form);host.append(panel);
}
function renderBlogCreation(host,selectedKey=""){
 const panel=document.createElement("section");panel.className="setup-panel blog-create-panel";panel.innerHTML='<h2>How would you like to make it?</h2><p>Start with a ready-made design, or build a blank page with your own HTML, CSS and JavaScript. Preview before publishing.</p>';
 const form=document.createElement("form");form.className="setup-form";form.innerHTML='<label for="blog-title">Website title</label><input id="blog-title" name="title" maxlength="120" placeholder="A little corner of the internet" required><label for="blog-description">A short description <span>(optional)</span></label><textarea id="blog-description" name="description" rows="2" maxlength="240" placeholder="A few words about your website…"></textarea><div class="creation-mode-tabs"><button class="creation-mode selected" type="button" data-mode="template"><svg class="icon"><use href="#i-template"/></svg><span><strong>Use a template</strong><small>Choose a design and customize its content.</small></span></button><button class="creation-mode" type="button" data-mode="code"><svg class="icon"><use href="#i-code"/></svg><span><strong>Write your own code</strong><small>Start with a blank HTML, CSS and JS editor.</small></span></button></div><div id="creation-template-wrap"><label>Choose a template</label><div class="creation-templates" id="creation-templates"></div></div><div class="privacy-note"><strong>Private draft by default</strong><span>Your website stays private until you choose to publish it.</span></div><button class="button button-dark" type="submit">Create my website</button><p class="form-message" role="status"></p>';
 let mode="template";const choices=$("#creation-templates",form),wrap=$("#creation-template-wrap",form);
 templates.forEach(item=>{const label=document.createElement("label");label.className="creation-template-option";const radio=document.createElement("input");radio.type="radio";radio.name="template_key";radio.value=item.template_key;radio.checked=item.template_key===selectedKey||(!selectedKey&&item.template_key==="soft-journal");label.append(radio,templateCard(item));radio.addEventListener("change",()=>$$(".creation-template-option",choices).forEach(n=>n.classList.toggle("chosen",n===label)));if(radio.checked)label.classList.add("chosen");choices.append(label);});
 $$("[data-mode]",form).forEach(btn=>btn.addEventListener("click",()=>{mode=btn.dataset.mode;$$("[data-mode]",form).forEach(n=>n.classList.toggle("selected",n===btn));wrap.hidden=mode!=="template";form.querySelector('button[type="submit"]').textContent=mode==="code"?"Create blank website":"Create my website";}));
 form.addEventListener("submit",async e=>{e.preventDefault();const v=new FormData(form),title=String(v.get("title")).trim(),description=String(v.get("description")).trim(),chosen=mode==="template"?templates.find(t=>t.template_key===v.get("template_key")):null,btn=$('button[type="submit"]',form),msg=$(".form-message",form);btn.disabled=true;msg.textContent="Creating your private draft…";
 const {data:newBlog,error}=await supabase.from("yukou_blogs").insert({owner_id:user.id,title,description,visibility:"private",publication_status:"draft",template_id:chosen?.id||null,website_theme:chosen?{...chosen.config,template_key:chosen.template_key}:{mode:"code"},discovery_theme:{layout:"card",accent:chosen?.config?.accent||"ink"},comments_enabled:true}).select("id,owner_id,title,description,visibility,publication_status,template_id,website_theme").single();
 if(error){btn.disabled=false;msg.textContent=error.message;return;}
 const starter=mode==="code"?"<main class=\"welcome\">\n<h1>"+escapeHTML(title)+"</h1>\n<p>"+escapeHTML(description||"Welcome to my website.")+"</p>\n</main>":"";
 const {error:pe}=await supabase.from("yukou_blog_pages").insert({blog_id:newBlog.id,path:"/",title:"Home",page_kind:"home",editor_mode:mode==="code"?"code":"visual",content:{blocks:[{type:"hero",title,text:description||"Welcome to my little corner of the internet."}]},source_html:mode==="code"?starter:null,source_css:mode==="code"?"body{font-family:Arial,sans-serif;margin:0;padding:3rem;background:#fff;color:#171717}.welcome{max-width:760px;margin:auto}":null,source_js:"",publication_status:"draft",sort_order:0});
 if(pe){msg.textContent="Your website was created, but its homepage needs a retry: "+pe.message;btn.disabled=false;return;}blog=newBlog;host.replaceChildren();await renderDashboard(host);toast(mode==="code"?"Your blank code website is ready.":"Your template website is ready.");});
 panel.append(form);host.append(panel);
}function escapeHTML(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderVisualTemplate(page,chosen,logo){
 const layout=chosen?.config?.layout||"journal";
 const title=escapeHTML(page?.content?.blocks?.[0]?.title||page?.title||blog?.title||"My little corner");
 const intro=escapeHTML(page?.content?.blocks?.[0]?.text||blog?.description||"Welcome to my little corner of the internet.");
 const siteTitle=escapeHTML(blog?.title||"My website");
 if(layout==="poem-doll")return `<main class="site theme-poem"><header class="poem-head">${logo}<div><b>${siteTitle}</b></div><nav>home　 poems　 about　 archive</nav></header><section class="poem-intro"><h1>${title}</h1><p>${intro}</p></section><section class="poem-columns"><article><h2>little things, written down</h2><p>Some days are made of ordinary moments. This is a place to keep them.</p><blockquote>“A quiet page for the things you want to remember.”</blockquote></article><aside><b>the archive</b><p>poems · diary · fragments</p><p>currently collecting little thoughts.</p></aside></section></main>`;
 if(layout==="lace-picnic")return `<main class="site theme-lace"><header class="lace-head">${logo}<div><h1>${siteTitle}</h1><p>notes from a little corner</p></div><nav>HOME　 DIARY　 ABOUT　 LINKS</nav></header><section class="lace-layout"><aside><div class="lace-profile"><b>hello there!</b><p>${intro}</p></div><div class="lace-menu"><b>little menu</b><p>my diary</p><p>favourites</p><p>guestbook</p></div></aside><article><h2>${title}</h2><p>${intro}</p><div class="lace-entry"><b>a note to the internet</b><p>This is your own little space. Add entries, photographs, favourite links and anything you would like to keep.</p></div></article></section></main>`;
 if(layout==="decoden")return `<main class="site theme-deco"><header class="deco-head">${logo}<div><h1>${siteTitle}</h1><p>made with a little imagination</p></div></header><section class="deco-welcome"><h2>${title}</h2><p>${intro}</p></section><section class="deco-widgets"><article><b>ABOUT ME</b><p>A tiny introduction, favourite things and current obsessions.</p></article><article><b>MY DIARY</b><p>Little updates, daily notes and recent discoveries.</p></article><article><b>FAVOURITES</b><p>Music, books, websites and things worth sharing.</p></article></section></main>`;
 if(layout==="aioi")return `<main class="site theme-aioi"><header class="aioi-head">${logo}<b>${siteTitle}</b><nav>index　 journal　 about</nav></header><section class="aioi-layout"><article><h1>${title}</h1><p>${intro}</p><hr><h2>recent notes</h2><p>01　A little introduction</p><p>02　Things I have been enjoying</p><p>03　A collection of small moments</p></article><aside><b>PROFILE</b><p>A personal website and a quiet archive of things I like.</p><b>ELSEWHERE</b><p>links　archive　contact</p></aside></section></main>`;

 if(layout==="field-notes")return '<main class="site theme-field"><header>'+logo+'<b>'+siteTitle+'</b><nav>field log　 entries　 about</nav></header><section class="field-intro"><h1>'+title+'</h1><p>'+intro+'</p></section><section class="field-columns"><article><h2>Recent observations</h2><p>Keep a record of places, ideas, references and everyday discoveries.</p><blockquote>“Pay attention to what catches your eye.”</blockquote></article><aside><b>Notebook</b><p>Index / Notes / Reading list</p><hr><p>Updated whenever something is worth keeping.</p></aside></section></main>';
 if(layout==="tiny-museum")return '<main class="site theme-museum"><header>'+logo+'<b>'+siteTitle+'</b><nav>collection　 about　 index</nav></header><section class="museum-intro"><h1>'+title+'</h1><p>'+intro+'</p></section><section class="museum-grid"><article><i>01</i><b>Collected objects</b><p>Small things with stories attached.</p></article><article><i>02</i><b>Visual references</b><p>Images, colours and things to remember.</p></article><article><i>03</i><b>Field recordings</b><p>Notes from the world outside.</p></article></section></main>';
 if(layout==="night-library")return '<main class="site theme-night"><header>'+logo+'<b>'+siteTitle+'</b><nav>catalogue　 journal　 about</nav></header><section class="night-intro"><h1>'+title+'</h1><p>'+intro+'</p></section><section class="night-list"><h2>From the shelves</h2><p><span>01</span> Notes from the margins</p><p><span>02</span> A collection of fragments</p><p><span>03</span> Things read and remembered</p></section></main>';
 if(layout==="postcard-club")return '<main class="site theme-postcard"><header>'+logo+'<b>'+siteTitle+'</b><nav>postcards　 diary　 about</nav></header><section class="postcard-intro"><div><h1>'+title+'</h1><p>'+intro+'</p></div><aside>GREETINGS<br>FROM<br>MY CORNER</aside></section><section class="postcard-note"><b>A note for today</b><p>Little updates, places, favourite things and messages from wherever you happen to be.</p></section></main>';

 return `<main class="site"><header>${logo}<b>${siteTitle}</b><nav>home　 about　 archive</nav></header><section class="hero"><small>${escapeHTML(chosen?.category||"PERSONAL WEBSITE")}</small><h1>${title}</h1><p>${intro}</p></section><section class="note"><h2>hello, internet.</h2><p>This is your homepage. Add your own words, links and little discoveries.</p></section></main>`;
}
function makeWebsiteDocument(page,chosen){
 const code=page?.editor_mode==="code";
 const branding=blog?.website_theme?.branding||{};
 const favicon=branding.favicon_url?'<link rel="icon" href="'+escapeHTML(branding.favicon_url)+'">':"";
 const logo=branding.logo_url?'<img class="site-logo" src="'+escapeHTML(branding.logo_url)+'" alt="'+escapeHTML(blog?.title||"Website logo")+'">':"";
 const html=code?(page.source_html||"<main><h1>Your website</h1><p>Start writing HTML.</p></main>"):renderVisualTemplate(page,chosen,logo);
 const css=code?(page.source_css||""):`*{box-sizing:border-box}body{margin:0;padding:28px;background:${chosen?.preview_color||"#f4f1ed"};color:#262326;font:15px/1.7 Georgia,serif}.site{max-width:920px;margin:auto;border:1px solid #c9c1c5;border-radius:22px;background:#fff;padding:30px;min-height:80vh}header{display:flex;align-items:center;gap:18px;justify-content:space-between;border-bottom:1px solid #ddd;padding-bottom:15px;font:11px Arial}.site-logo{max-width:140px;max-height:58px;object-fit:contain}.hero{padding:75px 4vw 55px}.hero h1{font-size:clamp(38px,7vw,68px);line-height:1.05;font-weight:400;margin:12px 0}.hero p{max-width:570px;color:#686068}.note{border-top:1px solid #ddd;padding:25px 4vw}.note h2{font-weight:400}.theme-poem{background:#fffafa;border-color:#e4cbd2}.theme-poem .poem-intro{padding:65px 6vw 35px;text-align:center}.theme-poem h1,.theme-lace h1,.theme-deco h1,.theme-aioi h1{font-family:Georgia,serif;font-weight:400}.poem-columns{display:grid;grid-template-columns:2fr 1fr;gap:25px;padding:20px 6vw}.poem-columns aside,.poem-columns blockquote{background:#f8edf0;border-radius:16px;padding:18px}.theme-lace{background:#fffaf4;border:5px double #bca9a0}.lace-head{text-align:center;display:grid;justify-items:center;padding:24px}.lace-head h1{margin:4px}.lace-layout{display:grid;grid-template-columns:220px 1fr;gap:24px;padding:22px}.lace-layout aside>div,.lace-entry{border:1px solid #d6c5ba;border-radius:16px;padding:18px;margin-bottom:14px;background:#fff}.theme-deco{background:#fff5fb;border:3px dotted #d5a9c2;border-radius:30px}.deco-head{text-align:center;display:grid;justify-items:center;padding:28px}.deco-head h1{margin:4px}.deco-welcome{margin:12px 0;padding:25px;text-align:center;border:2px dashed #d7abc4;border-radius:24px;background:#fff}.deco-widgets{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.deco-widgets article{padding:18px;border:2px solid #e4c3d6;border-radius:20px;background:#fff;min-height:130px}.theme-aioi{background:#fff;border-color:#222}.aioi-head{border-bottom:1px solid #222;padding-bottom:18px}.aioi-layout{display:grid;grid-template-columns:2fr 1fr;gap:35px;padding:55px 3vw}.aioi-layout aside{border-left:1px solid #ddd;padding-left:22px}.aioi-layout hr{border:0;border-top:1px solid #ddd;margin:28px 0}@media(max-width:620px){.poem-columns,.lace-layout,.aioi-layout,.deco-widgets{grid-template-columns:1fr}.site{padding:18px}.aioi-layout{padding:28px 3vw}}`;
 const themedCss=css+`.theme-field{background:#f4efe4;border-color:#c8bda8}.field-intro{padding:70px 6vw 35px}.field-intro h1{font-size:clamp(38px,7vw,68px);font-weight:500}.field-columns{display:grid;grid-template-columns:2fr 1fr;gap:26px;padding:20px 6vw}.field-columns aside{background:#e8e2d4;border-radius:14px;padding:20px}.theme-museum{background:#ece9e3;border-color:#c9c4b8}.museum-intro{padding:55px 5vw 25px}.museum-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding:20px 5vw}.museum-grid article{min-height:145px;padding:18px;border:1px solid #c9c4b8;background:#f8f6f1;border-radius:12px}.museum-grid i{display:block;font-style:normal;font-size:12px;margin-bottom:24px}.theme-night{background:#292b31;color:#f5f3ee;border-color:#555}.theme-night header{border-color:#555}.night-intro{padding:75px 7vw 45px}.night-intro h1{font:400 clamp(38px,7vw,70px) Georgia,serif}.night-list{padding:25px 7vw}.night-list p{border-bottom:1px solid #555;padding:14px 0}.night-list span{color:#a6a6b0;margin-right:20px}.theme-postcard{background:#f5e9d8;border-color:#c5a98b}.postcard-intro{display:grid;grid-template-columns:1fr 150px;gap:25px;padding:60px 5vw}.postcard-intro aside{background:#d7b79a;border:1px dashed #7e6653;display:grid;place-content:center;text-align:center;transform:rotate(4deg);font-size:17px;font-weight:800;line-height:1.6}.postcard-note{margin:0 5vw 30px;padding:22px;background:#fffaf2;border:1px solid #d5c2a8;border-radius:10px}@media(max-width:620px){.field-columns,.museum-grid,.postcard-intro{grid-template-columns:1fr}}`;
 const js=(page?.source_js||"").replace(/<\/script/gi,"<\/script");
 const protection=blog?.website_theme?.right_click_protection;
 const protectionJs=protection?.enabled?'<script>(function(){var message='+JSON.stringify(String(protection.message||"Please keep my website code private. Thank you!").slice(0,500)).replace(/</g,"\\u003c")+';document.addEventListener("contextmenu",function(event){event.preventDefault();if(document.getElementById("yukou-right-click-notice"))return;var overlay=document.createElement("div");overlay.id="yukou-right-click-notice";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.style.cssText="position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;background:rgba(0,0,0,.62);font:16px/1.5 system-ui,sans-serif";var card=document.createElement("div");card.style.cssText="max-width:420px;width:100%;padding:28px;border-radius:16px;background:#fff;color:#222;box-shadow:0 18px 70px rgba(0,0,0,.28);text-align:center";var text=document.createElement("p");text.textContent=message;text.style.cssText="margin:0 0 20px;white-space:pre-wrap";var close=document.createElement("button");close.type="button";close.textContent="Close";close.style.cssText="border:0;border-radius:999px;padding:10px 22px;background:#222;color:#fff;font:inherit;cursor:pointer";close.addEventListener("click",function(){overlay.remove()});overlay.addEventListener("click",function(e){if(e.target===overlay)overlay.remove()});card.append(text,close);overlay.append(card);document.body.append(overlay);close.focus()},{capture:true});})();<\/script>':"";

 const extras=`<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${favicon}<style>${themedCss.replace(/<\/style/gi,"<\/style")}</style>`;
 if(code&&/<html[\s>]/i.test(html)){
  let doc=html;
  if(/<head[\s>]/i.test(doc))doc=doc.replace(/<head([^>]*)>/i,match=>match+extras);
  else doc=doc.replace(/<html([^>]*)>/i,match=>match+"<head>"+extras+"</head>");
  if(js)doc=/<\/body>/i.test(doc)?doc.replace(/<\/body>/i,"<script>"+js+"</script></body>"):doc+"<script>"+js+"</script>";
  return protectionJs?doc.replace(/<\/body>/i,protectionJs+"</body>"):doc;
 }
 if(code&&/<body[\s>]/i.test(html)){const doc=`<!doctype html><html lang="en"><head>${extras}<title>${escapeHTML(blog?.title||page?.title||"Yukou website")}</title></head>${html}</html>`;return js&&/<\/body>/i.test(doc)?doc.replace(/<\/body>/i,"<script>"+js+"</script></body>"):doc;}
 const result=`<!doctype html><html lang="en"><head>${extras}<title>${escapeHTML(blog?.title||page?.title||"Yukou website")}</title></head><body>${html}<script>${js}</script></body></html>`;return protectionJs?result.replace(/<\/body>/i,protectionJs+"</body>"):result;
}
function setPreviewDocument(frame,documentHtml){
 if(!frame)return;
 // Navigate through a fresh blank document before every render. Reassigning an
 // identical srcdoc directly can leave Chromium showing the previous empty frame.
 frame.onload=null;
 frame.addEventListener("load",()=>{frame.onload=null;frame.srcdoc=documentHtml;},{once:true});
 frame.srcdoc="<!doctype html><html><head><meta charset=\"utf-8\"></head><body></body></html>";
}
async function showRepositoryPreview(blogId,frame){
 const {data:files,error}=await supabase.from("yukou_blog_files").select("path,name,kind,content,storage_path").eq("blog_id",blogId).order("path");
 if(error){toast("Preview could not load: "+error.message);return;}
 const repository=files||[],index=repository.find(file=>file.path==="index.html"&&file.kind==="file");
 if(!index){toast("Add an index.html file to your repository first.");return;}
 let html=index.content||"",css=repository.filter(file=>file.kind==="file"&&/\.css$/i.test(file.name)).map(file=>file.content||"").join("\n\n"),js=repository.filter(file=>file.kind==="file"&&/\.js$/i.test(file.name)).map(file=>file.content||"").join("\n\n");
 for(const asset of repository.filter(file=>file.kind==="image"&&file.storage_path)){const url=supabase.storage.from("website-assets").getPublicUrl(asset.storage_path).data.publicUrl;for(const path of [asset.path,"./"+asset.path,"/"+asset.path,asset.name,"./"+asset.name,"/"+asset.name]){html=html.split(path).join(url);css=css.split(path).join(url);js=js.split(path).join(url);}}
 const clean=value=>String(value||"").replace(/^\.\//,"").replace(/^\//,"");
 html=html.replace(/<link\b[^>]*href=(["'])(.*?)\1[^>]*>/gi,(tag,q,href)=>repository.some(file=>file.kind==="file"&&/\.css$/i.test(file.name)&&(file.path===clean(href)||file.name===clean(href)))?"":tag);
 html=html.replace(/<script\b[^>]*src=(["'])(.*?)\1[^>]*>\s*<\/script\s*>/gi,(tag,q,src)=>repository.some(file=>file.kind==="file"&&/\.js$/i.test(file.name)&&(file.path===clean(src)||file.name===clean(src)))?"":tag);
 setPreviewDocument(frame,makeWebsiteDocument({editor_mode:"code",title:blog?.title||"My website",source_html:html,source_css:css,source_js:js},null));
}
function showWebsitePreview(page,chosen){const d=$("#preview-dialog"),f=$("#website-preview");if(!d||!f){toast("Preview is not available in this browser.");return;}f.srcdoc=makeWebsiteDocument(page,chosen);d.showModal();}
async function renderDashboard(host){
 if(!host||!user||!profile||!blog){if(host)renderStudio(host);return;}
 const dashboardBlog=blog,dashboardUserId=user.id;
 const {data:page,error:pageError}=await supabase.from("yukou_blog_pages").select("id,path,title,editor_mode,content,source_html,source_css,source_js").eq("blog_id",dashboardBlog.id).eq("path","/").maybeSingle();
 if(pageError){toast(pageError.message);return;}
 if(!user||user.id!==dashboardUserId||!blog||blog.id!==dashboardBlog.id){if(host)renderStudio(host);return;}
 const panel=document.createElement("section");panel.className="blog-dashboard";
 panel.innerHTML='<div class="blog-dashboard-top"><div><h2></h2><p class="dashboard-url"></p></div><span class="draft-pill"></span></div><section class="branding-panel"><h3>Website identity</h3><p>Logo and favicon for this blog, separate from Yukou platform branding.</p><div class="branding-fields"><label>Logo<input id="website-logo-file" type="file" accept="image/*"></label><label>Favicon<input id="website-favicon-file" type="file" accept="image/*"></label></div><p id="branding-message" class="form-message"></p></section><section class="branding-panel right-click-panel"><h3>Right-click message</h3><p>Show a custom notice when visitors right-click your published website. This discourages casual copying but cannot prevent access to source code or developer tools.</p><label class="right-click-toggle"><input id="right-click-enabled" type="checkbox"> Enable right-click notice</label><label for="right-click-message">Popup message</label><textarea id="right-click-message" rows="3" maxlength="500" placeholder="Please keep my website code private. Thank you!"></textarea><p id="right-click-status" class="form-message" role="status"></p><button class="button button-light" id="save-right-click" type="button">Save right-click settings</button></section><div class="dashboard-actions"><button class="button button-dark" id="publish-blog" type="button"></button><button class="button button-light" id="open-preview" type="button">Preview website</button><button class="button button-dark" id="open-blog-desktop" type="button">Open blog desktop</button></div><p class="dashboard-note">Manage your blog as a repository of pages, styles, scripts, folders and images.</p>';
 const chosen=templates.find(t=>t.id===dashboardBlog.template_id)||templates.find(t=>t.template_key===dashboardBlog.website_theme?.template_key)||null;
 $("h2",panel).textContent=blog.title;$(".dashboard-url",panel).textContent="https://blogs.hrmnx.site/@"+profile.username;$(".draft-pill",panel).textContent=blog.publication_status==="published"?"Published":"Private draft";
 $("#publish-blog",panel).textContent=blog.publication_status==="published"?"Make website private":"Publish website";$("#publish-blog",panel).addEventListener("click",()=>setPublication(blog.publication_status!=="published"));
 $("#open-preview",panel).addEventListener("click",async()=>{const d=$("#preview-dialog"),f=$("#website-preview");if(!d||!f){toast("Preview is not available in this browser.");return;}await showRepositoryPreview(dashboardBlog.id,f);d.showModal();});
 $("#open-blog-desktop",panel).addEventListener("click",()=>openBlogDesktop(page));
 const rightClickConfig=dashboardBlog.website_theme?.right_click_protection||{};
 $("#right-click-enabled",panel).checked=!!rightClickConfig.enabled;
 $("#right-click-message",panel).value=rightClickConfig.message||"Please keep my website code private. Thank you!";
 $("#save-right-click",panel).addEventListener("click",async()=>{
  const button=$("#save-right-click",panel),status=$("#right-click-status",panel);
  button.disabled=true;status.textContent="Saving…";
  const theme={...(dashboardBlog.website_theme||{}),right_click_protection:{enabled:$("#right-click-enabled",panel).checked,message:$("#right-click-message",panel).value.trim().slice(0,500)||"Please keep my website code private. Thank you!"}};
  const saved=await supabase.from("yukou_blogs").update({website_theme:theme}).eq("id",dashboardBlog.id).eq("owner_id",dashboardUserId);
  if(saved.error){status.textContent=saved.error.message;button.disabled=false;return;}
  dashboardBlog.website_theme=theme;blog.website_theme=theme;
  const cssStarter=`/* Yukou right-click notice
   * Customize these styles to match your website.
   */
.yukou-right-click-overlay{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;background:rgba(0,0,0,.62);font:16px/1.5 system-ui,sans-serif}
.yukou-right-click-card{max-width:420px;width:100%;padding:28px;border-radius:16px;background:#fff;color:#222;box-shadow:0 18px 70px rgba(0,0,0,.28);text-align:center}
.yukou-right-click-message{margin:0 0 20px;white-space:pre-wrap}
.yukou-right-click-close{border:0;border-radius:999px;padding:10px 22px;background:#222;color:#fff;font:inherit;cursor:pointer}
.yukou-right-click-close:hover{opacity:.82}
`;
  const existingCss=await supabase.from("yukou_blog_files").select("id").eq("blog_id",dashboardBlog.id).eq("path","right-click.css").maybeSingle();
  if(!existingCss.data){
   const created=await supabase.from("yukou_blog_files").insert({blog_id:dashboardBlog.id,path:"right-click.css",name:"right-click.css",kind:"file",content:cssStarter});
   if(created.error){status.textContent="Settings saved, but right-click.css could not be created: "+created.error.message;button.disabled=false;return;}
  }
  status.textContent="Right-click settings saved. Edit right-click.css in Blog Desktop to customize the popup.";
  button.disabled=false;
 });
 const msg=$("#branding-message",panel);
 for(const [input,key] of [["website-logo-file","logo_url"],["website-favicon-file","favicon_url"]])$("#"+input,panel).addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;const path=user.id+"/"+blog.id+"/"+key+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
  const {error}=await supabase.storage.from("website-assets").upload(path,file,{upsert:true,contentType:file.type});if(error){msg.textContent=error.message;return;}
  const theme={...(blog.website_theme||{}),branding:{...(blog.website_theme?.branding||{}),[key]:supabase.storage.from("website-assets").getPublicUrl(path).data.publicUrl}};
  const saved=await supabase.from("yukou_blogs").update({website_theme:theme}).eq("id",blog.id).eq("owner_id",user.id);if(saved.error){msg.textContent=saved.error.message;return;}blog.website_theme=theme;msg.textContent="Saved.";
 });
 await renderPostManager(panel,dashboardBlog.id);if(!user||user.id!==dashboardUserId||blog?.id!==dashboardBlog.id)return;host.replaceChildren(panel);host.dataset.blog=dashboardBlog.id;
}
async function openBlogDesktop(homePage){
 let {data:items,error}=await supabase.from("yukou_blog_files").select("id,path,name,kind,content,storage_path").eq("blog_id",blog.id).order("path");
 if(error){toast(error.message);return;}
 if(!items?.some(x=>x.path==="index.html")||!items?.some(x=>x.path==="style.css")){
  const defaults=[{blog_id:blog.id,path:"index.html",name:"index.html",kind:"file",content:"<!doctype html>\n<html>\n<head>\n  <meta charset=\"utf-8\">\n  <link rel=\"stylesheet\" href=\"style.css\">\n  <title>"+blog.title+"</title>\n</head>\n<body>\n  <main><h1>"+blog.title+"</h1><p>"+(blog.description||"Welcome to my blog.")+"</p></main>\n</body>\n</html>"},{blog_id:blog.id,path:"style.css",name:"style.css",kind:"file",content:"body {\n  margin: 0;\n  padding: 3rem;\n  font-family: sans-serif;\n  color: #171717;\n  background: #fff;\n}\n\nmain { max-width: 760px; margin: auto; }"},{blog_id:blog.id,path:"script.js",name:"script.js",kind:"file",content:"// Your blog JavaScript"}];
  const seeded=await supabase.from("yukou_blog_files").upsert(defaults,{onConflict:"blog_id,path"});if(seeded.error){toast(seeded.error.message);return;}
  const again=await supabase.from("yukou_blog_files").select("id,path,name,kind,content,storage_path").eq("blog_id",blog.id).order("path");items=again.data||[];
 }
 document.getElementById("yukou-desktop")?.remove();
 const desk=document.createElement("section");desk.id="yukou-desktop";desk.className="yukou-desktop";
 desk.innerHTML='<header class="yd-top"><button class="yd-back" type="button">← Back to blog</button><strong>Yukou / '+escapeHTML(blog.title)+'</strong><span id="yd-save-state">Saved</span></header><div class="yd-shell"><aside class="yd-sidebar"><h3>Repository</h3><div id="yd-tree"></div><div class="yd-tools"><button id="yd-new-file" type="button">＋ New file</button><button id="yd-new-folder" type="button">＋ New folder</button><label>＋ Import images<input id="yd-images" type="file" accept="image/*" multiple hidden></label></div></aside><main class="yd-main"><nav class="yd-workspace-tabs" aria-label="Workspace view"><button type="button" class="yd-workspace-tab active" id="yd-code-tab" aria-selected="true">Code editor</button><button type="button" class="yd-workspace-tab" id="yd-preview-tab" aria-selected="false">Preview</button></nav><div class="yd-empty" id="yd-empty"><h2>Your blog repository</h2><p>Select a file to edit or create a new one.</p></div><section id="yd-editor" class="yd-editor" hidden><div class="yd-filebar"><b id="yd-filename"></b><span id="yd-language"></span></div><div class="yd-code-wrap"><textarea id="yd-code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div><footer><span id="yd-status">Saved</span><button class="button button-dark" id="yd-save" type="button">Save file</button></footer></section><iframe id="yd-preview-frame" class="yd-preview-frame" title="Live blog preview" sandbox="allow-scripts" hidden></iframe></main></div>';
 document.body.append(desk);
 let active=null,activeFolder="",dirty=false;
 const tree=$("#yd-tree",desk),code=$("#yd-code",desk),status=$("#yd-status",desk),saveState=$("#yd-save-state",desk),previewFrame=$("#yd-preview-frame",desk),codeTab=$("#yd-code-tab",desk),previewTab=$("#yd-preview-tab",desk);
 const lang=name=>({html:"HTML",css:"CSS",js:"JavaScript",json:"JSON",md:"Markdown"}[(String(name||"").split(".").pop()||"").toLowerCase()]||"Text");
  function draw(){
   tree.replaceChildren();
   items.forEach(file=>{
    const row=document.createElement("div");
    row.className="yd-file-row";
    const open=document.createElement("button");
    open.type="button";
    open.className="yd-file";
    open.textContent=(file.kind==="folder"?"▸ ":"")+file.name;
    open.style.paddingLeft=(12+Math.max(0,file.path.split("/").length-1)*15)+"px";
    open.addEventListener("click",()=>{
     if(file.kind==="folder"){
      activeFolder=file.path+"/";
      tree.querySelectorAll(".yd-file").forEach(node=>node.classList.remove("active"));
      open.classList.add("active");
      saveState.textContent="Folder: "+file.path;
      return;
     }
     activeFolder=file.path.includes("/")?file.path.split("/").slice(0,-1).join("/")+"/":"";
     active=file;
     $("#yd-empty",desk).hidden=true;
     $("#yd-editor",desk).hidden=false;
     $("#yd-filename",desk).textContent=file.path;
     $("#yd-language",desk).textContent=lang(file.name);
     code.value=file.content||"";
     dirty=false;
     status.textContent="Saved";
     saveState.textContent="Saved";
     draw();
    });
    if(active?.id===file.id)open.classList.add("active");
    const actions=document.createElement("div");
    actions.className="yd-file-actions";
    const rename=document.createElement("button");
    rename.type="button";
    rename.className="yd-file-action";
    rename.textContent="Rename";
    rename.setAttribute("aria-label","Rename "+file.name);
    rename.addEventListener("click",event=>{event.stopPropagation();renameEntry(file);});
    const remove=document.createElement("button");
    remove.type="button";
    remove.className="yd-file-action yd-file-delete";
    remove.textContent="Delete";
    remove.setAttribute("aria-label","Delete "+file.name);
    remove.addEventListener("click",event=>{event.stopPropagation();deleteEntry(file);});
    actions.append(rename,remove);
    row.append(open,actions);
    tree.append(row);
   });
  }
 async function save(){if(!active)return;const r=await supabase.from("yukou_blog_files").update({content:code.value,updated_at:new Date().toISOString()}).eq("id",active.id).eq("blog_id",blog.id);if(r.error){status.textContent=r.error.message;return;}active.content=code.value;dirty=false;status.textContent="Saved";saveState.textContent="Saved";}
 code.addEventListener("input",()=>{dirty=true;status.textContent="Unsaved changes";saveState.textContent="Unsaved changes";});
 $("#yd-save",desk).addEventListener("click",save);function setWorkspaceView(view){const showPreview=view==="preview";codeTab.classList.toggle("active",!showPreview);previewTab.classList.toggle("active",showPreview);codeTab.setAttribute("aria-selected",String(!showPreview));previewTab.setAttribute("aria-selected",String(showPreview));$("#yd-editor",desk).hidden=showPreview||!active;$("#yd-empty",desk).hidden=showPreview||!!active;previewFrame.hidden=!showPreview;if(showPreview)renderRepositoryPreview();}
 function renderRepositoryPreview(){const repository=items.map(file=>({...file,content:active?.id===file.id?code.value:file.content}));const index=repository.find(file=>file.path==="index.html"&&file.kind==="file");if(!index){setPreviewDocument(previewFrame,"<p style='font:16px sans-serif;padding:24px'>Create an index.html file to preview your website.</p>");return;}let html=index.content||"",css=repository.filter(file=>file.kind==="file"&&/\.css$/i.test(file.name)).map(file=>file.content||"").join("\n\n"),js=repository.filter(file=>file.kind==="file"&&/\.js$/i.test(file.name)).map(file=>file.content||"").join("\n\n");for(const asset of repository.filter(file=>file.kind==="image"&&file.storage_path)){const url=supabase.storage.from("website-assets").getPublicUrl(asset.storage_path).data.publicUrl;for(const path of [asset.path,"./"+asset.path,"/"+asset.path,asset.name,"./"+asset.name,"/"+asset.name]){html=html.split(path).join(url);css=css.split(path).join(url);js=js.split(path).join(url);}}const clean=value=>String(value||"").replace(/^\.\//,"").replace(/^\//,"");html=html.replace(/<link\b[^>]*href=(["'])(.*?)\1[^>]*>/gi,(tag,q,href)=>repository.some(file=>file.kind==="file"&&/\.css$/i.test(file.name)&&(file.path===clean(href)||file.name===clean(href)))?"":tag);html=html.replace(/<script\b[^>]*src=(["'])(.*?)\1[^>]*>\s*<\/script\s*>/gi,(tag,q,src)=>repository.some(file=>file.kind==="file"&&/\.js$/i.test(file.name)&&(file.path===clean(src)||file.name===clean(src)))?"":tag);setPreviewDocument(previewFrame,makeWebsiteDocument({editor_mode:"code",title:blog.title,source_html:html,source_css:css,source_js:js},null));}
 codeTab.addEventListener("click",()=>setWorkspaceView("code"));previewTab.addEventListener("click",()=>setWorkspaceView("preview"));
 
 async function renameEntry(file){if(dirty){await save();if(dirty)return;}const nextName=prompt("New name",file.name);if(nextName===null)return;const clean=nextName.trim().split(/[\/]/).pop();if(!clean||clean===file.name)return;const oldPath=file.path,newPath=oldPath.includes("/")?oldPath.slice(0,oldPath.lastIndexOf("/")+1)+clean:clean;const affected=file.kind==="folder"?items.filter(item=>item.path===oldPath||item.path.startsWith(oldPath+"/")):[file];const changes=affected.map(item=>({item,path:item.path===oldPath?newPath:newPath+item.path.slice(oldPath.length),name:item.id===file.id?clean:(item.path===oldPath?clean:item.name)}));for(const change of changes){if(items.some(item=>!affected.some(a=>a.id===item.id)&&item.path===change.path)){toast("A file or folder with that name already exists.");return;}}if(file.kind==="image"&&file.storage_path){const nextStorage=file.storage_path.slice(0,file.storage_path.lastIndexOf("/")+1)+clean.replace(/[^a-zA-Z0-9._-]/g,"-");const moved=await supabase.storage.from("website-assets").move(file.storage_path,nextStorage);if(moved.error){toast("Image rename failed: "+moved.error.message);return;}file.storage_path=nextStorage;}for(const change of changes){const result=await supabase.from("yukou_blog_files").update({path:change.path,name:change.name,storage_path:change.item.storage_path,updated_at:new Date().toISOString()}).eq("id",change.item.id).eq("blog_id",blog.id);if(result.error){toast("Rename partly completed: "+result.error.message);return;}change.item.path=change.path;change.item.name=change.name;}if(active&&affected.some(item=>item.id===active.id)){$("#yd-filename",desk).textContent=active.path;$("#yd-language",desk).textContent=lang(active.name);}draw();toast("Renamed successfully.");}
 async function deleteEntry(file){if(dirty){await save();if(dirty)return;}const affected=file.kind==="folder"?items.filter(item=>item.path===file.path||item.path.startsWith(file.path+"/")):[file];const label=file.kind==="folder"?"this folder and its contents":file.name;if(!confirm("Delete "+label+"? This cannot be undone."))return;const storagePaths=affected.filter(item=>item.kind==="image"&&item.storage_path).map(item=>item.storage_path);if(storagePaths.length){const removed=await supabase.storage.from("website-assets").remove(storagePaths);if(removed.error){toast("Could not remove stored images: "+removed.error.message);return;}}const ids=affected.map(item=>item.id);const result=await supabase.from("yukou_blog_files").delete().in("id",ids).eq("blog_id",blog.id);if(result.error){toast("Delete failed: "+result.error.message);return;}if(active&&ids.includes(active.id)){active=null;$("#yd-editor",desk).hidden=true;$("#yd-empty",desk).hidden=false;code.value="";dirty=false;}items=items.filter(item=>!ids.includes(item.id));draw();toast("Deleted successfully.");}
 async function add(kind){const name=prompt(kind==="folder"?"Folder name":"File name, e.g. about.html");if(!name)return;const clean=name.trim().split("/").pop();if(!clean)return;const path=activeFolder+clean;const row={blog_id:blog.id,path,name:clean,kind,content:kind==="file"?(clean.endsWith(".html")?"<!doctype html>\n<html>\n<body>\n  <h1>"+clean+"</h1>\n</body>\n</html>":clean.endsWith(".css")?"/* Yukou styles */":"// Yukou file"):""};const r=await supabase.from("yukou_blog_files").insert(row).select("id,path,name,kind,content,storage_path").single();if(r.error){toast(r.error.message);return;}items.push(r.data);draw();}
 $("#yd-new-file",desk).addEventListener("click",()=>add("file"));$("#yd-new-folder",desk).addEventListener("click",()=>add("folder"));
 $("#yd-images",desk).addEventListener("change",async e=>{for(const file of [...(e.target.files||[])]){if(!file.type.startsWith("image/")||file.size>12*1024*1024){toast("Images must be under 12 MB.");continue;}let filename=file.name;try{if(/^https?:\/\//i.test(filename))filename=new URL(filename).pathname.split("/").pop()||"image";}catch{}filename=decodeURIComponent(filename).split(/[\/]/).pop().replace(/[^a-zA-Z0-9._-]/g,"-").replace(/^-+|-+$/g,"")||"image";const path=user.id+"/"+blog.id+"/repository/"+Date.now()+"-"+filename;const up=await supabase.storage.from("website-assets").upload(path,file,{upsert:false,contentType:file.type});if(up.error){toast(up.error.message);continue;}const r=await supabase.from("yukou_blog_files").insert({blog_id:blog.id,path:activeFolder+"assets/"+filename,name:filename,kind:"image",storage_path:path}).select("id,path,name,kind,content,storage_path").single();if(!r.error)items.push(r.data);else{await supabase.storage.from("website-assets").remove([path]);toast(r.error.message);}}draw();e.target.value="";});
 $(".yd-back",desk).addEventListener("click",async()=>{if(dirty)await save();desk.remove();});draw();const first=items.find(x=>x.path==="index.html");if(first)tree.querySelectorAll(".yd-file").forEach((el,i)=>{if(items[i]?.id===first.id)el.click();});
}
async function setPublication(makePublic) {
  if(makePublic&&!confirm("Publish this website publicly? Anyone will be able to visit blogs.hrmnx.site/@"+profile.username+"."))return;
  const status=makePublic?"published":"draft";
  if(makePublic) {
    const {data:home,error:homeError}=await supabase.from("yukou_blog_pages").select("id").eq("blog_id",blog.id).eq("path","/").maybeSingle();
    if(homeError){toast(homeError.message);return;}
    if(!home) {
      const {error:createError}=await supabase.from("yukou_blog_pages").insert({
        blog_id:blog.id,path:"/",title:"Home",page_kind:"home",editor_mode:"visual",
        content:{blocks:[{type:"hero",title:blog.title,text:blog.description||"Welcome to my little corner of the internet."}]},
        publication_status:"draft",sort_order:0
      });
      if(createError){toast("Your home page could not be prepared: "+createError.message);return;}
    }
    const {error:pageError}=await supabase.from("yukou_blog_pages").update({
      publication_status:"published",published_at:new Date().toISOString()
    }).eq("blog_id",blog.id);
    if(pageError){toast("Your home page could not be published: "+pageError.message);return;}
  }
  const {error}=await supabase.from("yukou_blogs").update({
    publication_status:status,visibility:makePublic?"public":"private",published_at:makePublic?new Date().toISOString():null
  }).eq("id",blog.id).eq("owner_id",user.id);
  if(error){toast(error.message);return;}
  if(!makePublic) {
    const {error:pageError}=await supabase.from("yukou_blog_pages").update({
      publication_status:"draft",published_at:null
    }).eq("blog_id",blog.id);
    if(pageError){toast("Website is private, but the page status needs attention: "+pageError.message);return;}
  }
  await refreshAccount();toast(makePublic?"Your website is now public.":"Your website is private again.");
}
async function renderPublicBlog(username){
 document.body.classList.add("public-blog-mode");const main=$(".main-content");main.innerHTML='<div class="public-blog-loading">Opening this Yukou website…</div>';
 const {data:owner}=await supabase.from("yukou_profiles").select("user_id,username,display_name,bio").eq("username",username).maybeSingle();
 if(!owner){main.innerHTML='<section class="public-blog-error"><h1>This little corner could not be found.</h1><p>The username may not exist, or the website is not public yet.</p><a href="/">Back to Yukou</a></section>';return;}
 const {data:b}=await supabase.from("yukou_blogs").select("id,title,description,template_id,website_theme").eq("owner_id",owner.user_id).eq("visibility","public").eq("publication_status","published").maybeSingle();
 if(!b){main.innerHTML='<section class="public-blog-error"><h1>This website is not public yet.</h1><p>Come back when its owner has published it.</p><a href="/">Back to Yukou</a></section>';return;}blog=b;
 const {data:files,error:filesError}=await supabase.from("yukou_blog_files").select("path,name,kind,content,storage_path").eq("blog_id",b.id).order("path");
 if(filesError){main.innerHTML='<section class="public-blog-error"><h1>This website could not be loaded.</h1><p>The blog repository could not be read. Please try again later.</p><a href="/">Back to Yukou</a></section>';console.error("Yukou repository load failed:",filesError);return;}
 const repository=files||[],indexFile=repository.find(file=>file.path==="index.html"&&file.kind==="file");
 const {data:page}=await supabase.from("yukou_blog_pages").select("id,title,editor_mode,content,source_html,source_css,source_js").eq("blog_id",b.id).eq("path","/").eq("publication_status","published").maybeSingle();
 const {data:chosen}=b.template_id?await supabase.from("yukou_templates").select("name,category,preview_color,config").eq("id",b.template_id).maybeSingle():{data:null};
 const {data:posts}=await supabase.from("yukou_blog_posts").select("title,excerpt,content,published_at").eq("blog_id",b.id).eq("publication_status","published").order("published_at",{ascending:false}).limit(20);
 const frame=document.createElement("iframe");frame.className="public-blog-frame";frame.title=b.title;frame.setAttribute("sandbox","allow-scripts");
 const postMarkup=(posts||[]).map(post=>'<article class="yukou-public-post"><h2>'+escapeHTML(post.title)+'</h2><p>'+escapeHTML(post.excerpt||"")+'</p><div>'+escapeHTML((post.content?.blocks||[]).map(block=>block.text||"").join("\n\n")).replace(/\n/g,"<br>")+'</div></article>').join("");
 const postStyles='<style>.yukou-public-post{max-width:760px;margin:26px auto;padding:24px;border:1px solid #ddd;border-radius:16px;background:#fff;color:#222;font:15px/1.7 Georgia,serif}.yukou-public-post h2{margin-top:0;font-size:26px}.yukou-public-post p{color:#666}</style>';
 let pageToRender=page||{editor_mode:"visual"};
 if(indexFile){
  let html=indexFile.content||"";
  let css=repository.filter(file=>file.kind==="file"&&/\.css$/i.test(file.name)).map(file=>file.content||"").join("\n\n");
  let js=repository.filter(file=>file.kind==="file"&&/\.js$/i.test(file.name)).map(file=>file.content||"").join("\n\n");
  for(const asset of repository.filter(file=>file.kind==="image"&&file.storage_path)){
   const publicUrl=supabase.storage.from("website-assets").getPublicUrl(asset.storage_path).data.publicUrl;
   for(const assetPath of [asset.path,"./"+asset.path,"/"+asset.path,asset.name,"./"+asset.name,"/"+asset.name]){
    html=html.split(assetPath).join(publicUrl);
    css=css.split(assetPath).join(publicUrl);
    js=js.split(assetPath).join(publicUrl);
   }
  }
  const localPath=value=>String(value||"").replace(/^\.\//,"").replace(/^\//,"");
  html=html.replace(/<link\b[^>]*href=(["'])(.*?)\1[^>]*>/gi,(tag,q,href)=>repository.some(file=>file.kind==="file"&&/\.css$/i.test(file.name)&&(file.path===localPath(href)||file.name===localPath(href)))?"":tag);
  html=html.replace(/<script\b[^>]*src=(["'])(.*?)\1[^>]*>\s*<\/script\s*>/gi,(tag,q,src)=>repository.some(file=>file.kind==="file"&&/\.js$/i.test(file.name)&&(file.path===localPath(src)||file.name===localPath(src)))?"":tag);
  pageToRender={editor_mode:"code",title:b.title,source_html:html,source_css:css,source_js:js};
 }
 let documentHtml=makeWebsiteDocument(pageToRender,chosen);
 if(!indexFile&&postMarkup)documentHtml=documentHtml.replace("</body>",postStyles+'<section class="yukou-posts">'+postMarkup+'</section></body>');
 setPreviewDocument(frame,documentHtml);main.replaceChildren(frame);
}
async function loadDiscoverFeed(){
 const targets=[$("#discover-blog-feed"),$("#discover-all-feed")].filter(Boolean);if(!targets.length)return;
 const {data:blogs,error}=await supabase.from("yukou_blogs").select("id,title,description,owner_id,published_at").eq("visibility","public").eq("publication_status","published").order("published_at",{ascending:false}).limit(12);const cards=[];
 if(!error&&blogs?.length){const ids=[...new Set(blogs.map(x=>x.owner_id))];const {data:profiles}=await supabase.from("yukou_profiles").select("user_id,username,display_name,avatar_url").in("user_id",ids);const map=new Map((profiles||[]).map(x=>[x.user_id,x]));
 for(const item of blogs){const author=map.get(item.owner_id);if(!author)continue;const {count:posts}=await supabase.from("yukou_blog_posts").select("id",{count:"exact",head:true}).eq("blog_id",item.id).eq("publication_status","published");const {count:comments}=await supabase.from("yukou_comments").select("id",{count:"exact",head:true}).eq("blog_id",item.id).eq("moderation_status","approved");const card=document.createElement("a");card.className="blog-feed-card";card.href="https://blogs.hrmnx.site/@"+author.username;card.dataset.search=(item.title+" "+item.description+" "+author.username+" "+(author.display_name||"")).toLowerCase();const avatar=document.createElement("span");avatar.className="feed-avatar";if(author.avatar_url){const img=document.createElement("img");img.src=author.avatar_url;img.alt="";avatar.append(img);}else avatar.textContent=(author.display_name||author.username||"Y")[0].toUpperCase();const copy=document.createElement("div");copy.className="feed-copy";const by=document.createElement("div");by.className="feed-byline";by.textContent="by @"+author.username;const title=document.createElement("h3");title.textContent=item.title;const desc=document.createElement("p");desc.textContent=item.description||"A little corner of the internet.";const stats=document.createElement("div");stats.className="feed-stats";stats.innerHTML='<span class="feed-stat"><svg class="icon"><use href="#i-book"/></svg>'+(posts||0)+' posts</span><span class="feed-stat"><svg class="icon"><use href="#i-comment"/></svg>'+(comments||0)+' comments</span>';copy.append(by,title,desc,stats);const tag=document.createElement("span");tag.className="feed-tag";tag.textContent="BLOG";card.append(avatar,copy,tag);cards.push(card);}}
 const draw=(target,query="")=>{if(!target)return;const visible=cards.filter(card=>card.dataset.search.includes(query.toLowerCase().trim()));target.replaceChildren();if(visible.length)visible.forEach(card=>target.append(card.cloneNode(true)));else{const empty=document.createElement("div");empty.className="feed-empty";empty.innerHTML=query?'<strong>No matching blogs yet.</strong><span>Try another title or creator name.</span>':'<svg class="icon"><use href="#i-star"/></svg><strong>Good things take time.</strong><span>Public blogs will appear here as people make their corners.</span>';target.append(empty);}};targets.forEach(target=>draw(target));const search=$("#discover-search");if(search&&!search.dataset.wired){search.dataset.wired="true";search.addEventListener("input",()=>draw($("#discover-all-feed"),search.value));}
}
function yukouSlug(value){return String(value||"").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,100)||"untitled";}


async function renderOCStudio(){
 const host=$("#oc-studio-content");if(!host)return;
 if(user&&host.dataset.owner===user.id)return;
 host.replaceChildren();
 if(!user){const gate=document.createElement("div");gate.className="studio-gate";gate.innerHTML="<h2>Your characters start here.</h2><p>Sign in to create characters and universes. New work is private until you choose to publish it.</p>";const b=document.createElement("button");b.className="button button-dark";b.textContent="Sign in to continue";b.addEventListener("click",openAuth);gate.append(b);host.append(gate);return;}
 const heading=document.createElement("div");heading.className="oc-studio-heading";heading.innerHTML="<h2>Your creative worlds</h2><p>Make a universe, add characters, and connect the people who belong in it.</p>";host.append(heading);
 const workspace=document.createElement("div");workspace.className="oc-workspace";host.append(workspace);
 const up=document.createElement("section");up.className="oc-panel";up.innerHTML='<div class="oc-panel-heading"><h3>Universes</h3><span class="oc-count" id="universe-count">0</span></div><form id="universe-form" class="oc-form"><label>Universe name<input name="title" maxlength="100" placeholder="The world you are building" required></label><label>Short description<textarea name="description" rows="2" maxlength="500" placeholder="What kind of world is this?"></textarea></label><label>Visibility<select name="visibility"><option value="private">Private</option><option value="unlisted">Unlisted</option><option value="public">Public</option></select></label><label>Publication<select name="publication_status"><option value="draft">Draft</option><option value="published">Published</option></select></label><button class="button button-dark" type="submit">Create universe</button><p class="form-message" role="status"></p></form><div class="oc-list" id="universe-list"></div>';
 const cp=document.createElement("section");cp.className="oc-panel";cp.innerHTML='<div class="oc-panel-heading"><h3>Characters</h3><span class="oc-count" id="character-count">0</span></div><form id="character-form" class="oc-form"><label>Character name<input name="display_name" maxlength="100" placeholder="A character name" required></label><div class="oc-form-row"><label>Pronouns<input name="pronouns" maxlength="60" placeholder="Optional"></label><label>Age / age range<input name="age_label" maxlength="40" placeholder="Optional"></label></div><label>Short introduction<textarea name="summary" rows="2" maxlength="500" placeholder="A few words about them"></textarea></label><label>Personality<textarea name="personality" rows="2" maxlength="2000" placeholder="Traits, habits and mannerisms"></textarea></label><label>Backstory<textarea name="backstory" rows="4" maxlength="8000" placeholder="Their history and important details"></textarea></label><label>Belongs to<select name="universe_id" id="character-universe"><option value="">No universe yet</option></select></label><label>Visibility<select name="visibility"><option value="private">Private</option><option value="unlisted">Unlisted</option><option value="public">Public</option></select></label><label>Publication<select name="publication_status"><option value="draft">Draft</option><option value="published">Published</option></select></label><button class="button button-dark" type="submit">Create character</button><p class="form-message" role="status"></p></form><div class="oc-list" id="character-list"></div>';
 workspace.append(up,cp);
 const rp=document.createElement("section");rp.className="oc-panel oc-relationships";rp.innerHTML='<div class="oc-panel-heading"><h3>Relationships</h3></div><form id="relationship-form" class="oc-form"><div class="oc-form-row"><label>Character<select name="source_character_id" required></select></label><label>Related character<select name="target_character_id" required></select></label></div><label>Relationship<input name="label" maxlength="80" placeholder="Sibling, friend, rival…" required></label><label>Notes<textarea name="description" rows="2" maxlength="1000" placeholder="Optional context"></textarea></label><button class="button button-light" type="submit">Connect characters</button><p class="form-message" role="status"></p></form><div class="oc-list" id="relationship-list"></div>';host.append(rp);
 let universes=[],characters=[],artworks=[];
 const load=async()=>{
  const results=await Promise.all([
   supabase.from("yukou_universes").select("id,title,description,visibility,publication_status").eq("owner_id",user.id).order("created_at",{ascending:false}),
   supabase.from("yukou_characters").select("id,display_name,pronouns,age_label,summary,personality,backstory,visibility,publication_status").eq("owner_id",user.id).order("created_at",{ascending:false}),
   supabase.from("yukou_character_relationships").select("id,source_character_id,target_character_id,label,description").eq("owner_id",user.id),
   supabase.from("yukou_universe_characters").select("universe_id,character_id").eq("owner_id",user.id),
   supabase.from("yukou_character_artworks").select("id,character_id,label,artwork_type,image_url,storage_path,sort_order").eq("owner_id",user.id).order("sort_order").order("created_at")
  ]);
  const error=results.find(x=>x.error)?.error;if(error){const notice=document.createElement("p");notice.className="form-message";notice.textContent="OC Studio database setup is not ready yet: "+error.message;host.append(notice);return;}
  universes=results[0].data||[];characters=results[1].data||[];artworks=results[4].data||[];
  $("#universe-count",up).textContent=universes.length;$("#character-count",cp).textContent=characters.length;
  const ul=$("#universe-list",up);ul.replaceChildren();
  universes.forEach(item=>{const card=document.createElement("article");card.className="oc-list-card";const title=document.createElement("strong"),desc=document.createElement("p"),meta=document.createElement("span");title.textContent=item.title;desc.textContent=item.description||"A universe in progress.";meta.textContent=item.visibility+" · "+item.publication_status+" · "+results[3].data.filter(link=>link.universe_id===item.id).length+" characters";card.append(title,desc,meta);ul.append(card);});
  const cl=$("#character-list",cp);cl.replaceChildren();
  characters.forEach(item=>{const card=document.createElement("article");card.className="oc-list-card";const title=document.createElement("strong"),desc=document.createElement("p"),meta=document.createElement("span");title.textContent=item.display_name;desc.textContent=item.summary||item.personality||item.backstory||"A new character profile.";meta.textContent=[item.pronouns,item.age_label,item.visibility,item.publication_status].filter(Boolean).join(" · ");card.append(title,desc,meta);const gallery=document.createElement("div");gallery.className="oc-artwork-grid";artworks.filter(a=>a.character_id===item.id).forEach(a=>{const tile=document.createElement("figure");tile.className="oc-artwork-tile";const img=document.createElement("img");img.src=a.image_url;img.alt=a.label||item.display_name+" artwork";const caption=document.createElement("figcaption");caption.textContent=(a.label||"Untitled")+" · "+a.artwork_type.replaceAll("_"," ");const remove=document.createElement("button");remove.type="button";remove.className="button button-light";remove.textContent="Remove";remove.onclick=async()=>{if(!confirm("Remove this artwork?"))return;const {error}=await supabase.from("yukou_character_artworks").delete().eq("id",a.id).eq("owner_id",user.id);if(error){toast(error.message);return;}if(a.storage_path)await supabase.storage.from("website-assets").remove([a.storage_path]);await load();};tile.append(img,caption,remove);gallery.append(tile);});const upload=document.createElement("form");upload.className="oc-artwork-upload";upload.innerHTML='<label>Add design or illustration<input name="image" type="file" accept="image/*" required></label><div class="oc-form-row"><label>Label<input name="label" maxlength="100" placeholder="Winter outfit"></label><label>Type<select name="artwork_type"><option value="character_design">Character design</option><option value="illustration">Illustration</option><option value="outfit">Outfit</option><option value="expression">Expression sheet</option><option value="other">Other</option></select></label></div><button class="button button-light" type="submit">Upload artwork</button><p class="form-message" role="status"></p>';upload.onsubmit=async e=>{e.preventDefault();const file=upload.elements.image.files?.[0],msg=$(".form-message",upload),button=$('button[type="submit"]',upload);if(!file)return;if(!file.type.startsWith("image/")||file.size>12*1024*1024){msg.textContent="Choose an image under 12 MB.";return;}button.disabled=true;msg.textContent="Uploading…";const ext=(file.name.split(".").pop()||"png").toLowerCase().replace(/[^a-z0-9]/g,"")||"png",path=user.id+"/characters/"+item.id+"/"+crypto.randomUUID()+"."+ext;const up=await supabase.storage.from("website-assets").upload(path,file,{upsert:false,contentType:file.type});if(up.error){button.disabled=false;msg.textContent=up.error.message;return;}const url=supabase.storage.from("website-assets").getPublicUrl(path).data.publicUrl;const saved=await supabase.from("yukou_character_artworks").insert({owner_id:user.id,character_id:item.id,label:String(upload.elements.label.value||"").trim(),artwork_type:upload.elements.artwork_type.value,image_url:url,storage_path:path,sort_order:artworks.filter(a=>a.character_id===item.id).length}).select("id").single();if(saved.error){await supabase.storage.from("website-assets").remove([path]);button.disabled=false;msg.textContent=saved.error.message;return;}await load();};card.append(gallery,upload);cl.append(card);});
  const uni=$("#character-universe",cp);uni.replaceChildren(new Option("No universe yet",""));universes.forEach(item=>uni.add(new Option(item.title,item.id)));
  const source=$('select[name="source_character_id"]',rp),target=$('select[name="target_character_id"]',rp);
  [source,target].forEach(select=>{select.replaceChildren(new Option("Choose a character",""));characters.forEach(item=>select.add(new Option(item.display_name,item.id)));});
  const rl=$("#relationship-list",rp);rl.replaceChildren();
  results[2].data.forEach(rel=>{const a=characters.find(item=>item.id===rel.source_character_id),b=characters.find(item=>item.id===rel.target_character_id);if(!a||!b)return;const card=document.createElement("article");card.className="oc-list-card";const title=document.createElement("strong"),desc=document.createElement("p");title.textContent=a.display_name+" — "+rel.label+" — "+b.display_name;desc.textContent=rel.description||"";card.append(title,desc);rl.append(card);});
 };
 $("#universe-form",up).addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,v=new FormData(form),msg=$(".form-message",form),button=$('button[type="submit"]',form);button.disabled=true;msg.textContent="Saving universe…";const {error}=await supabase.from("yukou_universes").insert({owner_id:user.id,title:String(v.get("title")).trim(),slug:yukouSlug(v.get("title")),description:String(v.get("description")).trim(),visibility:v.get("visibility"),publication_status:v.get("publication_status")});button.disabled=false;if(error){msg.textContent=error.message;return;}form.reset();msg.textContent="Universe created.";await load();});
 $("#character-form",cp).addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,v=new FormData(form),msg=$(".form-message",form),button=$('button[type="submit"]',form);button.disabled=true;msg.textContent="Saving character…";const {data,error}=await supabase.from("yukou_characters").insert({owner_id:user.id,display_name:String(v.get("display_name")).trim(),slug:yukouSlug(v.get("display_name")),pronouns:String(v.get("pronouns")).trim(),age_label:String(v.get("age_label")).trim(),summary:String(v.get("summary")).trim(),personality:String(v.get("personality")).trim(),backstory:String(v.get("backstory")).trim(),visibility:v.get("visibility"),publication_status:v.get("publication_status")}).select("id").single();if(!error&&v.get("universe_id")){const link=await supabase.from("yukou_universe_characters").insert({owner_id:user.id,universe_id:v.get("universe_id"),character_id:data.id});if(link.error){button.disabled=false;msg.textContent="Character saved, but universe link failed: "+link.error.message;await load();return;}}button.disabled=false;if(error){msg.textContent=error.message;return;}form.reset();msg.textContent="Character created.";await load();});
 $("#relationship-form",rp).addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,v=new FormData(form),msg=$(".form-message",form),button=$('button[type="submit"]',form);if(v.get("source_character_id")===v.get("target_character_id")){msg.textContent="Choose two different characters.";return;}button.disabled=true;msg.textContent="Connecting characters…";const {error}=await supabase.from("yukou_character_relationships").insert({owner_id:user.id,source_character_id:v.get("source_character_id"),target_character_id:v.get("target_character_id"),label:String(v.get("label")).trim(),description:String(v.get("description")).trim()});button.disabled=false;if(error){msg.textContent=error.message;return;}form.reset();msg.textContent="Relationship saved.";await load();});
 await load();host.dataset.owner=user.id;
}
async function renderPostManager(panel,blogId){
  if(!blogId){panel.insertAdjacentHTML("beforeend",'<p class="form-message">Choose a blog before managing posts.</p>');return;}
 const section=document.createElement("section");section.className="post-manager";section.innerHTML='<div class="oc-panel-heading"><h3>Blog posts</h3><span class="oc-count" id="blog-post-count">0</span></div><form id="blog-post-form" class="post-form"><label>Post title<input name="title" maxlength="180" required placeholder="A new entry"></label><label>URL slug<input name="slug" maxlength="120" required placeholder="a-new-entry"></label><label>Short excerpt<textarea name="excerpt" rows="2" maxlength="400" placeholder="A short introduction"></textarea></label><label>Post content<textarea name="body" rows="7" maxlength="20000" placeholder="Write your entry here…"></textarea></label><label class="inline-check"><input name="publish" type="checkbox"> Publish this post</label><button class="button button-dark" type="submit">Save post</button><button class="button button-light" id="cancel-post-edit" type="button" hidden>Cancel edit</button><p class="form-message" role="status"></p></form><div class="post-list" id="blog-post-list"></div>';
 const form=$("#blog-post-form",section),list=$("#blog-post-list",section);let editingId=null;
 const load=async()=>{const {data,error}=await supabase.from("yukou_blog_posts").select("id,title,slug,excerpt,content,publication_status,created_at").eq("blog_id",blogId).order("created_at",{ascending:false});if(error){list.textContent=error.message;return;}$("#blog-post-count",section).textContent=(data||[]).length;list.replaceChildren();(data||[]).forEach(post=>{const row=document.createElement("article");row.className="post-list-row";const copy=document.createElement("div"),title=document.createElement("strong"),meta=document.createElement("span");title.textContent=post.title;meta.textContent=post.publication_status==="published"?"Published":"Draft";copy.append(title,meta);const edit=document.createElement("button");edit.className="button button-light";edit.type="button";edit.textContent="Edit";edit.addEventListener("click",()=>{editingId=post.id;form.elements.title.value=post.title;form.elements.slug.value=post.slug;form.elements.excerpt.value=post.excerpt||"";form.elements.body.value=(post.content?.blocks||[]).map(block=>block.text||"").join("\n\n");form.elements.publish.checked=post.publication_status==="published";$("#cancel-post-edit",section).hidden=false;form.scrollIntoView({behavior:"smooth",block:"center"});});row.append(copy,edit);list.append(row);});};
 form.addEventListener("submit",async e=>{e.preventDefault();const v=new FormData(form),title=String(v.get("title")).trim(),slug=yukouSlug(v.get("slug")||title),body=String(v.get("body")).trim(),published=v.get("publish")==="on",msg=$(".form-message",form),button=$('button[type="submit"]',form);button.disabled=true;msg.textContent="Saving post…";const payload={blog_id:blogId,title,slug,excerpt:String(v.get("excerpt")).trim(),content:{blocks:[{type:"text",text:body}]},publication_status:published?"published":"draft",published_at:published?new Date().toISOString():null,updated_at:new Date().toISOString()};const result=editingId?await supabase.from("yukou_blog_posts").update(payload).eq("id",editingId).eq("blog_id",blogId):await supabase.from("yukou_blog_posts").insert(payload);button.disabled=false;if(result.error){msg.textContent=result.error.message;return;}msg.textContent="Post saved.";form.reset();editingId=null;$("#cancel-post-edit",section).hidden=true;await load();});
 $("#cancel-post-edit",section).addEventListener("click",()=>{form.reset();editingId=null;$("#cancel-post-edit",section).hidden=true;});
 panel.append(section);await load();
}

function wireUI() {
  $$("[data-view]").forEach(link=>link.addEventListener("click",event=>{
    const name=link.dataset.view;if(!name)return;event.preventDefault();showView(name);
  }));
  $$("[data-toast]").forEach(button=>button.addEventListener("click",()=>toast(button.dataset.toast)));
  $$(".filter-chip").forEach(chip=>chip.addEventListener("click",()=>{
    $$(".filter-chip").forEach(item=>item.classList.toggle("selected",item===chip));
    toast("This discovery shelf will fill when public community publishing is connected.");
  }));
  $("#mobile-menu")?.addEventListener("click",()=>{
    const opened=$(".site-nav").classList.toggle("mobile-open");$("#mobile-menu").setAttribute("aria-expanded",String(opened));
  });
  $("#account-button").addEventListener("click",openAuth);
  $("#close-auth").addEventListener("click",()=>$("#auth-dialog").close());
  $("#close-preview")?.addEventListener("click",()=>$("#preview-dialog").close());
  $("#auth-form").addEventListener("submit",async event=>{
    event.preventDefault();const email=$("#auth-email").value.trim(),button=$("#auth-submit"),message=$("#auth-message");
    button.disabled=true;message.textContent="Sending your secure sign-in link…";
    try {
      const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:true}});
      message.textContent=error?error.message:"Check your inbox to verify your email and continue to Yukou.";
    } catch(error) {
      message.textContent=error?.message||"We could not send the email. Please try again.";
    } finally {
      button.disabled=false;
    }
  });
  $("#auth-signout").addEventListener("click",async()=>{
    const {error}=await supabase.auth.signOut();
    if(error){$("#auth-message").textContent=error.message;return;}
    $("#auth-dialog").close();await refreshAccount();renderStudio();toast("You have signed out.");
  });
}
wireUI();
await loadPlatformBranding();
await loadTemplates();
await refreshAccount();
await loadDiscoverFeed();
supabase.auth.onAuthStateChange((_event,session)=>{
  user=session?.user||null;
  setTimeout(()=>refreshAccount(),0);
});
const route=location.pathname.match(/\/@([a-z0-9][a-z0-9_-]{2,29})\/?$/i);
if(route)location.replace("https://blogs.hrmnx.site/@"+route[1].toLowerCase());
else {
  const initial=location.hash.replace("#","");
  const valid=["home","discover","my-blog","characters","stories","playlists","templates","settings"];
  showView(valid.includes(initial)?initial:"home",false);
}

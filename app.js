import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.110.0/+esm";

const supabase = createClient(
  "https://bftgnubawqwvpbqkldpm.supabase.co",
  "sb_publishable_Uoky_Y8iSnzCu0wOa5_y-w_McGOJcJ4"
);
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
let user = null, profile = null, blog = null, templates = [];
let toastTimer;
const fallbackTemplates = [
  ["soft-journal","Soft Journal","A gentle personal journal with a welcoming homepage and readable entries.","Personal","#e9e1ed",{layout:"journal",mood:"soft",accent:"lilac"}],
  ["independent-web","Independent Web","A playful, nostalgic starting point inspired by the handmade web.","Retro web","#e5e9ed",{layout:"classic-web",mood:"nostalgic",accent:"blue"}],
  ["scrapbook","Scrapbook","A layered archive for images, notes, collections and small discoveries.","Scrapbook","#f1e2e8",{layout:"scrapbook",mood:"collage",accent:"rose"}],
  ["literary","Literary","A typography-led home for essays, reading notes and long-form writing.","Literature","#eee9df",{layout:"editorial",mood:"quiet",accent:"ink"}],
  ["character-archive","Character Archive","A structured home for original characters, profiles and connected lore.","OC archive","#e6e9df",{layout:"archive",mood:"curated",accent:"sage"}],
  ["minimal-home","Minimal Home","A calm, flexible canvas with plenty of room for your own direction.","Minimal","#e8e7e3",{layout:"minimal",mood:"clean",accent:"stone"}]
].map(([template_key,name,description,category,preview_color,config])=>({template_key,name,description,category,preview_color,config}));

function toast(message) {
  const node=$("#toast");
  if(!node)return;
  node.textContent=message;
  node.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>node.classList.remove("visible"),3200);
}
function showView(name, updateHash=true) {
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
  if(name==="my-blog")renderStudio();
  if(name==="templates")renderTemplates();
}
function updateAccount() {
  const display=profile?.display_name||profile?.username||user?.email?.split("@")[0]||"Your space";
  $("#account-name").textContent=display;
  $("#account-status").textContent=profile?"@"+profile.username:user?"Finish your Yukou profile":"Connect your account";
  $("#account-avatar").textContent=(display[0]||"Y").toUpperCase();
  $("#topbar-avatar").textContent=(display[0]||"Y").toUpperCase();
}
function openAuth() {
  $("#auth-message").textContent="";
  $("#auth-signout").hidden=!user;
  $("#auth-email").readOnly=!!user;
  $("#auth-email").value=user?.email||"";
  $("#auth-submit").hidden=!!user;
  $("#auth-title").textContent=user?"Your Yukou account":"Welcome to your corner.";
  $("#auth-dialog").showModal();
}
async function loadTemplates() {
  const {data,error}=await supabase.from("yukou_templates").select("id,template_key,name,description,category,preview_color,config").eq("is_published",true).order("name");
  templates=error||!data?.length?fallbackTemplates:data;
  renderTemplates();
}
async function refreshAccount() {
  const {data}=await supabase.auth.getUser();
  user=data?.user||null; profile=null; blog=null;
  if(user) {
    const p=await supabase.from("yukou_profiles").select("user_id,username,display_name,bio").eq("user_id",user.id).maybeSingle();
    profile=p.data||null;
    const b=await supabase.from("yukou_blogs").select("id,owner_id,title,description,visibility,publication_status,template_id").eq("owner_id",user.id).maybeSingle();
    blog=b.data||null;
  }
  updateAccount();
  if($("#view-my-blog").classList.contains("active-view"))renderStudio();
}
function templateCard(item) {
  const card=document.createElement("article");
  card.className="template-card";
  const art=document.createElement("div"); art.className="template-art";
  art.style.background=item.preview_color||"#eee8f0"; art.textContent=item.name;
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
    const button=document.createElement("button"); button.className="template-select"; button.textContent="Use this template →";
    button.addEventListener("click",()=>{showView("my-blog");renderStudio(item.template_key);});
    card.append(button);gallery.append(card);
  });
}
function renderStudio(selectedKey="") {
  const host=$("#blog-studio-content"); if(!host)return;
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
  panel.innerHTML='<p class="eyebrow">FIRST, YOUR NAME</p><h2>Make a little space for yourself.</h2><p>Your username becomes your Yukou address. Use letters, numbers, underscores and hyphens.</p>';
  const form=document.createElement("form");form.className="setup-form";
  form.innerHTML='<label for="yukou-username">Username</label><div class="username-field"><span>@</span><input id="yukou-username" name="username" minlength="3" maxlength="30" pattern="[a-zA-Z0-9][a-zA-Z0-9_-]{2,29}" autocomplete="username" placeholder="yourname" required></div><label for="yukou-display-name">Display name <span>(optional)</span></label><input id="yukou-display-name" name="display_name" maxlength="60" placeholder="What should people call you?"><p class="form-hint">Your public address will look like /@yourname.</p><button class="button button-dark" type="submit">Continue to Blog Studio →</button><p class="form-message" role="status"></p>';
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
function renderBlogCreation(host,selectedKey="") {
  const panel=document.createElement("section");panel.className="setup-panel blog-create-panel";
  panel.innerHTML='<p class="eyebrow">YOUR FIRST WEBSITE</p><h2>What should your corner look like?</h2><p>Choose a starting point. You can change the design and content later.</p>';
  const form=document.createElement("form");form.className="setup-form";
  form.innerHTML='<label for="blog-title">Website title</label><input id="blog-title" name="title" maxlength="120" placeholder="A little corner of the internet" required><label>Choose a template</label><div class="creation-templates" id="creation-templates"></div><label for="blog-description">A short description <span>(optional)</span></label><textarea id="blog-description" name="description" rows="2" maxlength="240" placeholder="A few words about your website…"></textarea><div class="privacy-note"><strong>Private draft by default</strong><span>Your website will not be public until you choose to publish it.</span></div><button class="button button-dark" type="submit">Create my website →</button><p class="form-message" role="status"></p>';
  const choices=$("#creation-templates",form);
  templates.forEach(item=>{
    const label=document.createElement("label");label.className="creation-template-option";
    const radio=document.createElement("input");radio.type="radio";radio.name="template_key";radio.value=item.template_key;radio.required=true;
    radio.checked=item.template_key===selectedKey||(!selectedKey&&item.template_key==="soft-journal");
    const card=templateCard(item);label.append(radio,card);
    radio.addEventListener("change",()=>$$(".creation-template-option",choices).forEach(node=>node.classList.toggle("chosen",node===label)));
    if(radio.checked)label.classList.add("chosen");choices.append(label);
  });
  form.addEventListener("submit",async event=>{
    event.preventDefault();const values=new FormData(form),title=String(values.get("title")).trim(),description=String(values.get("description")).trim();
    const chosen=templates.find(item=>item.template_key===values.get("template_key"));
    const button=$("button[type=submit]",form),message=$(".form-message",form);
    button.disabled=true;message.textContent="Creating your private draft…";
    const {data:newBlog,error}=await supabase.from("yukou_blogs").insert({
      owner_id:user.id,title,description,visibility:"private",publication_status:"draft",template_id:chosen?.id||null,
      website_theme:chosen?.config||{},discovery_theme:{layout:"card",accent:chosen?.config?.accent||"lilac"},comments_enabled:true
    }).select("id,owner_id,title,description,visibility,publication_status,template_id").single();
    if(error){button.disabled=false;message.textContent=error.message;return;}
    const {error:pageError}=await supabase.from("yukou_blog_pages").insert({
      blog_id:newBlog.id,path:"/",title:"Home",page_kind:"home",editor_mode:"visual",
      content:{blocks:[{type:"hero",title,text:description||"Welcome to my little corner of the internet."}]},
      publication_status:"draft",sort_order:0
    });
    if(pageError)console.error("Yukou home page creation:",pageError.message);
    blog=newBlog;renderStudio();toast(pageError?"Your draft was created; the home page needs a retry.":"Your private draft website is ready.");
  });
  panel.append(form);host.append(panel);
}
function renderDashboard(host) {
  const panel=document.createElement("section");panel.className="blog-dashboard";
  panel.innerHTML='<div class="blog-dashboard-top"><div><p class="eyebrow">YOUR WEBSITE</p><h2></h2><p class="dashboard-url"></p></div><span class="draft-pill"></span></div><div class="dashboard-template"><div class="dashboard-template-art"></div><div><strong></strong><p></p></div></div><div class="dashboard-actions"><button class="button button-dark" id="publish-blog">Publish website →</button><button class="button button-light" id="open-preview">Preview draft</button></div><p class="dashboard-note">Your website stays private until you choose to publish it. The page editor and custom themes are coming next.</p>';
  const chosen=templates.find(item=>item.id===blog.template_id);
  $("h2",panel).textContent=blog.title;
  $(".dashboard-url",panel).textContent="/@"+profile.username;
  $(".draft-pill",panel).textContent=blog.publication_status==="published"?"Published":"Private draft";
  $(".dashboard-template-art",panel).textContent=chosen?.name||"Your design";
  $(".dashboard-template-art",panel).style.background=chosen?.preview_color||"#eee8f0";
  $(".dashboard-template strong",panel).textContent=chosen?.name||"Custom design";
  $(".dashboard-template p",panel).textContent=chosen?.description||"Your website template";
  const publish=$("#publish-blog",panel);
  if(blog.publication_status==="published"){publish.textContent="Make website private";publish.addEventListener("click",()=>setPublication(false));}
  else publish.addEventListener("click",()=>setPublication(true));
  $("#open-preview",panel).addEventListener("click",()=>toast("The isolated website preview is part of the next editor milestone."));
  host.append(panel);
}
async function setPublication(makePublic) {
  if(makePublic&&!confirm("Publish this website publicly? Anyone will be able to visit /@"+profile.username+"."))return;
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
async function renderPublicBlog(username) {
  document.body.classList.add("public-blog-mode");
  const main=$(".main-content");main.innerHTML='<div class="public-blog-loading">Opening this Yukou website…</div>';
  const {data:owner}=await supabase.from("yukou_profiles").select("user_id,username,display_name,bio").eq("username",username).maybeSingle();
  if(!owner){main.innerHTML='<section class="public-blog-error"><h1>This little corner could not be found.</h1><p>The username may not exist, or the website is not public yet.</p><a href="/">Back to Yukou</a></section>';return;}
  const {data:published}=await supabase.from("yukou_blogs").select("id,title,description").eq("owner_id",owner.user_id).eq("visibility","public").eq("publication_status","published").maybeSingle();
  if(!published){main.innerHTML='<section class="public-blog-error"><h1>This website is not public yet.</h1><p>Come back when its owner has published it.</p><a href="/">Back to Yukou</a></section>';return;}
  const {data:home}=await supabase.from("yukou_blog_pages").select("content").eq("blog_id",published.id).eq("path","/").eq("publication_status","published").maybeSingle();
  const section=document.createElement("section");section.className="public-blog";
  const byline=document.createElement("p");byline.className="eyebrow";byline.textContent="@"+owner.username;
  const title=document.createElement("h1");title.textContent=published.title;
  const description=document.createElement("p");description.textContent=published.description||owner.bio||"";
  const intro=document.createElement("p");intro.className="public-blog-intro";intro.textContent=home?.content?.blocks?.[0]?.text||"";
  section.append(byline,title,description,intro);main.replaceChildren(section);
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
    const opened=$("#sidebar").classList.toggle("open");$("#mobile-menu").setAttribute("aria-expanded",String(opened));
  });
  $("#account-button").addEventListener("click",openAuth);
  $("#close-auth").addEventListener("click",()=>$("#auth-dialog").close());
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
await loadTemplates();
await refreshAccount();
supabase.auth.onAuthStateChange((_event,session)=>{
  user=session?.user||null;
  setTimeout(()=>refreshAccount(),0);
});
const route=location.pathname.match(/\/@([a-z0-9][a-z0-9_-]{2,29})\/?$/i);
if(route)await renderPublicBlog(route[1].toLowerCase());
else {
  const initial=location.hash.replace("#","");
  const valid=["home","discover","my-blog","characters","stories","playlists","templates","settings"];
  showView(valid.includes(initial)?initial:"home",false);
}

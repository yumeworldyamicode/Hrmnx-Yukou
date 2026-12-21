import { renderPublicCreative } from "./public-creative.js";

const jsonHeaders = { "content-type": "application/json; charset=utf-8" };

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function publicHeaders(extra = {}) {
  return {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "public, max-age=60, s-maxage=120",
    "content-security-policy": [
      "default-src https: data: blob:",
      "script-src https: 'unsafe-inline' 'unsafe-eval'",
      "style-src https: 'unsafe-inline'",
      "img-src https: data: blob:",
      "font-src https: data:",
      "connect-src https: wss:",
      "media-src https: blob:",
      "frame-src https:",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action https:",
      "frame-ancestors 'none'"
    ].join("; "),
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    ...extra
  };
}

function pageResponse(title, message, status = 404) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} · Yukou</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f6f3;color:#242321;font:16px/1.6 system-ui,sans-serif}.notice{max-width:560px;padding:40px}h1{font-size:clamp(28px,5vw,44px);line-height:1.1}a{color:inherit}</style></head><body><main class="notice"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><a href="https://yukou.hrmnx.site">Back to Yukou</a></main></body></html>`, {
    status,
    headers: publicHeaders({ "cache-control": "no-store" })
  });
}

async function supabaseRows(env, table, params) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error("The blog host has not been configured with its Supabase connection.");
  }
  const url = new URL(`/rest/v1/${table}`, env.SUPABASE_URL);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      accept: "application/json"
    }
  });
  if (!response.ok) throw new Error(`Supabase returned ${response.status} while loading ${table}.`);
  return response.json();
}

function normalizeStoragePath(value) {
  let path = String(value || "").trim();
  const marker = "/storage/v1/object/public/website-assets/";
  const markerIndex = path.lastIndexOf(marker);
  if (markerIndex >= 0) path = path.slice(markerIndex + marker.length);
  else if (/^https?:\/\//i.test(path)) {
    try {
      const parsed = new URL(path);
      const index = parsed.pathname.lastIndexOf(marker);
      if (index >= 0) path = parsed.pathname.slice(index + marker.length);
    } catch { return ""; }
  }
  return path.replace(/^\/+/, "").split("/").filter(segment => segment && segment !== "." && segment !== "..").join("/");
}

function replaceAssetPaths(source, assets) {
  let result = source || "";
  for (const asset of assets) {
    const url = asset.url;
    const paths = new Set([
      asset.path, "./" + asset.path, "/" + asset.path,
      asset.name, "./" + asset.name, "/" + asset.name
    ]);
    for (const path of paths) {
      if (path) result = result.split(path).join(url);
    }
  }
  return result;
}

function buildDocument(blog, page, files, posts, template) {
  const repository = files || [];
  const index = repository.find(file => file.path === "index.html" && file.kind === "file");
  const css = repository.filter(file => file.kind === "file" && /\.css$/i.test(file.name))
    .map(file => file.content || "").join("\n\n");
  const js = repository.filter(file => file.kind === "file" && /\.js$/i.test(file.name))
    .map(file => file.content || "").join("\n\n");
  const assets = repository.filter(file => file.kind === "image" && file.storage_path)
    .map(file => ({
      path: file.path,
      name: file.name,
      url: `${blog.storageBase}/${normalizeStoragePath(file.storage_path).split("/").map(encodeURIComponent).join("/")}`
    }));

  const branding = blog.website_theme?.branding || {};
  const favicon = branding.favicon_url
    ? `<link rel="icon" href="${escapeHtml(branding.favicon_url)}">` : "";
  let html = "";
  let pageCss = "";
  let pageJs = "";

  if (index) {
    html = replaceAssetPaths(index.content || "", assets);
    const localPath = value => String(value || "").replace(/^\.\//, "").replace(/^\//, "");
    html = html.replace(/<link\b[^>]*href=(["'])(.*?)\1[^>]*>/gi, (tag, quote, href) =>
      repository.some(file => file.kind === "file" && /\.css$/i.test(file.name) &&
        (file.path === localPath(href) || file.name === localPath(href))) ? "" : tag);
    html = html.replace(/<script\b[^>]*src=(["'])(.*?)\1[^>]*>\s*<\/script\s*>/gi, (tag, quote, src) =>
      repository.some(file => file.kind === "file" && /\.js$/i.test(file.name) &&
        (file.path === localPath(src) || file.name === localPath(src))) ? "" : tag);
    html = replaceAssetPaths(html, assets);
    pageCss = replaceAssetPaths(css, assets);
    pageJs = replaceAssetPaths(js, assets);
  } else if (page?.editor_mode === "code" && page.source_html) {
    html = replaceAssetPaths(page.source_html, assets);
    pageCss = replaceAssetPaths(page.source_css || "", assets);
    pageJs = replaceAssetPaths(page.source_js || "", assets);
  } else {
    const title = page?.content?.blocks?.[0]?.title || page?.title || blog.title || "My little corner";
    const intro = page?.content?.blocks?.[0]?.text || blog.description || "Welcome to my website.";
    const layout = template?.config?.layout || "journal";
    const theme = template?.preview_color || "#f4f1ed";
    html = `<main class="site theme-${escapeHtml(layout)}"><header>${branding.logo_url ? `<img class="site-logo" src="${escapeHtml(branding.logo_url)}" alt="">` : ""}<b>${escapeHtml(blog.title)}</b><nav>home　 about　 archive</nav></header><section class="hero"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(intro)}</p></section><section class="note"><h2>hello, internet.</h2><p>This is your own little corner of the internet.</p></section></main>`;
    pageCss = `*{box-sizing:border-box}body{margin:0;padding:28px;background:${theme};color:#262326;font:15px/1.7 Georgia,serif}.site{max-width:920px;margin:auto;border:1px solid #c9c1c5;border-radius:22px;background:#fff;padding:30px;min-height:100vh}header{display:flex;align-items:center;gap:18px;justify-content:space-between;border-bottom:1px solid #ddd;padding-bottom:15px;font:11px Arial}.site-logo{max-width:140px;max-height:58px;object-fit:contain}.hero{padding:75px 4vw 55px}.hero h1{font-size:clamp(38px,7vw,68px);line-height:1.05;font-weight:400;margin:12px 0}.hero p{max-width:570px;color:#686068}.note{border-top:1px solid #ddd;padding:25px 4vw}@media(max-width:620px){body{padding:10px}.site{padding:18px}}`;
    const postMarkup = (posts || []).map(post =>
      `<article class="yukou-post"><h2>${escapeHtml(post.title)}</h2><p>${escapeHtml(post.excerpt || "")}</p><div>${escapeHtml((post.content?.blocks || []).map(block => block.text || "").join("\n\n")).replace(/\n/g, "<br>")}</div></article>`
    ).join("");
    if (postMarkup) html += `<section class="yukou-posts">${postMarkup}</section>`;
    pageCss += ".yukou-post{max-width:760px;margin:26px auto;padding:24px;border:1px solid #ddd;border-radius:16px;background:#fff;color:#222;font:15px/1.7 Georgia,serif}.yukou-post h2{margin-top:0;font-size:26px}";
  }

  const title = escapeHtml(blog.title || page?.title || "Yukou website");
  const extras = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${favicon}<title>${title}</title><style>${pageCss.replace(/<\/style/gi, "<\/style")}</style>`;
  let document = html;
  if (/<html[\s>]/i.test(document)) {
    if (/<head[\s>]/i.test(document)) document = document.replace(/<head([^>]*)>/i, match => match + extras);
    else document = document.replace(/<html([^>]*)>/i, match => match + "<head>" + extras + "</head>");
  } else {
    document = `<!doctype html><html lang="en"><head>${extras}</head><body>${document}</body></html>`;
  }
  if (pageJs) {
    const safeJs = pageJs.replace(/<\/script/gi, "<\/script");
    document = /<\/body>/i.test(document)
      ? document.replace(/<\/body>/i, `<script>${safeJs}</script></body>`)
      : document + `<script>${safeJs}</script>`;
  }
  if (!/<title[\\s>]/i.test(document)) document = document.replace("</head>", `<title>${title}</title></head>`);
  const protection = blog.website_theme?.right_click_protection;
  if (protection?.enabled) {
    const message = JSON.stringify(String(protection.message || "Please keep my website code private. Thank you!").slice(0, 500)).replace(/</g, "\\u003c");
    const handler = `<script>(function(){var message=${message};var jingle=new Audio("https://file.garden/ayfi8NxOsRyu1TAT/right-click-chime.mp3");jingle.preload="auto";document.addEventListener("contextmenu",function(event){event.preventDefault();if(document.getElementById("yukou-right-click-notice"))return;jingle.currentTime=0;jingle.play().catch(function(){});var overlay=document.createElement("div");overlay.id="yukou-right-click-notice";overlay.className="yukou-right-click-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");var card=document.createElement("div");card.className="yukou-right-click-card";var text=document.createElement("p");text.className="yukou-right-click-message";text.textContent=message;var close=document.createElement("button");close.type="button";close.className="yukou-right-click-close";close.textContent="Close";close.addEventListener("click",function(){overlay.remove()});overlay.addEventListener("click",function(e){if(e.target===overlay)overlay.remove()});card.append(text,close);overlay.append(card);document.body.append(overlay);close.focus()},{capture:true});})();</script>`;
    document = /<\/body>/i.test(document) ? document.replace(/<\/body>/i, handler + "</body>") : document + handler;
  }
  return document;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
    }
    const creativePage = await renderPublicCreative(request, env);
    if (creativePage) return request.method === "HEAD" ? new Response(null, { status: creativePage.status, headers: creativePage.headers }) : creativePage;
    const match = url.pathname.match(/^\/@([a-z0-9][a-z0-9_-]{2,29})\/?$/i);
    if (!match) return pageResponse("Yukou website not found", "This address does not point to a published Yukou website.");
    const username = match[1].toLowerCase();

    try {
      const owners = await supabaseRows(env, "yukou_profiles", {
        select: "user_id,username",
        username: `eq.${username}`,
        limit: "1"
      });
      if (!owners.length) return pageResponse("This little corner could not be found", "The username may not exist, or its website is not public yet.");
      const blogs = await supabaseRows(env, "yukou_blogs", {
        select: "id,title,description,template_id,website_theme",
        owner_id: `eq.${owners[0].user_id}`,
        visibility: "eq.public",
        publication_status: "eq.published",
        limit: "1"
      });
      if (!blogs.length) return pageResponse("This website is not public yet", "Come back when its owner has published it.");
      const blog = blogs[0];
      blog.storageBase = env.SUPABASE_URL.replace(/\/$/, "") + "/storage/v1/object/public/website-assets";
      const [files, pages, posts, templates] = await Promise.all([
        supabaseRows(env, "yukou_blog_files", {
          select: "path,name,kind,content,storage_path",
          blog_id: `eq.${blog.id}`,
          order: "path.asc"
        }),
        supabaseRows(env, "yukou_blog_pages", {
          select: "title,editor_mode,content,source_html,source_css,source_js",
          blog_id: `eq.${blog.id}`,
          path: "eq./",
          publication_status: "eq.published",
          limit: "1"
        }),
        supabaseRows(env, "yukou_blog_posts", {
          select: "title,excerpt,content,published_at",
          blog_id: `eq.${blog.id}`,
          publication_status: "eq.published",
          order: "published_at.desc",
          limit: "20"
        }),
        blog.template_id ? supabaseRows(env, "yukou_templates", {
          select: "name,category,preview_color,config",
          id: `eq.${blog.template_id}`,
          limit: "1"
        }) : Promise.resolve([])
      ]);
      const document = buildDocument(blog, pages[0] || null, files, posts, templates[0] || null);
      return new Response(request.method === "HEAD" ? null : document, {
        status: 200,
        headers: publicHeaders()
      });
    } catch (error) {
      return pageResponse("This website could not be loaded", error.message || "Please try again later.", 503);
    }
  }
};

(() => {
  const navLinks = [...document.querySelectorAll("[data-view]")];
  const views = [...document.querySelectorAll(".page-view")];
  const sectionName = document.getElementById("current-section");
  const sidebar = document.getElementById("sidebar");
  const menuButton = document.getElementById("mobile-menu");
  const toast = document.getElementById("toast");
  let toastTimer;

  const names = {
    home: "Home", discover: "Discover", "my-blog": "My Blog",
    characters: "OC Studio", stories: "Stories", playlists: "Playlists",
    templates: "Templates", settings: "Settings"
  };

  function showView(name) {
    const target = document.getElementById("view-" + name);
    if (!target) return;
    views.forEach(view => view.classList.toggle("active-view", view === target));
    document.querySelectorAll(".nav-link").forEach(link => {
      link.classList.toggle("active", link.dataset.view === name);
    });
    if (sectionName) sectionName.textContent = names[name] || "Home";
    sidebar?.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
    if (window.location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showToast(message) {
    if (!toast || !message) return;
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
  }

  navLinks.forEach(link => {
    link.addEventListener("click", event => {
      const name = link.dataset.view;
      if (!name) return;
      event.preventDefault();
      showView(name);
    });
  });

  document.querySelectorAll("[data-toast]").forEach(button => {
    button.addEventListener("click", () => showToast(button.dataset.toast));
  });

  document.querySelectorAll(".filter-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".filter-chip").forEach(item => item.classList.toggle("selected", item === chip));
      showToast("This discovery shelf will be connected when the community feed is ready.");
    });
  });

  menuButton?.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });

  const initial = location.hash.replace("#", "");
  showView(names[initial] ? initial : "home");
})();
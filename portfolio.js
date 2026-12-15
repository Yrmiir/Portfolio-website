const get = id => document.getElementById(id);
const cards = get("cards");
const filters = document.querySelectorAll(".filters button");
const caseDialog = get("case");
const fullView = get("full-view");
const thumbnails = caseDialog.querySelector(".thumbs");
const mainImage = get("main-image");
const fullImage = get("full-image");
const imageSource = name => "assets/" + name + ".webp";

function projectCard(project, index) {
  const button = document.createElement("button");
  button.className = "project-card lift";
  button.dataset.key = project.key;
  button.dataset.kind = project.filter;
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-label", "Открыть проект «" + project.name + "»");
  button.innerHTML = `
    <span class="preview">
      <img src="${imageSource(project.images[0][0])}" alt="" loading="${index < 2 ? "eager" : "lazy"}">
    </span>
    <span class="card-bottom">
      <span>
        <span class="caption">${project.category}</span>
        <span class="card-title">${project.name}</span>
      </span>
      <span class="open-project" aria-hidden="true">
        <svg class="icon"><use href="#plus"/></svg>
      </span>
    </span>`;
  button.addEventListener("click", () => openProject(project));
  return button;
}

cards.append(...projects.map(projectCard));

for (const filter of filters) {
  filter.addEventListener("click", () => {
    filters.forEach(item => item.setAttribute("aria-pressed", item === filter));
    const category = filter.dataset.filter;
    let count = 0;
    for (const card of cards.children) {
      card.hidden = category !== "all" && category !== card.dataset.kind;
      if (!card.hidden) count++;
    }
    get("result-count").textContent = "Показано проектов — " + count;
  });
}

let currentProject;
let imageIndex = 0;

function showImage(index) {
  const images = currentProject.images;
  imageIndex = (index + images.length) % images.length;
  const [name, description] = images[imageIndex];
  for (const target of [mainImage, fullImage]) {
    target.src = imageSource(name);
    target.alt = description;
  }
  get("image-count").textContent = (imageIndex + 1) + " / " + images.length;
  Array.from(thumbnails.children).forEach((thumb, i) => {
    thumb.setAttribute("aria-pressed", i === imageIndex);
  });
}

function openProject(project) {
  currentProject = project;
  get("case-name").textContent = project.name;
  get("case-category").textContent = project.category;
  get("case-story").textContent = project.description;
  get("case-tools").textContent = project.tools;
  thumbnails.replaceChildren();
  project.images.forEach(([name, description], index) => {
    const thumb = document.createElement("button");
    thumb.className = "thumb";
    thumb.setAttribute("aria-label", description);
    const img = new Image();
    img.src = imageSource(name);
    img.alt = "";
    thumb.append(img);
    thumb.addEventListener("click", () => showImage(index));
    thumbnails.append(thumb);
  });
  showImage(0);
  caseDialog.showModal();
  caseDialog.scrollTop = 0;
}

caseDialog.querySelector(".stage").addEventListener("click", () => fullView.showModal());
get("prev-image").onclick = () => showImage(imageIndex - 1);
get("next-image").onclick = () => showImage(imageIndex + 1);
for (const viewer of [caseDialog, fullView]) {
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      showImage(imageIndex + (event.key === "ArrowRight" ? 1 : -1));
      if (thumbnails.contains(event.target)) thumbnails.children[imageIndex].focus();
    }
  });
}

for (const surface of [caseDialog.querySelector(".stage"), fullImage]) {
  let start;
  surface.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  surface.addEventListener("touchend", event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (event.cancelable) event.preventDefault();
      showImage(imageIndex + (dx < 0 ? 1 : -1));
    }
    start = null;
  }, {passive: false});
}

const skillList = get("skill-list").cloneNode(true);
skillList.removeAttribute("id");
get("skill-dialog").querySelector(".skill-body").append(skillList);
get("show-skills").onclick = () => get("skill-dialog").showModal();

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.querySelector(".dismiss").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    const outside = event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (outside) dialog.close();
  });
}

const menuToggle = get("menu-button");
const isExpanded = () => menuToggle.getAttribute("aria-expanded") === "true";
const closeMenu = () => menuToggle.setAttribute("aria-expanded", "false");
menuToggle.onclick = () => menuToggle.setAttribute("aria-expanded", !isExpanded());
document.addEventListener("click", event => {
  if (!menuToggle.contains(event.target)) closeMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && isExpanded()) {
    closeMenu();
    menuToggle.focus();
  }
});
document.addEventListener("focusin", event => {
  if (!event.target.closest(".masthead")) closeMenu();
});

const address = document.querySelector(".contact-buttons a");
const message = document.querySelector(".copy-result");
let messageTimeout;
get("copy-email").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(address.textContent.trim());
    message.textContent = "Почта скопирована";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(address);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    message.textContent = "Скопируйте выделенный адрес";
  }
  clearTimeout(messageTimeout);
  messageTimeout = setTimeout(() => { message.textContent = ""; }, 3000);
});

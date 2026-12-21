// Flow: fetch portfolio.json -> parse it -> build the page from the data.

const $ = (selector) => document.querySelector(selector);

// Creates an element with optional text and class.
// textContent is used so JSON text is never treated as HTML.
function make(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function makeLink(label, url, className) {
  const link = make('a', label, className);
  link.href = url;
  if (url.startsWith('http')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  return link;
}

function makeImage(src, alt) {
  const image = make('img');
  image.src = src;
  image.alt = alt;
  return image;
}

let projects = [];
let activeTechnology = 'All';

/* ---------- Loading ---------- */

async function loadPortfolio() {
  const status = $('#status');
  try {
    const response = await fetch('data/portfolio.json', { cache: 'no-cache' }) // always check for a newer file;
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    render(data);
    $('#content').hidden = false;
    status.hidden = true;
    setUpActiveNav();
    // Jump to the section in the URL now that it has content
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  } catch (error) {
    console.error(error);
    status.textContent = 'Sorry, the portfolio could not be loaded. Please try refreshing the page.';
    status.classList.add('error');
  }
}

/* ---------- Rendering ---------- */

function render(data) {
  const { personalInfo, socialLinks, skills, education } = data;
  projects = data.projects;

  document.title = `${personalInfo.name} | Portfolio`;
  $('#brand').textContent = personalInfo.name;

  renderHero(personalInfo);
  renderAbout(personalInfo.about);
  renderSkills(skills);
  renderFilters();
  renderProjects();
  renderEducation(education);
  renderContact(personalInfo.email, socialLinks);

  $('#footer').textContent =
    `© ${new Date().getFullYear()} ${personalInfo.name}. All rights reserved.`;
}

function renderHero(info) {
  const text = make('div');
  text.append(
    make('p', info.title, 'role'),
    make('h1', info.name),
    make('p', info.tagline),
    makeLink(info.cta.label, info.cta.link, 'btn primary')
  );
  $('#home').append(text, makeImage(info.profileImage, `Profile photo of ${info.name}`));
}

function renderAbout(about) {
  const parts = {
    Introduction: about.introduction,
    Background: about.background,
    Interests: about.interests,
    Goals: about.goals
  };
  Object.entries(parts).forEach(([heading, text]) => {
    const article = make('article', '', 'card');
    article.append(make('h3', heading), make('p', text));
    $('#about-content').append(article);
  });
}

function renderSkills(skills) {
  skills.forEach((group) => {
    const article = make('article', '', 'card');
    const list = make('ul', '', 'tags');
    group.items.forEach((item) => list.append(make('li', item)));
    article.append(make('h3', group.category), list);
    $('#skills-list').append(article);
  });
}

function renderFilters() {
  // A Set removes duplicate technology names
  const technologies = ['All', ...new Set(projects.flatMap((p) => p.technologies))];
  technologies.forEach((technology) => {
    const button = make('button', technology, 'btn small');
    button.type = 'button';
    button.setAttribute('aria-pressed', technology === activeTechnology);
    button.addEventListener('click', () => {
      activeTechnology = technology;
      document.querySelectorAll('#filters button').forEach((b) => {
        b.setAttribute('aria-pressed', b === button);
      });
      renderProjects();
    });
    $('#filters').append(button);
  });
}

// Shows only the projects matching both the search box and the chosen filter
function renderProjects() {
  const query = $('#search').value.trim().toLowerCase();
  const matches = projects.filter((project) => {
    const text = [project.title, project.description, ...project.technologies]
      .join(' ')
      .toLowerCase();
    const hasTechnology =
      activeTechnology === 'All' || project.technologies.includes(activeTechnology);
    return hasTechnology && text.includes(query);
  });

  const cards = matches.map((project) => {
    const article = make('article', '', 'card project');
    const tags = make('ul', '', 'tags');
    project.technologies.forEach((t) => tags.append(make('li', t)));
    article.append(
      makeImage(project.image, `Screenshot of ${project.title}`),
      make('h3', project.title),
      make('p', project.description),
      tags,
      makeLink('View project', project.link, 'btn')
    );
    return article;
  });

  $('#projects-list').replaceChildren(...cards);
  $('#no-results').hidden = matches.length > 0;
}

function renderEducation(education) {
  education.forEach((record) => {
    const article = make('article', '', 'card');
    article.append(
      make('h3', record.institution),
      make('p', record.program, 'role'),
      make('p', record.years),
      make('p', record.description)
    );
    $('#education-list').append(article);
  });
}

function renderContact(email, socialLinks) {
  const list = make('ul', '', 'contact-links');
  const links = [{ label: email, url: `mailto:${email}` }, ...socialLinks];
  links.forEach(({ label, url }) => {
    const item = make('li');
    item.append(makeLink(label, url, 'btn'));
    list.append(item);
  });
  $('#contact-content').append(list);
}

/* ---------- Feature 1: mobile menu ---------- */

const menuButton = $('#menu-toggle');
const nav = $('#site-nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', open);
}

menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (event) => {
  if (event.target.matches('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ---------- Feature 2: light/dark mode (remembered) ---------- */

const themeButton = $('#theme-toggle');

// The site is dark (violet and black) by default; light mode is optional
function setTheme(light) {
  document.documentElement.classList.toggle('light', light);
  themeButton.setAttribute('aria-pressed', light);
  themeButton.textContent = light ? 'Dark mode' : 'Light mode';
}

// Storage can be blocked in some browsers, so both accesses are protected
let savedTheme = null;
try { savedTheme = localStorage.getItem('theme'); } catch (e) { /* ignore */ }
setTheme(savedTheme === 'light');

themeButton.addEventListener('click', () => {
  const light = !document.documentElement.classList.contains('light');
  setTheme(light);
  try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) { /* ignore */ }
});

/* ---------- Feature 3: project search (filter buttons are feature 4) ---------- */

$('#search').addEventListener('input', renderProjects);

/* ---------- Feature 5: back to top ---------- */

const topButton = $('#to-top');
window.addEventListener('scroll', () => {
  topButton.hidden = window.scrollY < 400;
});
topButton.addEventListener('click', () => window.scrollTo({ top: 0 }));

/* ---------- Feature 6: highlight the current section in the nav ---------- */

function setUpActiveNav() {
  const sections = [...document.querySelectorAll('main section')];

  function update() {
    // The current section is the last one that starts above the upper third of the screen
    let current = sections[0];
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= window.innerHeight / 3) current = section;
    });
    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atBottom) current = sections[sections.length - 1];

    nav.querySelectorAll('a').forEach((link) => {
      if (link.hash === `#${current.id}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', update);
  update();
}

loadPortfolio();

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const projects = [
  {
    name: 'After Rain',
    tags: ['3D'],
    meta: 'Animacja 3D  /  Blender',
    description: 'Sześć sekund driftu na mokrym asfalcie. W Blenderze zmieniłem wygląd Ferrari 458 Italia, ustawiłem kontrę kół i dodałem smugi wody. Na końcu zsynchronizowałem dźwięk silnika i opon z ruchem auta.',
    media: [['drift', 'Drift na leśnej drodze', 'drift']],
    credits: true
  },
  {
    name: 'Rejtan: Cursed Timeline',
    tags: ['Gry'],
    meta: 'Gra 2D  /  Godot',
    description: 'Render utknął na 99%, a zegar na 21:37. W tej przygodówce narzędzia do montażu działają na cały świat. Gracz zatrzymuje kadr, odwraca ujęcia i nagrywa własne echo, żeby znaleźć się w dwóch miejscach naraz.',
    media: [['cursed', 'Plakat gry z Rejtanem i Królem Wiertarki'], ['room', 'Mieszkanie 2137'], ['cathedral', 'Katedra niedokończonych gier'], ['hydra', 'Walka z Hydrą']]
  },
  {
    name: 'Eclipse',
    tags: ['Streaming', '3D'],
    meta: 'Oprawa streamu  /  OBS',
    description: 'Kruk, księżyc i srebrne pióra łączą sceny mojego kanału. W przejściu Eclipse skrzydła na moment zakrywają cały obraz. Właśnie wtedy OBS przełącza scenę.',
    media: [['break', 'Przejścia między scenami na Twitchu', 'eclipse'], ['start', 'Odliczanie przed transmisją'], ['break', 'Przerwa z widokiem na zamek'], ['end', 'Plansza końcowa']]
  },
  {
    name: 'Voxora Studio',
    tags: ['Aplikacje','Streaming'],
    meta: 'Aplikacja  /  Twitch',
    description: 'Lektor do czatu na Twitchu. Pozwala wybrać głos, ustawić tempo mowy, filtrować wiadomości i zarządzać kolejką bez wychodzenia z gry. Skrótem klawiszowym można pominąć jedną wypowiedź albo wyciszyć całość.',
    media: [['voxora', 'Panel lektora z ustawieniami głosu i kolejki']],
    link: ['Zobacz na GitHubie', 'https://github.com/zenyyys/voxora-tts']
  },
  {
    name: 'Raven King',
    tags: ['3D','Streaming'],
    meta: 'Awatar 3D  /  Blender',
    description: 'Skrzydlaty awatar do OBS. Kamera śledzi ruchy głowy, mruganie i mowę, a model odtwarza je na ekranie. Po wyłączeniu kamery król nadal oddycha, rozgląda się i porusza skrzydłami.',
    media: [['king','Raven King w ruchu','king'], ['avatar','Podgląd modelu w 3D'], ['hall','Awatar w sali tronowej z czatem']]
  },
  {
    name: 'Rejtan Timeline',
    tags: ['Aplikacje','Streaming'],
    meta: 'Strona WWW  /  React',
    description: 'Archiwum klipów z kanału Rejtan2137. Przeciągasz oś czasu, przeskakujesz między latami i zapisujesz ulubione momenty. Wyszukiwarka przyda się, gdy pamiętasz tylko fragment tytułu albo autora klipu.',
    media: [['timeline','Widok osi czasu z klipami']],
    link: ['Otwórz archiwum', 'https://zenyyys.github.io/timeline-rejtan/']
  }
];

const toggle = $('#toggle');
function setMenu(open) {
  toggle.setAttribute('aria-expanded', open);
  $('#menu').classList.toggle('open', open);
}
toggle.onclick = () => {
  const open = toggle.getAttribute('aria-expanded') === 'false';
  setMenu(open);
  if (open) $('#menu a').focus({preventScroll:true});
};
document.addEventListener('click', event => {
  if (!event.target.closest('#toggle')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('#menu').classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
$('header').addEventListener('focusout', event => {
  if (!$('header').contains(event.relatedTarget)) setMenu(false);
});
const nav = $$('#menu a');
function trackSection() {
  $('header').classList.toggle('solid', scrollY > 24);
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const active = atEnd && location.hash !== '#o-mnie' ? nav.at(-1) :
    nav.filter(a => $(a.hash).getBoundingClientRect().top <= innerHeight * .38).at(-1);
  nav.forEach(a => a === active ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', trackSection, {passive:true});
addEventListener('resize', trackSection);
addEventListener('hashchange', trackSection);

const scenes = $$('.scene');
const names = ['Kruk na tle zaćmienia','Zamek w świetle księżyca','Srebrne pióro nad wodą'];
let scene = 0;
for (const button of $$('[data-step]')) {
  button.onclick = () => {
    scene = (scene + Number(button.dataset.step) + scenes.length) % scenes.length;
    scenes.forEach((img,i) => img.classList.toggle('current', scene === i));
    $('.flare').hidden = scene !== 0;
    $('.meter b').textContent = '0' + (scene + 1);
    $('.meter i').style.transform = 'translateX(' + scene * 100 + '%)';
    $('.switch .sr').textContent = names[scene];
  };
}
for(let i = 0; i < 54; i++) {
  const star = document.createElement('i');
  star.style.cssText = 'left:' + Math.random()*100 + '%;top:' + Math.random()*100 + '%;animation-delay:-' + Math.random()*6 + 's';
  $('.stars').append(star);
}

const dialog = $('dialog');
const preview = $('.preview');
function showMedia(project, index) {
  const [cover, title, video] = project.media[index];
  const src = 'assets/' + cover + '.webp';
  preview.replaceChildren();
  if (video) {
    const player = document.createElement('video');
    player.setAttribute('aria-label', title);
    player.controls = player.playsInline = player.loop = true;
    player.preload = 'none';
    player.poster = src;
    player.src = 'assets/' + video + '.mp4';
    preview.append(player);
  } else {
    const image = new Image();
    image.src = src;
    image.alt = title;
    preview.append(image);
  }
  $$('.thumbs button').forEach((button,i) => button.setAttribute('aria-pressed', i === index));
}
function openProject(project) {
  $('#title').textContent = project.name;
  $('.meta').textContent = project.meta;
  $('.description').textContent = project.description;
  const extra = $('.extra');
  extra.replaceChildren();
  if (project.credits) extra.append($('#credits').content.cloneNode(true));
  if (project.link) {
    const link = document.createElement('a');
    link.className = 'cta';
    link.href = project.link[1];
    link.innerHTML = project.link[0] + ' <svg aria-hidden="true"><use href="#out"/></svg>';
    extra.append(link);
  }
  $('.thumbs').replaceChildren();
  if (project.media.length > 1) project.media.forEach(([cover, title, video], index) => {
    const button = document.createElement('button');
    button.setAttribute('aria-label', title);
    button.innerHTML = '<img alt="" src="assets/' + cover + '.webp">' + (video ? '<span>▶</span>' : '');
    button.onclick = () => showMedia(project, index);
    $('.thumbs').append(button);
  });
  showMedia(project, 0);
  dialog.showModal();
  dialog.scrollTop = 0;
}
$('.close').onclick = () => dialog.close();
dialog.addEventListener('click', event => {
  const bounds = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
});
dialog.addEventListener('close', () => preview.replaceChildren());

const cards = projects.map(project => {
  const card = document.createElement('button');
  card.className = 'card';
  card.setAttribute('aria-haspopup','dialog');
  const [cover,,video] = project.media[0];
  card.innerHTML = '<span class="cover ' + cover + '"><img loading="lazy" src="assets/' + cover + '.webp" alt="">' +
    (video ? '<span class="play" aria-label="Wideo"><svg viewBox="0 0 20 20"><path d="m6 3 11 7-11 7Z"/></svg></span>' : '') +
    '</span><span class="caption"><span class="meta">' + project.meta + '</span><b>' + project.name +
    '</b><svg aria-hidden="true"><use href="#out"/></svg></span>';
  card.onclick = () => openProject(project);
  $('.grid').append(card);
  return card;
});
const filters = $$('.filters button');
filters.forEach(button => button.onclick = () => {
  filters.forEach(item => item.setAttribute('aria-pressed', item === button));
  cards.forEach((card, i) => card.hidden = button !== filters[0] && !projects[i].tags.includes(button.textContent));
  trackSection();
});
trackSection();

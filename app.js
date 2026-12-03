const projects = {
  cartoon1: { title: 'Мультфільм 1', type: 'Відео', videoId: 'LHlc2rBCS2k', poster: 'assets/new/cartoon1.jpg', preview: 'assets/new/cartoon1.mp4' },
  cartoon2: { title: 'Мультфільм 2', type: 'Відео', videoId: 'c4tm1awNhh0', poster: 'assets/new/cartoon2.jpg', preview: 'assets/new/cartoon2.mp4' },
  ad: { title: 'Рекламний ролик', type: 'Відео', videoId: 'vcEyVGktaRg', poster: 'assets/new/ad.jpg', preview: 'assets/new/ad.mp4' },
  ugc: {
    title: 'UGC-ролики', type: 'Відео', videoId: 'uNJBEYdp1HQ', poster: 'assets/new/ugc.jpg', preview: 'assets/new/ugc.mp4',
    secondVideo: { videoId: '9fo-S4pEG9w', poster: 'assets/new/ugc2.jpg' }
  },
  children: {
    title: 'Дитячий одяг', type: 'Фотосерія',
    description: 'Реальний одяг бренду, локації та світло створені AI. Серія замінює дорогу студійну й виїзну зйомку.',
    images: [
      ['assets/02.jpg', 'Три дівчинки біжать лабіринтом з живоплоту в сукнях з оборками'],
      ['assets/01.jpg', 'Дівчинка на ринку з персиками у білій сукні з вишивкою'],
      ['assets/03.jpg', 'Діти біжать пляжем у смугастих майках і яскравих шортах'],
      ['assets/04.jpg', 'Дівчинка за столиком біля моря в смугастому комбінезоні']
    ]
  },
  soap: {
    title: 'Марсельське мило', type: 'Фотосерія',
    description: 'Серія для марсельського мила з оливкової олії: студійні кадри з піною, ванна кімната, оливки й оливковий гай. Написи та фактура мила збережені.',
    images: [
      ['assets/06.jpg', 'Два бруски мила на камені в оливковому гаю'],
      ['assets/05.jpg', 'Брусок марсельського мила в піні, вигляд зверху, у золотому світлі'],
      ['assets/07.jpg', 'Брусок мила в керамічній мисці з оливками'],
      ['assets/08.jpg', 'Брусок мила з піною на краю раковини у ванній']
    ]
  },
  honey: { title: 'Мед', type: 'Відео', url: 'https://www.youtube.com/shorts/NQm1UjOMLPU', videoId: 'NQm1UjOMLPU', poster: 'assets/video/honey.jpg' },
  perfume: { title: 'Парфуми', type: 'Відео', url: 'https://www.youtube.com/shorts/EY9Uh9TL-yc', videoId: 'EY9Uh9TL-yc', poster: 'assets/video/perfume.jpg' },
  ring: { title: 'Каблучка', type: 'Відео', url: 'https://www.youtube.com/watch?v=LicrXfWqsl0', videoId: 'LicrXfWqsl0', poster: 'assets/video/ring.jpg', preview: 'assets/video/ring-preview.mp4' },
  salt: {
    title: 'Сіль для ванни', type: 'Відео та фото',
    description: 'Відео та фото солі для ванни з лаймом у теплому світлі.',
    videoId: '2vBP3x2Ds3k', poster: 'assets/salt/frame-0.jpg', preview: 'assets/salt/preview.mp4',
    images: [
      ['assets/salt/hero.jpg', 'Сіль для ванни поруч із лаймом'],
      ['assets/salt/close.jpg', 'Сіль для ванни крупним планом'],
      ['assets/salt/spilled.jpg', 'Відкрита банка та розсипана сіль'],
      ['assets/salt/ritual.jpg', 'Ложка солі над ванною'],
      ['assets/salt/fifth.jpg', 'Жінка сипле сіль біля ванни']
    ]
  }
};
const projectKeys = [...document.querySelectorAll('[data-project]')].map(button => button.dataset.project);
const overview = document.querySelector('#overview');
const casePage = document.querySelector('#case');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const dock = document.querySelector('.dock');
const dockMenu = dock.querySelector('.dock-links');
const dockBack = dock.querySelector('.dock-back');
function syncDockMode(isCase) {
  dockMenu.inert = isCase;
  dockMenu.setAttribute('aria-hidden', String(isCase));
  dockBack.disabled = !isCase;
  dockBack.tabIndex = isCase ? 0 : -1;
  dockBack.setAttribute('aria-hidden', String(!isCase));
  dock.setAttribute('aria-label', isCase ? 'Повернення до робіт' : 'Основна навігація');
}
const measureDock = () => dock.style.setProperty('--menu-width', `${dockMenu.offsetWidth + 8}px`);
new ResizeObserver(measureDock).observe(dockMenu);
measureDock();
dockBack.addEventListener('click', closeCase);

// The app owns scroll restoration while switching between overview and case.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
let activeKey = null;
let savedScroll = 0;
let opener = null;
let transition = null;
let disposeCaseVideoPlayers = null;
const previewEligibility = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
let activePreview = null, youtubeApiPromise = null;
const previewCache = new Map();
let initialPageLoaded = document.readyState === 'complete';
let previewWarmupQueued = false;
let posterCropObserver = null;

// These 16:9 YouTube thumbnails contain a narrower, centered source image.
// Fit that source image, not its baked-in side panels, to each poster box.
function sizeVideoPosters() {
  const posters = document.querySelectorAll('.project.honey .video-cover, .case-video.honey, .related-honey .related-media, .project.perfume .video-cover, .case-video.perfume, .related-perfume .related-media');
  const update = box => {
    const bounds = box.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const isHoney = box.matches('.honey, .project.honey .video-cover, .related-honey .related-media');
    const contentAspect = isHoney ? 576 / 720 : 404 / 720;
    // object-fit already fills the box with the full 16:9 thumbnail.
    const fittedAspect = Math.min(bounds.width / bounds.height, 16 / 9);
    box.style.setProperty('--poster-scale', String(Math.max(1, fittedAspect / contentAspect) * 1.01));
  };
  posterCropObserver?.disconnect();
  if ('ResizeObserver' in window) posterCropObserver = new ResizeObserver(entries => entries.forEach(entry => update(entry.target)));
  posters.forEach(box => { update(box); posterCropObserver?.observe(box); });
}

function clearTransition() {
  if (!transition) return;
  const { animation, ghost, target, raf } = transition;
  transition = null;
  animation.cancel();
  cancelAnimationFrame(raf);
  ghost.remove();
  target.style.visibility = '';
}

function animateBetween(from, to, imageSrc, returning = false) {
  clearTransition();
  if (reducedMotion.matches || !from || !to || !imageSrc) return;
  const start = from.getBoundingClientRect();
  const end = to.getBoundingClientRect();
  if (!start.width || !start.height || !end.width || !end.height) return;
  const ghost = document.createElement('div');
  ghost.className = 'transition-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  const image = document.createElement('img');
  image.src = imageSrc;
  image.alt = '';
  const posterScale = getComputedStyle(to).getPropertyValue('--poster-scale').trim();
  if (posterScale) {
    image.style.transformOrigin = 'center';
    image.style.transform = `scale(${posterScale})`;
  }
  ghost.append(image);
  Object.assign(ghost.style, {left: `${end.left}px`, top: `${end.top}px`, width: `${end.width}px`, height: `${end.height}px`});
  document.body.append(ghost);
  to.style.visibility = 'hidden';
  const x = start.left - end.left, y = start.top - end.top;
  const sx = start.width / end.width, sy = start.height / end.height;
  // Inner inverse scaling prevents the image itself from stretching as the frame changes shape.
  const compact = matchMedia('(max-width: 1023px)').matches;
  const options = {duration: compact ? (returning ? 340 : 380) : (returning ? 400 : 640), easing: 'cubic-bezier(.16,1,.3,1)'};
  const animation = ghost.animate([{transform:`translate(${x}px,${y}px) scale(${sx},${sy})`},{transform:'translate(0,0) scale(1,1)'}], options);
  transition = {animation, ghost, target:to, raf:0};
  const compensate = () => {
    if (transition?.animation !== animation) return;
    const progress = animation.effect.getComputedTiming().progress ?? 0;
    const currentX = sx + (1 - sx) * progress;
    const currentY = sy + (1 - sy) * progress;
    image.style.transform = `scale(${1 / currentX},${1 / currentY})`;
    transition.raf = requestAnimationFrame(compensate);
  };
  compensate();
  animation.finished.then(() => { if (transition?.animation === animation) clearTransition(); }).catch(() => {});
}

function pickSource(button, event) {
  const compactOrTouch = matchMedia('(max-width: 1023px), (hover: none), (pointer: coarse)').matches;
  const frames = [...button.querySelectorAll('.diptych .frame')].filter(frame => getComputedStyle(frame).display !== 'none');
  if (!frames.length) return button.querySelector('.video-cover img');
  let frame = frames[0];
  if (event && event.detail !== 0) {
    frame = frames.find(item => { const r = item.getBoundingClientRect(); return event.clientX >= r.left && event.clientX <= r.right; }) || frame;
  }
  const previewActive = !compactOrTouch && (button.matches(':focus-visible') || (matchMedia('(hover: hover) and (pointer: fine)').matches && button.matches(':hover')));
  return frame.querySelector(previewActive ? '.alternate' : 'img:not(.alternate)');
}

function caseVideoMarkup(key, poster, title) {
  return `<div class="case-video ${key}"><img src="${poster}" alt="Кадр з відео ${title}" loading="eager" fetchpriority="high"><button class="play-video" type="button" aria-label="Відтворити відео ${title}"><svg class="play-icon" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><path d="M20 15.5 33 24 20 32.5Z"/></svg></button></div>`;
}

function mountVideoEmbed(container, videoId, title) {
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube.com/embed/${videoId}?playsinline=1&autoplay=1`;
  frame.title = `Відео: ${title}`;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; web-share';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  container.append(frame);
}

function prepareCaseVideos(project) {
  if (!project.secondVideo) {
    const button = casePage.querySelector('.play-video');
    button.addEventListener('click', () => {
      const container = button.parentElement;
      container.replaceChildren();
      mountVideoEmbed(container, project.videoId, project.title);
    });
    return;
  }

  const videos = [project, project.secondVideo];
  const records = [...casePage.querySelectorAll('.case-video')].map((container, index) => ({
    container,
    button: container.querySelector('.play-video'),
    videoId: videos[index].videoId,
    title: `${project.title} ${index + 1}`
  }));
  const resetFallback = record => {
    record.container.querySelector('iframe')?.remove();
    record.button.style.visibility = '';
    record.poster.style.visibility = '';
  };
  const pauseOthers = current => {
    records.forEach(record => {
      if (record === current) return;
      if (record.ready) record.player.pauseVideo();
      else if (!record.player) resetFallback(record);
    });
  };
  let requested = null;
  const playFallback = record => {
    if (!record.container.isConnected || requested !== record) return;
    pauseOthers(record);
    record.button.style.visibility = 'hidden';
    record.poster.style.visibility = 'hidden';
    mountVideoEmbed(record.container, record.videoId, record.title);
  };
  const playPrepared = record => {
    pauseOthers(record);
    record.poster.style.visibility = 'hidden';
    record.button.style.visibility = 'hidden';
    const frame = record.player.getIframe();
    frame.style.visibility = '';
    frame.tabIndex = 0;
    frame.focus({ preventScroll: true });
    record.player.playVideo();
  };

  records.forEach(record => {
    record.poster = record.container.querySelector('img');
    record.button.addEventListener('click', () => {
      requested = record;
      if (record.failed) playFallback(record);
      else if (record.ready) playPrepared(record);
    });
  });
  const fail = record => {
    record.failed = true;
    record.ready = false;
    record.player?.destroy();
    record.player = null;
    playFallback(record);
  };
  loadYouTubeApi().then(api => {
    records.forEach(record => {
      if (!record.container.isConnected) return;
      const mount = document.createElement('span');
      record.container.prepend(mount);
      record.player = new api.Player(mount, {
        videoId: record.videoId,
        playerVars: { playsinline: 1, origin: location.origin },
        events: {
          onReady(event) {
            if (!record.container.isConnected) { event.target.destroy(); return; }
            record.ready = true;
            const frame = event.target.getIframe();
            frame.title = `Відео: ${record.title}`;
            frame.tabIndex = -1;
            frame.style.visibility = 'hidden';
            if (requested === record) playPrepared(record);
          },
          onStateChange(event) {
            if (!record.container.isConnected || event.data !== api.PlayerState.PLAYING) return;
            requested = record;
            pauseOthers(record);
          },
          onError() { fail(record); }
        }
      });
      const frame = record.player.getIframe();
      if (frame) frame.style.visibility = 'hidden';
    });
  }).catch(() => records.forEach(fail));
  disposeCaseVideoPlayers = () => records.forEach(record => record.player?.destroy());
}

function renderCase(key, selectedCover) {
  const project = projects[key];
  const images = project.images ? [...project.images] : null;
  if (!project.videoId && images && selectedCover) {
    const selected = images.findIndex(([src]) => src === selectedCover);
    if (selected > 0) images.unshift(...images.splice(selected, 1));
  }
  const visual = project.videoId
    ? (project.secondVideo ? `<div class="case-video-pair">${caseVideoMarkup(key, project.poster, `${project.title} 1`)}${caseVideoMarkup(key, project.secondVideo.poster, `${project.title} 2`)}</div>` : caseVideoMarkup(key, project.poster, project.title))
    : `<img class="case-cover" src="${images[0][0]}" alt="${images[0][1]}" loading="eager" fetchpriority="high">`;
  const sequence = images ? `<div class="case-sequence">${(project.videoId ? images : images.slice(1)).map(([src, alt]) => `<figure><img src="${src}" alt="${alt}" loading="lazy"></figure>`).join('')}</div>` : '';
  const currentIndex = projectKeys.indexOf(key);
  const nextKeys = [1, 2, 3].map(offset => projectKeys[(currentIndex + offset) % projectKeys.length]);
  const related = nextKeys.map(nextKey => {
    const next = projects[nextKey];
    const cover = next.videoId ? next.poster : next.images[0][0];
    return `<button class="related-project related-${nextKey}" type="button" data-related="${nextKey}"><span class="related-media"><span class="related-image"><img src="${cover}" alt="" loading="lazy"></span></span><span class="related-copy"><strong>${next.title}</strong><small>${next.type}</small></span><span class="related-arrow" aria-hidden="true">↗</span></button>`;
  }).join('');
  casePage.innerHTML = `<div class="case-opening">${visual}<div class="case-intro"><h1>${project.title}</h1><span class="case-type">${project.type}</span>${project.description ? `<p>${project.description}</p>` : ''}</div></div>${sequence}<section class="case-end" aria-labelledby="related-title"><h2 id="related-title">Ще роботи</h2><div class="related-grid">${related}</div></section>`;
  sizeVideoPosters();
  if (project.videoId) prepareCaseVideos(project);
  casePage.querySelectorAll('[data-related]').forEach(relatedButton => relatedButton.addEventListener('click', () => {
    const nextKey = relatedButton.dataset.related;
    const direct = Boolean(history.state?.direct);
    // Preserve the overview entry and position across a chain of related cases.
    const overviewOpener = opener;
    const overviewScroll = savedScroll;
    returnToOverview(false);
    const nextButton = document.querySelector(`[data-project="${nextKey}"]`);
    const nextProject = projects[nextKey];
    const cover = !nextProject.videoId && nextProject.images ? nextProject.images[0][0] : null;
    const source = cover ? [...nextButton.querySelectorAll('img')].find(img => img.getAttribute('src') === cover) : nextButton.querySelector('.video-cover img');
    openCase(nextKey, nextButton, false, cover, source);
    opener = overviewOpener;
    savedScroll = overviewScroll;
    history.replaceState({ case: nextKey, cover, direct }, '', `#work-${nextKey}`);
  }));
}

function openCase(key, button, push = true, selectedCover = null, selectedSource = null) {
  stopPreview();
  clearTransition();
  opener = button || document.querySelector(`[data-project="${key}"]`);
  savedScroll = window.scrollY;
  const source = selectedSource || pickSource(opener);
  const sourceVisual = !projects[key].videoId ? source.closest('.frame') : source.parentElement;
  const sourceRect = sourceVisual.getBoundingClientRect();
  activeKey = key;
  const sourcePath = source.getAttribute('src');
  const cover = selectedCover || (!projects[key].videoId ? sourcePath : null);
  renderCase(key, cover);
  overview.hidden = true;
  casePage.hidden = false;
  sizeVideoPosters();
  document.body.classList.add('case-open');
  syncDockMode(true);
  window.scrollTo({ top: 0, behavior: 'instant' });
  const target = casePage.querySelector('.case-cover, .case-video');
  // Preserve the selected cover's pre-navigation bounds for the shared transition.
  const origin = { getBoundingClientRect: () => sourceRect };
  // Only photo cases share their selected cover with the overview. Video cases
  // must show their own poster and play control immediately, without a photo ghost.
  if (push && !projects[key].videoId) animateBetween(origin, target, source.src);
  dockBack.focus({ preventScroll: true });
  if (push) history.pushState({ case: key, cover }, '', `#work-${key}`);
}

function returnToOverview(animate = true) {
  if (!activeKey) return;
  clearTransition();
  const source = casePage.querySelector('.case-cover, .case-video');
  const sourceRect = source.getBoundingClientRect();
  const key = activeKey;
  casePage.hidden = true;
  overview.hidden = false;
  sizeVideoPosters();
  document.body.classList.remove('case-open');
  syncDockMode(false);
  window.scrollTo({ top: savedScroll, behavior: 'instant' });
  // A related-case chain returns to its original overview entry; don't morph to an unrelated cover.
  if (animate && !projects[key].videoId && opener.dataset.project === key && sourceRect.bottom > 0 && sourceRect.top < innerHeight) {
    const targetImage = !projects[key].videoId ? [...opener.querySelectorAll('img')].find(img => img.getAttribute('src') === source.getAttribute('src')) || opener.querySelector('img') : opener.querySelector('.video-cover img');
    const target = !projects[key].videoId ? targetImage.closest('.frame') : targetImage.parentElement;
    animateBetween({ getBoundingClientRect: () => sourceRect }, target, targetImage.src, true);
  }
  opener.focus({ preventScroll: true });
  disposeCaseVideoPlayers?.();
  disposeCaseVideoPlayers = null;
  casePage.replaceChildren(); // Remove any YouTube iframe so playback cannot continue after exit.
  activeKey = null;
  schedulePreviewWarmup();
}

function closeCase() {
  if (history.state?.case && !history.state.direct) history.back();
  else {
    returnToOverview();
    history.replaceState(null, '', '#work');
  }
}

document.querySelectorAll('[data-project]').forEach(button => button.addEventListener('click', event => openCase(button.dataset.project, button, true, null, pickSource(button, event))));
function caseKeyFromHash() {
  return projectKeys.find(key => location.hash === `#work-${key}`);
}
function syncCaseRoute() {
  const key = caseKeyFromHash();
  if (!key) {
    if (activeKey) returnToOverview(false);
    return;
  }
  if (activeKey === key) return; // popstate and hashchange can both fire for one navigation.
  const stateMatches = history.state?.case === key;
  const state = stateMatches ? history.state : { case: key, direct: true };
  if (!stateMatches) history.replaceState(state, '', location.href);
  const previousOpener = activeKey ? opener : null;
  const previousScroll = savedScroll;
  if (activeKey) returnToOverview(false);
  openCase(key, null, false, state.cover);
  if (previousOpener) { opener = previousOpener; savedScroll = previousScroll; }
}
window.addEventListener('popstate', syncCaseRoute);
window.addEventListener('hashchange', syncCaseRoute);
document.querySelectorAll('.header a, .dock a').forEach(link => link.addEventListener('click', event => {
  if (link.matches('.identity')) {
    event.preventDefault();
    if (activeKey) returnToOverview(false);
    history.replaceState(null, '', `${location.pathname}${location.search}`);
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  if (!activeKey) return;
  event.preventDefault();
  const destination = link.getAttribute('href');
  returnToOverview(false);
  history.replaceState(null, '', destination);
  document.querySelector(destination)?.scrollIntoView();
}));
window.addEventListener('keydown', event => { if (event.key === 'Escape' && activeKey) closeCase(); });

// A shared or reloaded case URL should open the case directly.
const initialKey = caseKeyFromHash();
if (initialKey) {
  history.replaceState({ case: initialKey, direct: true }, '', location.href);
  openCase(initialKey, null, false);
}

const sections = ['work', 'about', 'contact'].map(id => document.getElementById(id));
const dockLinks = [...document.querySelectorAll('.dock a')];
const updateDock = () => {
  let active = 'work';
  if (!activeKey) {
    for (const section of sections) if (section.getBoundingClientRect().top <= innerHeight * .45) active = section.id;
    // The compact contact section can end before its top reaches the usual threshold.
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) active = 'contact';
  }
  dockLinks.forEach(link => {
    const selected = link.getAttribute('href') === `#${active}`;
    link.classList.toggle('active', selected);
    if (selected) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
};
window.addEventListener('scroll', updateDock, { passive: true });
updateDock();

// Prepare previews after the initial page load, then reuse the same paused players.
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;
  youtubeApiPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('YouTube API timeout')), 10000);
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      if (typeof previous === 'function') previous();
      resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => { clearTimeout(timeout); script.remove(); reject(new Error('YouTube API unavailable')); };
    document.head.append(script);
  }).catch(error => { youtubeApiPromise = null; throw error; });
  return youtubeApiPromise;
}
function previewAllowed() {
  return previewEligibility.matches && !reducedMotion.matches && !document.hidden && !activeKey;
}
function pausePreview(record) {
  record.playAttempt++;
  record.viewport.classList.remove('is-playing');
  clearTimeout(record.playTimeout);
  if (record.video) {
    record.video.pause();
    if (record.video.readyState >= 1) record.video.currentTime = 0;
  }
  if (record.player && record.ready) {
    try { record.player.pauseVideo(); record.player.seekTo(0, true); } catch (_) { /* player may be loading */ }
  }
}
function stopPreview() {
  activePreview = null;
  previewCache.forEach(pausePreview);
}
function discardPreview(record) {
  if (previewCache.get(record.button) !== record) return;
  if (activePreview === record) activePreview = null;
  previewCache.delete(record.button);
  pausePreview(record);
  clearTimeout(record.loadTimeout);
  if (record.video) { record.video.removeAttribute('src'); record.video.load(); }
  try { record.player?.destroy(); } catch (_) { /* detached iframe */ }
  record.viewport.remove();
}
function fitPreview(viewport, iframe, projectKey) {
  const box = viewport.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const aspect = { honey: 4 / 5, perfume: 9 / 16, ugc: 9 / 16 }[projectKey] ?? 16 / 9;
  const videoHeight = Math.max(200, box.height, box.width / aspect) * 1.01;
  const videoWidth = Math.max(200, videoHeight * 16 / 9);
  Object.assign(iframe.style, { position:'absolute', width:`${videoWidth}px`, height:`${videoHeight}px`, left:'50%', top:'50%', transform:'translate(-50%, -50%)', border:'0', pointerEvents:'none' });
}
function showPreview(record) {
  if (activePreview !== record || !previewAllowed()) {
    pausePreview(record);
    return;
  }
  clearTimeout(record.playTimeout);
  record.viewport.classList.add('is-playing');
}
function playPreparedPreview(record) {
  if (activePreview !== record || !previewAllowed()) return;
  const attempt = ++record.playAttempt;
  clearTimeout(record.playTimeout);
  record.playTimeout = setTimeout(() => discardPreview(record), 12000);
  if (record.video) {
    record.video.play().catch(() => {
      if (activePreview === record && record.playAttempt === attempt) { activePreview = null; pausePreview(record); }
    });
  } else if (record.ready) {
    try { record.player.mute(); record.player.setVolume(0); record.player.playVideo(); }
    catch (_) { discardPreview(record); }
  }
}
function preparePreview(button) {
  if (previewCache.has(button)) return previewCache.get(button);
  const viewport = document.createElement('span');
  viewport.className = 'video-preview';
  viewport.setAttribute('aria-hidden', 'true');
  button.querySelector('.video-cover').append(viewport);
  const record = { button, viewport, video:null, player:null, ready:false, loadTimeout:0, playTimeout:0, playAttempt:0 };
  previewCache.set(button, record);
  const key = button.dataset.project;
  if (projects[key].preview) {
    const video = document.createElement('video');
    record.video = video;
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.tabIndex = -1;
    video.setAttribute('aria-hidden', 'true');
    video.setAttribute('playsinline', '');
    video.setAttribute('muted', '');
    video.addEventListener('playing', () => showPreview(record));
    video.addEventListener('error', () => {
      if (previewCache.get(button) !== record) return;
      record.video = null;
      video.remove();
      prepareYouTubePreview(record);
    });
    viewport.append(video);
    video.src = projects[key].preview;
    video.load();
    return record;
  }
  prepareYouTubePreview(record);
  return record;
}
function prepareYouTubePreview(record) {
  const { button, viewport } = record;
  const key = button.dataset.project;
  record.loadTimeout = setTimeout(() => discardPreview(record), 15000);
  loadYouTubeApi().then(api => {
    if (previewCache.get(button) !== record || !button.isConnected) return;
    const mount = document.createElement('span');
    viewport.append(mount);
    record.player = new api.Player(mount, {
      width:200, height:200, videoId:projects[key].videoId,
      playerVars:{ autoplay:0, controls:0, playsinline:1, enablejsapi:1, origin:location.origin },
      events:{
        onReady(event) {
          if (previewCache.get(button) !== record) { event.target.destroy(); return; }
          record.ready = true;
          clearTimeout(record.loadTimeout);
          const iframe = event.target.getIframe();
          iframe.setAttribute('tabindex', '-1');
          iframe.setAttribute('aria-hidden', 'true');
          iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
          fitPreview(viewport, iframe, key);
          event.target.mute();
          event.target.setVolume(0);
          // YouTube buffers only after play: silently prime the first frame,
          // then onStateChange immediately pauses an inactive player.
          if (previewAllowed()) event.target.playVideo();
        },
        onStateChange(event) {
          if (previewCache.get(button) !== record) return;
          if (event.data === api.PlayerState.PLAYING) showPreview(record);
          if (event.data === api.PlayerState.ENDED && activePreview === record && previewAllowed()) {
            event.target.seekTo(0, true);
            event.target.playVideo();
          }
        },
        onError() { discardPreview(record); },
        onAutoplayBlocked() {
          if (activePreview === record) activePreview = null;
          pausePreview(record);
        }
      }
    });
  }).catch(() => discardPreview(record));
}
function schedulePreview(button) {
  stopPreview();
  if (!previewAllowed()) return;
  activePreview = preparePreview(button);
  playPreparedPreview(activePreview);
}
const videoTiles = [...document.querySelectorAll('.project.video')];
function schedulePreviewWarmup() {
  if (!initialPageLoaded || previewWarmupQueued || !previewAllowed() || navigator.connection?.saveData) return;
  previewWarmupQueued = true;
  const warm = () => {
    previewWarmupQueued = false;
    if (!previewAllowed() || navigator.connection?.saveData) return;
    videoTiles.forEach(preparePreview);
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(warm, { timeout:1500 });
  else setTimeout(warm, 0);
}
videoTiles.forEach(button => {
  button.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') schedulePreview(button); });
  button.addEventListener('pointerleave', () => { if (activePreview?.button === button) stopPreview(); });
  button.addEventListener('focus', () => { if (button.matches(':focus-visible')) schedulePreview(button); });
  button.addEventListener('blur', () => { if (activePreview?.button === button) stopPreview(); });
});
const refreshPreviewEligibility = () => { stopPreview(); schedulePreviewWarmup(); };
previewEligibility.addEventListener('change', refreshPreviewEligibility);
reducedMotion.addEventListener('change', refreshPreviewEligibility);
document.addEventListener('visibilitychange', refreshPreviewEligibility);
window.addEventListener('pagehide', stopPreview);
window.addEventListener('pageshow', schedulePreviewWarmup);
window.addEventListener('resize', () => {
  previewCache.forEach(record => {
    const iframe = record.player?.getIframe?.();
    if (iframe) fitPreview(record.viewport, iframe, record.button.dataset.project);
  });
});
if ('IntersectionObserver' in window) {
  const visibilityObserver = new IntersectionObserver(entries => {
    for (const entry of entries) if (!entry.isIntersecting && activePreview?.button === entry.target) stopPreview();
  }, { threshold:0 });
  videoTiles.forEach(button => visibilityObserver.observe(button));
}
if (initialPageLoaded) schedulePreviewWarmup();
else window.addEventListener('load', () => { initialPageLoaded = true; schedulePreviewWarmup(); }, { once:true });

sizeVideoPosters();
if (!('ResizeObserver' in window)) window.addEventListener('resize', sizeVideoPosters);

// A shared status stays below both links; only the latest request may update it.
const contactStatus = document.querySelector('.contact-status');
const copyButtons = [...document.querySelectorAll('.copy-contact')];
let copyResetTimer, copyRequestId = 0;
copyButtons.forEach(button => button.addEventListener('click', async () => {
  const request = ++copyRequestId;
  clearTimeout(copyResetTimer);
  copyButtons.forEach(item => item.classList.remove('is-copied'));
  contactStatus.textContent = '';
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(button.dataset.copy);
    if (request !== copyRequestId) return;
    button.classList.add('is-copied');
    contactStatus.textContent = 'Скопійовано';
  } catch (_) {
    if (request !== copyRequestId) return;
    contactStatus.textContent = 'Не вдалося скопіювати. Виділіть текст вручну.';
  }
  copyResetTimer = setTimeout(() => { button.classList.remove('is-copied'); contactStatus.textContent = ''; }, 3000);
}));

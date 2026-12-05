'use strict';

const counter = 112349326;
const onPublicSite = ['neurocreator2.ru', 'www.neurocreator2.ru'].includes(location.hostname);
const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const incoming = new URLSearchParams(location.search);
const campaign = {};
for (const key of campaignKeys) {
  const value = incoming.get(key);
  if (value) campaign[key] = value.slice(0, 100);
}

if (onPublicSite) {
  window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
  window.ym.l = Date.now();
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + counter;
  document.head.append(tag);
  window.ym(counter, 'init', {trackLinks: true, accurateTrackBounce: true, params: campaign});
}

function track(goal) {
  if (onPublicSite && window.ym) window.ym(counter, 'reachGoal', goal, campaign);
}

const checkout = document.querySelector('[data-checkout]');
const destination = new URL(checkout.href);
for (const [key, value] of Object.entries(campaign)) {
  destination.searchParams.set(key, value);
}
checkout.href = destination.href;
checkout.addEventListener('click', () => track('mult_skill_checkout_click'));

document.querySelectorAll('a[href="#kit"]').forEach(link => {
  link.addEventListener('click', () => track('mult_skill_view_kit'));
});

const dialog = document.querySelector('#scene');
const video = dialog.querySelector('video');
document.querySelector('[data-watch]').addEventListener('click', () => {
  dialog.showModal();
  video.play().catch(() => { /* Native controls remain available. */ });
});
video.addEventListener('playing', () => track('mult_skill_watch_scene'), {once: true});
dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
dialog.addEventListener('close', () => video.pause());

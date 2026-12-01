import type { APIRoute } from 'astro';
import videoHtml from '../../../components/projects/attention-router-video.html?raw';

export const GET: APIRoute = ({ site, url }) => {
  const canonical = new URL(url.pathname, site ?? url).href;
  const previewRobots = import.meta.env.VPS_PREVIEW === true
    ? '<meta name="robots" content="noindex,nofollow">'
    : '';
  const html = videoHtml.replace(
    '</title>',
    '</title><link rel="canonical" href="' + canonical + '">' +
      '<meta property="og:url" content="' + canonical + '">' + previewRobots,
  );
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};

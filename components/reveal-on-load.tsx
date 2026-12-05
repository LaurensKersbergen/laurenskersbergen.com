/*
 * Runs as the page is parsed, before the first paint and long before React is ready: the blocks
 * already in view start their entrance with the page, not when the scripts have loaded. On a slow
 * phone that was seconds of an empty page under the header.
 *
 * It picks the [data-reveal] blocks the observer would pick (components/reveal-observer.tsx: 8% of
 * the block inside the window less its bottom 8%) and plays on each the motion site.css gives a
 * block that comes into view: opacity over 500ms on ease-out, the rise (or the slide, for the
 * carousel's cards) over 1000ms on --ease-out, after its own --reveal-delay. It plays them as
 * animations on the elements, not by marking them data-in, so React's hydration finds its markup
 * as it left it; the observer marks them when it starts and lets go of these once they have ended.
 *
 * A block that holds a Stageshow scene (a card, a media frame, the links under a project) is left
 * to the observer: a stage only takes its size and its phone layout once React has it, and the
 * block's entrance is what keeps it out of sight until then.
 *
 * The fade starts a hair above zero (0.001, nothing anyone can see): a browser only counts a
 * block as shown once it paints it, and it paints nothing at exactly 0 until the motion has ended.
 *
 * Nothing runs without data-motion or for people who ask for less motion: the blocks are simply
 * there (site.css).
 */
const revealOnLoad = `(function(){var d=document.documentElement;if(!d.hasAttribute('data-motion')||!d.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var w=innerWidth,h=innerHeight*.92,ease=getComputedStyle(d).getPropertyValue('--ease-out').trim()||'ease-out';[].forEach.call(document.querySelectorAll('[data-reveal]'),function(el){if(el.closest('.ss-stage')||el.querySelector('.ss-stage'))return;var r=el.getBoundingClientRect(),a=r.width*r.height,x=Math.min(r.right,w)-Math.max(r.left,0),y=Math.min(r.bottom,h)-Math.max(r.top,0);if(!a||x<=0||y<=0||x*y<a*.08)return;var delay=parseFloat(getComputedStyle(el).getPropertyValue('--reveal-delay'))||0,from=el.getAttribute('data-reveal')==='x'?'translateX(40px)':'translateY(16px)';try{el.animate({opacity:[.001,1]},{id:'reveal',duration:500,delay:delay,easing:'ease-out',fill:'both'});el.animate({transform:[from,'none']},{id:'reveal',duration:1000,delay:delay,easing:ease,fill:'both'})}catch(e){}})})()`;

export function RevealOnLoad() {
  return <script dangerouslySetInnerHTML={{ __html: revealOnLoad }} />;
}

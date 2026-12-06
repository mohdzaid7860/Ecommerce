import { Injectable, NgZone } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let scrollTriggerRegistered = false;

@Injectable({
  providedIn: 'root'
})
export class MotionService {
  constructor(private readonly ngZone: NgZone) {
    if (!scrollTriggerRegistered && typeof window !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
      scrollTriggerRegistered = true;
    }
  }

  prefersReducedMotion(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  animateHero(container: HTMLElement | null): void {
    if (!container || this.prefersReducedMotion()) {
      return;
    }
    this.ngZone.runOutsideAngular(() => {
      const targets = container.querySelectorAll('[data-hero-reveal]');
      if (!targets.length) {
        return;
      }
      gsap.fromTo(
        targets,
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform'
        }
      );
    });
  }

  animateScrollReveals(container: HTMLElement | null): gsap.Context | null {
    if (!container || this.prefersReducedMotion()) {
      return null;
    }
    let ctx: gsap.Context | null = null;
    this.ngZone.runOutsideAngular(() => {
      ctx = gsap.context(() => {
        const items = gsap.utils.toArray<HTMLElement>('[data-scroll-reveal]', container);
        items.forEach((el, index) => {
          gsap.fromTo(
            el,
            { y: 28, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.7,
              delay: (index % 3) * 0.08,
              ease: 'power2.out',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                once: true
              }
            }
          );
        });
      }, container);
    });
    return ctx;
  }
}

import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
  ViewChild
} from '@angular/core';
import lottie, { AnimationItem } from 'lottie-web';

@Component({
  selector: 'app-lottie-player',
  template: `<div #container class="lottie-host" [style.width.px]="size" [style.height.px]="size" aria-hidden="true"></div>`,
  styles: [
    `
      .lottie-host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
    `
  ]
})
export class LottiePlayerComponent implements AfterViewInit, OnDestroy {
  @Input() path = 'assets/lottie/kinetic-loader.json';
  @Input() size = 72;
  @Input() loop = true;
  @ViewChild('container', { static: true }) container!: ElementRef<HTMLDivElement>;

  private anim: AnimationItem | null = null;

  constructor(private readonly ngZone: NgZone) {}

  ngAfterViewInit(): void {
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.ngZone.runOutsideAngular(() => {
      this.anim = lottie.loadAnimation({
        container: this.container.nativeElement,
        renderer: 'svg',
        loop: reducedMotion ? false : this.loop,
        autoplay: !reducedMotion,
        path: this.path
      });
    });
  }

  ngOnDestroy(): void {
    this.anim?.destroy();
    this.anim = null;
  }
}

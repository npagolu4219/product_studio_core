import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

let nextId = 0;

/**
 * The Product Studio mark (the same drawing as public/favicon.svg): a violet and a pink tile with a blue
 * diamond. Inline so it stays sharp at any size; each instance gets its own gradient ids so several logos
 * on one page (or a hidden one) never share definitions.
 */
@Component({
  selector: 'app-brand-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 64 64" [attr.width]="size" [attr.height]="size" [attr.role]="label ? 'img' : null"
      [attr.aria-label]="label || null" [attr.aria-hidden]="label ? null : 'true'" focusable="false">
      <defs>
        <linearGradient [attr.id]="id + 'v'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9B6BFF"/><stop offset="1" stop-color="#7C3AED"/></linearGradient>
        <linearGradient [attr.id]="id + 'b'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4F8DFF"/><stop offset="1" stop-color="#2563EB"/></linearGradient>
        <linearGradient [attr.id]="id + 'p'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0508F"/><stop offset="1" stop-color="#D61F69"/></linearGradient>
      </defs>
      <rect x="2" y="25" width="27" height="27" rx="7" [attr.fill]="'url(#' + id + 'v)'"/>
      <rect x="33" y="35" width="27" height="27" rx="7" [attr.fill]="'url(#' + id + 'p)'"/>
      <rect x="34.5" y="5.5" width="23" height="23" rx="6" [attr.fill]="'url(#' + id + 'b)'" transform="rotate(45 46 17)"/>
    </svg>
  `,
  styles: [`:host { display: inline-flex; flex-shrink: 0; line-height: 0; } svg { display: block; }`]
})
export class BrandLogoComponent {
  /** Rendered size in px. */
  @Input() size = 24;
  /** Accessible name; leave empty when text beside the logo already says "Product Studio". */
  @Input() label = '';

  readonly id = `ps-logo-${nextId++}-`;
}

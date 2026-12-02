import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { toolLogo } from '../../constants/tool-logos';

/**
 * A tool's brand mark (Jira, GitHub, Slack…) on a small tile. Unknown tools fall back to a plug icon.
 * `framed` draws the tile; without it only the mark is drawn.
 */
@Component({
  selector: 'app-tool-logo',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="tl" [class.tl--framed]="framed" [style.width.px]="size" [style.height.px]="size" [style.padding.px]="framed ? size * 0.2 : 0" [attr.title]="title ? label : null"
      role="img" [attr.aria-label]="label">
      <svg *ngIf="logo as l; else fallback" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path [attr.d]="l.path" [attr.fill]="l.color"></path>
      </svg>
      <ng-template #fallback><lucide-icon name="plug" [size]="size * 0.6"></lucide-icon></ng-template>
    </span>
  `,
  styles: [`
    :host { display: inline-flex; }
    .tl {
      display: inline-grid; place-items: center; flex-shrink: 0; box-sizing: border-box;
      color: var(--psc-text-strong);
    }
    .tl svg { width: 100%; height: 100%; display: block; }
    .tl--framed {
      border-radius: 50%;
      background: var(--psc-surface-raised);
      border: 1px solid var(--psc-border);
    }
  `]
})
export class ToolLogoComponent {
  /** Integration type: jira, ado, github, confluence, figma, slack, teams. */
  @Input({ required: true }) type = '';
  /** Outer size in px. */
  @Input() size = 22;
  @Input() framed = true;
  /** Show the tool name as a tooltip. */
  @Input() title = true;

  get logo() { return toolLogo(this.type); }
  get label(): string { return this.logo?.name ?? this.type; }
}

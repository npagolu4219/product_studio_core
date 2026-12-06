import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { PhysicsPlayground } from './physics-playground';
import { markSignedIn } from '../../constants/session';
import { BrandLogoComponent } from '../../components/brand-logo/brand-logo.component';

const REMEMBER_KEY = 'psc.login.email.v1';

/**
 * Sign-in page that doubles as the product's front door: what Product Studio does on the left, over a
 * physics playground (drag the bubbles, click for a burst), and the sign-in card on the right.
 * Sign-in is a front-end mock until real auth is wired in.
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, BrandLogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('stage', { static: true }) stage!: ElementRef<HTMLElement>;
  @ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;

  readonly reducedMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly year = new Date().getFullYear();

  readonly features = [
    { icon: 'list-checks', title: 'Guided kickoff', text: 'Start a project and the AI asks the right questions, one at a time.' },
    { icon: 'file-text', title: 'Drafts in minutes', text: 'PRDs, epics, stories and roadmaps grounded in Jira, Confluence and more.' },
    { icon: 'brain', title: 'One project memory', text: 'Decisions and answers carry into every chat, so nobody repeats themselves.' }
  ];

  email = this.loadEmail();
  password = '';
  remember = !!this.email;
  showPassword = false;
  submitting = false;
  submitted = false;
  notice = '';

  private playground?: PhysicsPlayground;
  private themeObserver?: MutationObserver;
  private schemeQuery?: MediaQueryList;
  private readonly onScheme = () => this.playground?.readColors();

  ngAfterViewInit(): void {
    this.playground = new PhysicsPlayground(this.canvas.nativeElement, this.stage.nativeElement, !this.reducedMotion);
    // Keep the canvas in step with light / dark theme changes.
    this.themeObserver = new MutationObserver(() => this.playground?.readColors());
    this.themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style'] });
    this.schemeQuery = matchMedia('(prefers-color-scheme: dark)');
    this.schemeQuery.addEventListener('change', this.onScheme);
  }

  ngOnDestroy(): void {
    this.playground?.destroy();
    this.themeObserver?.disconnect();
    this.schemeQuery?.removeEventListener('change', this.onScheme);
  }

  shake(): void { this.playground?.shake(); }
  resetPlayground(): void { this.playground?.reset(); }

  get emailError(): string {
    const v = this.email.trim();
    if (!v) return 'Enter your work email.';
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter an email like name@company.com.';
  }

  get passwordError(): string {
    return this.password ? '' : 'Enter your password.';
  }

  signIn(): void {
    this.submitted = true;
    this.notice = '';
    if (this.emailError || this.passwordError || this.submitting) return;
    this.submitting = true;
    try {
      if (this.remember) localStorage.setItem(REMEMBER_KEY, this.email.trim());
      else localStorage.removeItem(REMEMBER_KEY);
    } catch { /* storage unavailable */ }
    markSignedIn();
    setTimeout(() => this.router.navigate(['/psc', 'home']), 700);
  }

  sso(): void {
    this.notice = 'Single sign-on isn’t connected in this environment yet. Sign in with your email and password.';
    this.cdr.markForCheck();
  }

  forgot(): void {
    this.notice = this.email.trim() && !this.emailError
      ? `If ${this.email.trim()} has an account, a reset link is on its way.`
      : 'Enter your work email above, then select “Forgot password?” again.';
    this.cdr.markForCheck();
  }

  private loadEmail(): string {
    try { return localStorage.getItem(REMEMBER_KEY) ?? ''; } catch { return ''; }
  }
}

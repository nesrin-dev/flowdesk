import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, Input, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { ImagePaths } from '../../../../shared/utils/imagePath';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.css',
})
export class AuthLayout implements OnInit {
  /** Mono label at the top of the right panel */
  @Input() panelLabel = '';
  /** Small note at the bottom of the right panel */
  @Input() panelFooter = '';

  @Input() showPanelDot = true;

  readonly ImagePaths = ImagePaths;
  isDark = false;

  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    try {
      const savedTheme = localStorage.getItem('flowdesk-theme');
      this.isDark = savedTheme
        ? savedTheme === 'dark'
        : window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      this.isDark = false;
    }

    this.applyTheme();
  }

  toggleTheme(): void {
    this.isDark = !this.isDark;
    this.applyTheme();

    if (!isPlatformBrowser(this.platformId)) return;

    try {
      localStorage.setItem('flowdesk-theme', this.isDark ? 'dark' : 'light');
    } catch {
      // Theme switching still works without browser storage.
    }
  }

  private applyTheme(): void {
    this.document.documentElement.classList.toggle('dark', this.isDark);
    this.document.documentElement.style.colorScheme = this.isDark
      ? 'dark'
      : 'light';
  }
}

import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-social-auth-buttons',
  standalone: true,
  imports: [],
  templateUrl: './social-auth-buttons.html',
  styleUrl: './social-auth-buttons.css',
})
export class SocialAuthButtons {
  /** 'stacked' = login (full-width rows), 'row' = register (3 columns) */
  @Input() layout: 'stacked' | 'row' = 'stacked';

  @Output() googleSignIn = new EventEmitter<void>();
  @Output() facebookSignIn = new EventEmitter<void>();
  @Output() appleSignIn = new EventEmitter<void>();

  readonly buttonClass ='flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-secondary';
}

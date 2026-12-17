import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthLayout } from '../../components/auth-layout/auth-layout';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [RouterLink, AuthLayout],
  templateUrl: './verify-email.html',
})
export class VerifyEmail {
  // Navigate here with /verify-email?email=alex@company.com
  readonly email = inject(ActivatedRoute).snapshot.queryParamMap.get('email') ?? '';

  onContinue(): void {
    // TODO: check the verification status, then go to the workspace
  }

  onResend(): void {
    // TODO: call the "resend verification email" API
  }
}
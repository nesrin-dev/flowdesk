import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthLayout } from '../../components/auth-layout/auth-layout';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [FormsModule, RouterLink, AuthLayout],
  templateUrl: './forget-password.html',
})
export class ForgotPassword {
  email = '';
  submitted = false;
  loading = false;
  sent = false;

  get emailIsValid(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim());
  }

  onSubmit(): void {
    this.submitted = true;
    if (!this.emailIsValid) return;

    this.loading = true;
    // TODO: call the API. Always show the same message whether or not
    // the account exists (the panel promises no account enumeration).
    setTimeout(() => {
      this.loading = false;
      this.sent = true;
    }, 600);
  }
}
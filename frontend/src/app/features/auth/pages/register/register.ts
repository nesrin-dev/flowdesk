
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthLayout } from '../../components/auth-layout/auth-layout';
import { SocialAuthButtons } from '../../components/social-auth-buttons/social-auth-buttons';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink, AuthLayout, SocialAuthButtons],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  fullName = '';
  email = '';
  password = '';
  confirmPassword = '';
  acceptedTerms = false;

  showPassword = false;
  showConfirmPassword = false;
  submitted = false;
  loading = false;

  readonly features = [
  'Multi-workspace & role-based permissions',
  'Kanban, list, and milestone calendar views',
  'Company setup configured right after sign-up',
  ];
  get emailIsValid(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim());
  }

  get passwordHasMinLength(): boolean {
    return this.password.length >= 12;
  }

  get passwordHasUppercase(): boolean {
    return /[A-Z]/.test(this.password);
  }

  get passwordHasLowercase(): boolean {
    return /[a-z]/.test(this.password);
  }

  get passwordHasNumber(): boolean {
    return /\d/.test(this.password);
  }

  get passwordHasSymbol(): boolean {
    return /[^A-Za-z0-9]/.test(this.password);
  }

  get passwordIsStrong(): boolean {
    return (
      this.passwordHasMinLength &&
      this.passwordHasUppercase &&
      this.passwordHasLowercase &&
      this.passwordHasNumber &&
      this.passwordHasSymbol
    );
  }

  get passwordsMatch(): boolean {
    return (
      this.confirmPassword.length > 0 &&
      this.password === this.confirmPassword
    );
  }

  onSubmit(): void {
    this.submitted = true;

    const valid =
      this.fullName.trim().length >= 2 &&
      this.emailIsValid &&
      this.passwordIsStrong &&
      this.passwordsMatch &&
      this.acceptedTerms;

    if (!valid) {
      return;
    }

    // TODO: Connect to POST /api/v1/auth/register.
    // The backend must hash the password, create the account,
    // and initiate email verification.
    console.info('Registration form is valid. Backend integration is pending.');
  }

  onGoogleSignIn(): void {
    // TODO: Integrate Google OAuth.
  }

  onGitHubSignIn(): void {
    // TODO: Integrate GitHub OAuth.
  }

  onFacebookSignIn(): void {
    // TODO: Integrate Facebook OAuth.
  }

  onAppleSignIn(): void {
    // TODO: Integrate Apple Sign In.
  }
}


import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthLayout } from '../../components/auth-layout/auth-layout';
import { SocialAuthButtons } from '../../components/social-auth-buttons/social-auth-buttons';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink, AuthLayout, SocialAuthButtons],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  email = '';
  password = '';
  rememberMe = false;
  showPassword = false;
  submitted = false;
  loading = false;

  get emailIsValid(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim());
  }

  onSubmit(): void {
    this.submitted = true;

    if (!this.emailIsValid || !this.password) {
      return;
    }

    // TODO: Connect to POST /api/v1/auth/login.
    // The API should validate credentials and issue the session.
    console.info('Login form is valid. Backend integration is pending.');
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

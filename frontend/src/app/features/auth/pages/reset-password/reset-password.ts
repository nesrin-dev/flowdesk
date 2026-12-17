import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthLayout } from '../../components/auth-layout/auth-layout'; 

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [FormsModule, RouterLink, AuthLayout],
  templateUrl: './reset-password.html',
})
export class ResetPassword {
  password = '';
  confirmPassword = '';
  showPassword = false;
  showConfirmPassword = false;
  submitted = false;
  loading = false;

  get passwordHasMinLength(): boolean { return this.password.length >= 12; }
  get passwordHasNumber(): boolean { return /\d/.test(this.password); }
  get passwordHasUppercase(): boolean { return /[A-Z]/.test(this.password); }
  get passwordHasSymbol(): boolean { return /[^A-Za-z0-9]/.test(this.password); }

  get passwordIsStrong(): boolean {
    return (
      this.passwordHasMinLength &&
      this.passwordHasNumber &&
      this.passwordHasUppercase &&
      this.passwordHasSymbol
    );
  }

  get passwordsMatch(): boolean {
    return this.password === this.confirmPassword;
  }

  onSubmit(): void {
    this.submitted = true;
    if (!this.passwordIsStrong || !this.passwordsMatch || !this.confirmPassword) return;

    this.loading = true;
    // TODO: call the API with the reset token from the URL
  }
}
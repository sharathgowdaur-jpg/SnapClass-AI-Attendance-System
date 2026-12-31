import { Injectable, signal, computed } from '@angular/core';
import { StudentUser, TeacherUser, UserRole } from './models';

const TOKEN_KEY = 'snapclass_token';
const ROLE_KEY = 'snapclass_role';
const USER_KEY = 'snapclass_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly token = signal<string | null>(this.readStorage(TOKEN_KEY));
  readonly role = signal<UserRole | null>(this.readStorage(ROLE_KEY) as UserRole | null);
  readonly user = signal<TeacherUser | StudentUser | null>(this.readUser());

  readonly isLoggedIn = computed(() => Boolean(this.token() && this.role() && this.user()));
  readonly isTeacher = computed(() => this.isLoggedIn() && this.role() === 'teacher');
  readonly isStudent = computed(() => this.isLoggedIn() && this.role() === 'student');

  setSession(token: string, role: UserRole, user: TeacherUser | StudentUser): void {
    this.token.set(token);
    this.role.set(role);
    this.user.set(user);
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
      sessionStorage.setItem(ROLE_KEY, role);
      sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  clearSession(): void {
    this.token.set(null);
    this.role.set(null);
    this.user.set(null);
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(ROLE_KEY);
      sessionStorage.removeItem(USER_KEY);
    } catch {
      // Ignore
    }
  }

  get teacherUser(): TeacherUser | null {
    return this.isTeacher() ? (this.user() as TeacherUser) : null;
  }

  get studentUser(): StudentUser | null {
    return this.isStudent() ? (this.user() as StudentUser) : null;
  }

  private readStorage(key: string): string | null {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private readUser(): TeacherUser | StudentUser | null {
    const raw = this.readStorage(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
}

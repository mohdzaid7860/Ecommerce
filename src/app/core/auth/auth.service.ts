import { Injectable } from '@angular/core';
import { Session, User } from '@supabase/supabase-js';
import { BehaviorSubject, map } from 'rxjs';
import { AppRole, UserProfile } from '../models';
import { SupabaseService } from '../services/supabase.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly sessionSubject = new BehaviorSubject<Session | null>(null);
  private readonly profileSubject = new BehaviorSubject<UserProfile | null>(null);
  private readonly rolesSubject = new BehaviorSubject<AppRole[]>([]);
  private readonly initializedSubject = new BehaviorSubject<boolean>(false);

  readonly session$ = this.sessionSubject.asObservable();
  readonly user$ = this.session$.pipe(map((s) => s?.user ?? null));
  readonly isAuthenticated$ = this.session$.pipe(map((s) => Boolean(s?.user)));
  readonly profile$ = this.profileSubject.asObservable();
  readonly roles$ = this.rolesSubject.asObservable();
  readonly isAdmin$ = this.roles$.pipe(map((roles) => roles.includes('admin')));
  readonly initialized$ = this.initializedSubject.asObservable();

  private initPromise: Promise<void> | null = null;

  constructor(private readonly supabase: SupabaseService) {}

  get currentUser(): User | null {
    return this.sessionSubject.value?.user ?? null;
  }

  get currentProfile(): UserProfile | null {
    return this.profileSubject.value;
  }

  get isAdmin(): boolean {
    return this.rolesSubject.value.includes('admin');
  }

  init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      const client = this.supabase.getClientOrNull();
      if (!client) {
        this.initializedSubject.next(true);
        return;
      }

      const { data } = await client.auth.getSession();
      this.sessionSubject.next(data.session ?? null);

      if (data.session?.user) {
        await this.loadUserContext(data.session.user.id);
      }

      client.auth.onAuthStateChange((_event, session) => {
        this.sessionSubject.next(session ?? null);
        if (session?.user) {
          const uid = session.user.id;
          // Defer DB lookups outside Supabase's auth lock callback
          setTimeout(() => {
            this.loadUserContext(uid).catch(() => undefined);
          }, 0);
        } else {
          this.profileSubject.next(null);
          this.rolesSubject.next([]);
        }
      });

      this.initializedSubject.next(true);
    })();

    return this.initPromise;
  }

  async loadUserContext(userId: string): Promise<void> {
    const client = this.supabase.getClientOrNull();
    if (!client) {
      return;
    }

    const [profileRes, rolesRes] = await Promise.all([
      client.from('profiles').select('*').eq('id', userId).maybeSingle(),
      client.from('user_roles').select('role').eq('user_id', userId)
    ]);

    if (!profileRes.error && profileRes.data) {
      this.profileSubject.next(profileRes.data as UserProfile);
    }

    if (!rolesRes.error && rolesRes.data) {
      const roles = rolesRes.data.map((r: { role: string }) => r.role as AppRole);
      this.rolesSubject.next(roles);
    } else {
      this.rolesSubject.next([]);
    }
  }

  async verifyAdminAccess(): Promise<boolean> {
    await this.init();
    const user = this.currentUser;
    if (!user) {
      return false;
    }
    const client = this.supabase.getClientOrNull();
    if (!client) {
      return false;
    }
    const { data, error } = await client
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    const isAdmin = !error && Boolean(data);
    if (isAdmin && !this.rolesSubject.value.includes('admin')) {
      this.rolesSubject.next([...this.rolesSubject.value, 'admin']);
    }
    return isAdmin;
  }

  async signUp(fullName: string, email: string, password: string): Promise<{ needsEmailConfirmation: boolean }> {
    const { data, error } = await this.supabase.client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim()
        },
        emailRedirectTo: `${window.location.origin}/account`
      }
    });

    if (error) {
      throw new Error(error.message);
    }

    return {
      needsEmailConfirmation: !data.session
    };
  }

  async signIn(email: string, password: string): Promise<User> {
    const { data, error } = await this.supabase.client.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    if (error || !data.user) {
      throw new Error(error?.message ?? 'Invalid email or password.');
    }

    this.sessionSubject.next(data.session);
    await this.loadUserContext(data.user.id);
    return data.user;
  }

  async signInAdmin(email: string, password: string): Promise<User> {
    const user = await this.signIn(email, password);
    const hasAdminRole = await this.verifyAdminAccess();
    if (!hasAdminRole) {
      await this.signOut();
      throw new Error('Access denied. This account does not have administrator privileges.');
    }
    return user;
  }

  async signOut(): Promise<void> {
    const client = this.supabase.getClientOrNull();
    if (client) {
      await client.auth.signOut();
    }
    this.sessionSubject.next(null);
    this.profileSubject.next(null);
    this.rolesSubject.next([]);
  }

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await this.supabase.client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/reset-password`
    });
    if (error) {
      throw new Error(error.message);
    }
  }

  async updatePassword(newPassword: string): Promise<void> {
    const { error } = await this.supabase.client.auth.updateUser({
      password: newPassword
    });
    if (error) {
      throw new Error(error.message);
    }
  }
}

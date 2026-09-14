/**
 * Auth boundary. The demo client keeps the session in the app store; a Supabase
 * client implements the same three calls and replaces it without UI changes.
 */
import { store } from "@/store/appStore";

export interface AuthClient {
  signIn(email: string, password: string): Promise<void>;
  signUp(name: string, email: string, password: string): Promise<void>;
  resetPassword(email: string): Promise<void>;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const demoAuthClient: AuthClient = {
  async signIn(email) {
    await wait(500);
    store.signIn(email.split("@")[0] ?? "Agent", email);
  },
  async signUp(name, email) {
    await wait(600);
    store.signIn(name, email);
  },
  async resetPassword() {
    await wait(500);
  },
  async signInWithGoogle() {
    await wait(400);
    store.signIn("Amir Joiya", "amir@pixora.ai");
  },
  async signOut() {
    store.signOut();
  },
};

export const auth: AuthClient = demoAuthClient;

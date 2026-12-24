/* auth: google sign-in (redirect flow — works on ios, no popups) → backend jwt */
import { api, bus, toast, store } from "./core.js";
import { demo } from "./demo.js";

export const auth = {
  user: null,
  /** set when google sent us a drive-mint code (scripts/mint-drive-token.js) */
  mintCode: null,

  async init() {
    const q = new URLSearchParams(location.search);
    const code = q.get("code"), state = q.get("state") || "", err = q.get("error");
    // only a code from our own sign-in button (state "login-…", matching this
    // tab) is spent as a sign-in. any other code — e.g. from the drive mint
    // script — is shown and left in the address bar, never exchanged.
    const isLogin = state.startsWith("login-");
    let expected = null;
    if (isLogin) { try { expected = sessionStorage.getItem("play_oauth_state"); sessionStorage.removeItem("play_oauth_state"); } catch (e) {} }

    if (code && !isLogin) {
      this.mintCode = code;
    } else if (err) {
      history.replaceState(null, "", location.pathname + (location.hash || "#/"));
      if (err !== "access_denied") toast("Google sign-in failed: " + err, { kind: "error" });
    } else if (code) {
      history.replaceState(null, "", location.pathname + (location.hash || "#/"));
      if (state !== expected) toast("That sign-in link has expired. Try again", { kind: "error" });
      else await this.exchange(code);
    }

    if (!this.user) {
      const token = store.get("play_token"), user = store.get("play_user");
      if (token && user) {
        api.token = token;
        this.user = user;
        // validate quietly; a dead session signs out
        api.get("/api/me").then((d) => {
          this.user = d.user;
          store.set("play_user", d.user);
          bus.emit("auth", this.user);
        }).catch((e) => { if (e.status === 401) this.logout(true); });
      }
    }
    bus.on("auth:expired", () => {
      if (!this.user) return;
      this.logout(true);
      toast("Your session expired. Sign in again", { kind: "error" });
    });
  },

  /** look around without an account: a made-up library that lives in this tab */
  tryIt(quiet) { demo.enter(); this.user = { name: "Guest", email: "", demo: true }; if (!quiet) bus.emit("auth", this.user); },
  leaveDemo() { demo.leave(); this.user = null; bus.emit("auth", null); },

  redirectUri() { return location.origin + location.pathname; },

  signIn() {
    const cid = window.GOOGLE_CLIENT_ID;
    if (!cid) return toast("Sign-in isn't configured", { kind: "error" });
    if (location.search) history.replaceState(null, "", location.pathname + location.hash);
    const state = "login-" + Math.random().toString(36).slice(2, 12);
    try { sessionStorage.setItem("play_oauth_state", state); } catch (e) {}
    location.href = "https://accounts.google.com/o/oauth2/v2/auth" +
      "?client_id=" + encodeURIComponent(cid) +
      "&redirect_uri=" + encodeURIComponent(this.redirectUri()) +
      "&response_type=code" +
      "&scope=" + encodeURIComponent("openid email profile") +
      "&access_type=online&prompt=select_account" +
      "&state=" + encodeURIComponent(state);
  },

  async exchange(code) {
    try {
      const d = await api.post("/api/auth/google/code", { code, redirectUri: this.redirectUri() });
      api.token = d.token;
      this.user = d.user;
      store.set("play_token", d.token);
      store.set("play_user", d.user);
      toast("Signed in as " + (d.user.name || d.user.email), { kind: "ok" });
    } catch (e) {
      toast("Sign-in failed: " + e.message, { kind: "error" });
    }
  },

  logout(silent) {
    if (this.user && this.user.demo) return this.leaveDemo();
    this.user = null;
    api.token = null;
    store.del("play_token");
    store.del("play_user");
    if (!silent) toast("Signed out");
    bus.emit("auth", null);
  },
};

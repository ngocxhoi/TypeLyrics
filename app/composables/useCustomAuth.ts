export function useCustomAuth() {
  const { user, page } = storeToRefs(useAppStore());
  const loaded = useState<boolean>("auth-loaded", () => false);

  async function fetchUser() {
    try {
      const { user: u } = await $fetch("/api/auth/me");
      if (u)
        user.value = {
          id: u.id,
          email: u.email,
          displayName: u.name,
        };
    } catch {
      user.value = null;
    } finally {
      loaded.value = true;
    }
  }

  async function logIn(data: {
    name: string | undefined;
    email: string;
    password: string;
  }) {
    await $fetch("/api/auth/login", {
      method: "POST",
      body: data,
    });
    await fetchUser();
  }

  async function signUp(data: {
    name: string | undefined;
    email: string;
    password: string;
  }) {
    await $fetch("/api/auth/register", {
      method: "POST",
      body: data,
    });
  }

  async function logOut() {
    await $fetch("/api/auth/logout", { method: "POST" });
    user.value = null;
    page.value = "home";
  }

  return { user, loaded, fetchUser, logIn, signUp, logOut };
}

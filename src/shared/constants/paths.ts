// Public (Romanian) addresses; the route folders keep English names, see src/shared/lib/public-routes.ts.
export const paths = {
  root: "/",
  // The workout builder (and the workout in progress). Signed-in users get the "Azi" page at "/" instead.
  workoutBuilder: "/?antrenament=1",
  signUp: "/cont/inregistrare",
  signIn: "/cont/autentificare",
  forgotPassword: "/cont/parola-uitata",
  resetPassword: "/cont/resetare-parola",
  verifyEmail: "/cont/verificare-email",
  profile: "/profil",
  progress: "/profil/evolutie",
  privacy: "/confidentialitate",
  terms: "/termeni-si-conditii",
  programs: "/programe",
  leaderboard: "/clasament",
} as const;

export default function Setup() {
  return (
    <main className="container narrow">
      <h1>🍳 FoodWars — setup needed</h1>
      <p>
        The app isn't connected to a database yet. Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>
        (locally in a <code>.env</code> file, or as GitHub repository variables for the deployed site).
      </p>
      <p>
        See <code>README.md</code> in the repository for the 10-minute free setup.
      </p>
    </main>
  )
}

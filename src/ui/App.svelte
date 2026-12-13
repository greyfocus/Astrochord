<main>
  <h1>Astrochord</h1>
  <p>Chord progressions to play with. Coming soon.</p>
</main>

<style>
  :global(html),
  :global(body) {
    margin: 0;
    background: #11131a;
    color: #e8eaf0;
    font-family:
      system-ui,
      -apple-system,
      'Segoe UI',
      Roboto,
      sans-serif;
  }

  main {
    box-sizing: border-box;
    min-height: 100dvh;
    padding: clamp(1rem, 4vw, 3rem);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
  }

  h1 {
    margin: 0 0 0.5em;
    font-size: clamp(2rem, 8vw, 4rem);
  }

  p {
    margin: 0;
    font-size: clamp(1rem, 3vw, 1.5rem);
  }
</style>

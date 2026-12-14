// Construit les classes d'un bouton de navigation selon qu'il est actif ou non.
// C'est une fonction normale, pas un composant : elle ne retourne que du texte.
function navButtonClass(isActive) {
  const base = "rounded-full px-4 py-2 text-sm font-semibold transition";
  const state = isActive
    ? "bg-rose-500 text-white"
    : "text-slate-300 hover:bg-slate-800";

  return `${base} ${state}`;
}

function AppHeader({ currentView, favoriteCount, onChangeView }) {
  return (
    <header className="border-b border-slate-800 bg-slate-950/95">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => onChangeView("films")}
          className="text-left text-xl font-black tracking-tight text-white"
        >
          MOVIE NIGHT
        </button>

        <nav className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeView("films")}
            className={navButtonClass(currentView === "films")}
          >
            Films
          </button>

          <button
            type="button"
            onClick={() => onChangeView("favorites")}
            className={navButtonClass(currentView === "favorites")}
          >
            Favoris {favoriteCount}
          </button>
        </nav>
      </div>
    </header>
  );
}

export default AppHeader;
